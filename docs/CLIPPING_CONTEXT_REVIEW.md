# Clipping Studio — Context review

Open **Clipping Studio → Review Queue → a clip**. Below the edit controls, the context review panel displays the original transcribed words from the pinned source transcript version: before each cut (up to 20 seconds), included speech, after each cut, and any changed captions. Every cut has its source timestamps and a button to seek the original video. Nearby contrast/qualification language, cropped words, missing speech and changed captions are advisory warnings, not proof of a misleading edit.

- Refresh transcript context after changing cut times, title, hook, post caption or word overrides. Prior results become stale immediately.
- **Analyze with configured AI** sends only these bounded excerpts and current draft copy to the existing configured LLM (Gemini, OpenAI, Anthropic or Ollama); this is explicit and may incur the provider's usual charges. No automatic model call is made on load or refresh. Rights attestation is mandatory.
- The AI looks for missing qualifications, possible sarcasm, incomplete answers, misleading copy, caption mismatches and other context problems. Findings must quote evidence actually present in the supplied excerpts or copy. Invalid/unverifiable results are rejected; a provider error leaves the local context available.
- The result cannot approve or publish anything. Listen to the source, verify interpretation and explicitly check and save the manual meaning approval. Changing the relevant cut/copy invalidates the on-screen approval and requires review again before export. Results are session-local; no new database schema, credentials or model are needed.

This is a text-only assistant, not an audio/video semantic verifier. It can miss important context outside the excerpt or misread tone. The automated tests use fictional transcript examples and a local mocked model response; a real authorized campaign clip and a configured model can be evaluated separately before relying on its recommendations.
