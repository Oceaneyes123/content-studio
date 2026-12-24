import unittest
from unittest.mock import patch

import numpy as np

from mix_audio import RATE, bed_gain, foley_track, music_track


class MixAudioTest(unittest.TestCase):
    def test_bed_ducking_keeps_sample_count(self):
        voice = np.zeros((RATE, 1))
        voice[RATE // 3:2 * RATE // 3] = 0.12
        envelope = bed_gain(voice, 2.7)
        self.assertEqual(envelope.shape, voice.shape)
        self.assertLess(envelope[RATE // 2, 0], envelope[0, 0])

    @patch("mix_audio.highpass", side_effect=lambda track, cutoff: track.copy())
    def test_short_music_only_allows_rounding_tail(self, _):
        voice = np.zeros((RATE, 1))
        output = music_track(voice, np.ones((RATE - 800, 2)), -26.5, 2.7)
        self.assertEqual(output.shape, (RATE, 2))
        self.assertTrue(np.all(output[-800:] == 0))
        with self.assertRaisesRegex(ValueError, "music bed is short"):
            music_track(voice, np.ones((RATE // 2, 2)), -26.5, 2.7)

    @patch("mix_audio.highpass", side_effect=lambda track, cutoff: track.copy())
    def test_foley_uses_timeline_offset_and_stereo_pan(self, _):
        source = np.ones((RATE, 1))
        clips = {"contact": [0.1, 0.2]}
        track = foley_track(RATE, source, clips, [["contact", 0.3, -22, 0.5, 1]])
        self.assertEqual(track.shape, (RATE, 2))
        self.assertTrue(np.all(track[:round(0.3 * RATE)] == 0))
        self.assertGreater(track[:, 1].max(), track[:, 0].max())
        with self.assertRaisesRegex(ValueError, "ends after"):
            foley_track(RATE, source, clips, [["contact", 0.95, -22, 0, 1]])
        with self.assertRaisesRegex(ValueError, "outside its source"):
            foley_track(RATE, source, {"contact": [0.9, 1.1]}, [["contact", 0.3, -22, 0, 1]])
