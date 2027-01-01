"""Exercise transcript versions and the final-render gate through the worker."""

from __future__ import annotations

import hashlib
import json
import sys
from pathlib import Path
from unittest.mock import Mock
from types import SimpleNamespace

import pytest

from clipping import transcribe, worker


def test_worker_regenerates_an_immutable_transcript_for_a_different_model(tmp_path, monkeypatch):
    video = tmp_path / "source.mp4"
    video.touch()
    old_dir = tmp_path / "sources" / "synthetic"
    old_dir.mkdir(parents=True)
    legacy = old_dir / "words.json"
    legacy.write_text("historical artifact", encoding="utf-8")

    def extract(_source, wav):
        wav.parent.mkdir(parents=True, exist_ok=True)
        wav.write_bytes(b"synthetic wav")
        return {"audioSha256": hashlib.sha256(wav.read_bytes()).hexdigest(), "audioWavPath": str(wav)}

    class MockWhisper:
        def __init__(self, model, **_options):
            self.text = "recommend" if model == "model-a" else "oppose"

        def transcribe(self, _wav, **_options):
            word = SimpleNamespace(word=self.text, start=0, end=1, probability=1)
            segment = SimpleNamespace(id=1, start=0, end=1, text=self.text, words=[word])
            return [segment], SimpleNamespace(duration=1, language="en")

    monkeypatch.setattr(worker, "extract_audio_wav", extract)
    monkeypatch.setattr(transcribe, "probe_gpu_status", lambda: {"cudaDeviceCount": 0})
    monkeypatch.setattr(transcribe, "add_nvidia_dll_directories", lambda: None)
    monkeypatch.setitem(sys.modules, "faster_whisper", SimpleNamespace(WhisperModel=MockWhisper))
    job = {"type": "EXTRACT_TRANSCRIBE", "id": "asr-job", "entityId": "synthetic", "payload": {
        "sourceId": "synthetic", "sourceSha256": hashlib.sha256(video.read_bytes()).hexdigest(), "sourceVideoPath": str(video),
    }}

    monkeypatch.setenv("CLIPPING_ASR_MODEL", "model-a")
    first = worker._execute_job(job, tmp_path, [], lambda *_: None, lease_id="attempt-1")
    saved = Path(first["wordsJsonPath"]).read_bytes()
    assert json.loads(saved)["words"][0]["word"] == "recommend"
    assert first["wordsSha256"] == hashlib.sha256(saved).hexdigest()

    monkeypatch.setenv("CLIPPING_ASR_MODEL", "model-b")
    second = worker._execute_job(job, tmp_path, [], lambda *_: None, lease_id="attempt-2")
    assert first["wordsJsonPath"] != second["wordsJsonPath"]
    assert first["segmentsJsonPath"] != second["segmentsJsonPath"]
    assert json.loads(Path(second["wordsJsonPath"]).read_bytes())["words"][0]["word"] == "oppose"
    assert Path(first["wordsJsonPath"]).read_bytes() == saved
    assert legacy.read_text(encoding="utf-8") == "historical artifact"

    monkeypatch.setenv("CLIPPING_ASR_MODEL", "model-a")
    cached = worker._execute_job(job, tmp_path, [], lambda *_: None, lease_id="attempt-3")
    assert cached["cached"] and cached["wordsJsonPath"] == first["wordsJsonPath"]
    Path(first["wordsJsonPath"]).write_text("tampered", encoding="utf-8")
    fresh = worker._execute_job(job, tmp_path, [], lambda *_: None, lease_id="attempt-4")
    assert not fresh["cached"] and fresh["wordsJsonPath"] != first["wordsJsonPath"]
    assert Path(first["wordsJsonPath"]).read_text(encoding="utf-8") == "tampered"


@pytest.mark.parametrize("kind", ["RECOMMEND_CANDIDATES", "ANALYZE_SCENES_FACES", "RENDER_PREVIEW", "RENDER_FINAL"])
def test_worker_rejects_tampered_media_and_words_before_any_consumer(tmp_path, monkeypatch, kind):
    video = tmp_path / "source.mp4"
    video.write_bytes(b"original video bytes")
    transcript = tmp_path / "words.json"
    original = b'{"words":[{"word":"recommend"}]}'
    transcript.write_bytes(original)
    payload = {
        "sourceId": "source", "sourceSha256": hashlib.sha256(video.read_bytes()).hexdigest(),
        "sourceVideoPath": str(video), "transcriptVersionId": "version", "wordsJsonPath": str(transcript),
        "startMs": 0, "endMs": 2000,
    }
    job = {"type": kind, "id": "job", "entityId": "synthetic", "payload": payload}
    consumers = [Mock() for _ in range(4)]
    for name, consumer in zip(["render_clip", "recommend_candidates", "analyze_clip_framing"], consumers):
        monkeypatch.setattr(worker, name, consumer)

    def run():
        return worker._execute_job(job, tmp_path, [], lambda *_: None, consumers[-1], lease_id="lease")

    with pytest.raises(RuntimeError, match="Transcript is missing a verified identity"):
        run()
    payload["wordsSha256"] = hashlib.sha256(original).hexdigest()
    transcript.write_bytes(original.replace(b"recommend", b"oppose"))
    with pytest.raises(RuntimeError, match="Transcript changed"):
        run()
    transcript.write_bytes(original)
    with transcript.open("ab") as fh:
        fh.truncate(40_000_001)
    with pytest.raises(RuntimeError, match="Transcript exceeds"):
        run()
    transcript.write_bytes(original)
    video.write_bytes(b"replacement video bytes")
    with pytest.raises(RuntimeError, match="Source video changed"):
        run()
    for consumer in consumers:
        consumer.assert_not_called()


def test_worker_consumes_private_verified_copies_and_cleans_only_the_unadopted_attempt(tmp_path, monkeypatch):
    video = tmp_path / "source.mp4"
    transcript = tmp_path / "words.json"
    watermark = tmp_path / "wm.png"
    video.write_bytes(b"original video bytes")
    transcript.write_bytes(b'{"words":[]}')
    watermark.write_bytes(b"original png")
    payload = {
        "sourceId": "source", "sourceSha256": hashlib.sha256(video.read_bytes()).hexdigest(),
        "sourceVideoPath": str(video), "transcriptVersionId": "version", "wordsJsonPath": str(transcript),
        "wordsSha256": hashlib.sha256(transcript.read_bytes()).hexdigest(),
        "watermarkAssetPath": str(watermark), "watermarkSha256": hashlib.sha256(watermark.read_bytes()).hexdigest(),
        "startMs": 0, "endMs": 2000,
    }
    job = {"type": "RENDER_FINAL", "id": "job", "entityId": "clip", "payload": payload}

    def render(src, dst, *_args, words_json_path, watermark_asset_path, **_kwargs):
        video.write_bytes(b"replacement")
        assert src != video and src.read_bytes() == b"original video bytes"
        assert words_json_path != transcript and words_json_path.read_bytes() == b'{"words":[]}'
        assert watermark_asset_path != watermark and watermark_asset_path.read_bytes() == b"original png"
        dst.write_bytes(dst.parent.name.encode())
        video.write_bytes(b"original video bytes")
        return {"outputPath": str(dst)}

    monkeypatch.setattr(worker, "render_clip", render)
    expired = Path(worker._execute_job(job, tmp_path, [], lambda *_: None, lease_id="expired")["outputPath"])
    current = Path(worker._execute_job(job, tmp_path, [], lambda *_: None, lease_id="current")["outputPath"])
    worker._discard_attempt(job, tmp_path, "expired")
    assert not expired.exists()
    assert current.read_bytes() == b"current"
    assert not list((tmp_path / "staging" / job["id"]).iterdir())


def test_transcript_cache_rejects_a_valid_receipt_from_another_wav(tmp_path, monkeypatch):
    import wave

    def wav_file(name, samples):
        path = tmp_path / name
        with wave.open(str(path), "wb") as audio:
            audio.setparams((1, 2, 16_000, 4, "NONE", "not compressed"))
            audio.writeframes(samples * 4)
        return path

    good = wav_file("support.wav", b"\x01\x00")
    opposite = wav_file("oppose.wav", b"\x02\x00")

    class MockWhisper:
        def __init__(self, *_args, **_kwargs):
            pass

        def transcribe(self, path, **_options):
            text = "support" if Path(path) == good else "oppose"
            word = SimpleNamespace(word=text, start=0, end=1, probability=1)
            return [SimpleNamespace(id=1, start=0, end=1, text=text, words=[word])], SimpleNamespace(duration=1, language="en")

    monkeypatch.setattr(transcribe, "probe_gpu_status", lambda: {"cudaDeviceCount": 0})
    monkeypatch.setattr(transcribe, "add_nvidia_dll_directories", lambda: None)
    monkeypatch.setitem(sys.modules, "faster_whisper", SimpleNamespace(WhisperModel=MockWhisper))
    out = tmp_path / "out"
    first = transcribe.transcribe_audio(good, out, model_name="fixture-model", language="en")
    second = transcribe.transcribe_audio(opposite, out, model_name="fixture-model", language="en")
    receipts = {
        json.loads(path.read_bytes())["audioSha256"]: path
        for path in (out / "transcripts" / "cache").glob("*.json")
    }
    support_receipt = receipts[first["audioSha256"]]
    support_request = json.loads(support_receipt.read_bytes())["request"]
    copied = json.loads(receipts[second["audioSha256"]].read_bytes())
    for mismatched in [copied, {**copied, "request": support_request}]:
        support_receipt.write_text(json.dumps(mismatched))
        verified = transcribe.transcribe_audio(good, out, model_name="fixture-model", language="en")
        assert not verified["cached"]
        assert verified["audioSha256"] == first["audioSha256"]
        assert json.loads(Path(verified["wordsJsonPath"]).read_bytes())["words"][0]["word"] == "support"
    edited = json.loads(support_receipt.read_bytes())
    support_receipt.write_text(json.dumps({**edited, "audioWavPath": str(opposite)}))
    assert "audioWavPath" not in transcribe.transcribe_audio(good, out, model_name="fixture-model", language="en")
    with pytest.raises(RuntimeError, match="digest changed"):
        transcribe.transcribe_audio(good, out, audio_sha256=second["audioSha256"], model_name="fixture-model")
