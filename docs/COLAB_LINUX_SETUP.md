# Connecting to Google Colab on a New Linux Machine

Setup guide for installing and authenticating `google-colab-cli` on a fresh Linux machine (desktop or headless/SSH) and connecting it to Content Studio's narration runner.

## 1. Prerequisites

- **Linux** (desktop or headless/SSH)
- **Python 3.12+** (required by Content Studio's narration runner)
- **`uv`** (recommended for isolated CLI installation) — or `pip`
- A Google account with access to Colab (and Colab Pro/Pro+ compute units if requesting GPUs such as `L4` or `A100`)

Install `uv` if missing:

```bash
curl -LsSf https://astral.sh/uv/install.sh | sh
export PATH="$HOME/.local/bin:$PATH"
```

## 2. Install `google-colab-cli`

**Desktop Linux (with `gnome-keyring` or `KWallet`):**

```bash
uv tool install google-colab-cli
# or: pip install google-colab-cli
```

**Headless Linux / SSH / containers (no desktop keyring daemon):**

Install with `keyrings.alt` so OAuth2 tokens persist across SSH sessions instead of failing or re-prompting:

```bash
uv tool install --with keyrings.alt google-colab-cli
# or: pip install google-colab-cli keyrings.alt
```

If you encounter a `NoKeyringError`, add this to `~/.bashrc` (or `~/.zshrc`) and reload your shell:

```bash
export PYTHON_KEYRING_BACKEND=keyrings.alt.file.PlaintextKeyring
```

Verify `colab` is on your `PATH`:

```bash
which colab
colab version
```

## 3. Authenticate

`colab` supports two auth modes via the global `--auth` flag (placed **before** the subcommand). Because the default differs between the bundled docs (`adc`) and `v0.8.0`'s `--help` (`oauth2`), pass `--auth` explicitly on first setup.

### Option A — Personal OAuth2 (`--auth=oauth2`)

Simplest for personal machines. Uses the bundled OAuth client config out of the box—no need to create `~/.colab-cli-oauth-config.json` unless you use a custom OAuth client (if you do, place it at `~/.colab-cli-oauth-config.json` or pass `-c /path/to/config.json`).

```bash
colab --auth=oauth2 sessions
```

- **Desktop Linux:** opens a browser consent flow.
- **Headless / SSH:** prints a Google authorization URL in the terminal; open it in any browser, approve access, and paste the authorization code back into the prompt.

The token is cached in your OS keyring (or the `keyrings.alt` file store).

### Option B — Google Cloud ADC (`--auth=adc`)

Best for headless automation, CI, or agent workflows. Requires the `gcloud` CLI:

```bash
gcloud auth application-default login \
  --scopes=openid,\
https://www.googleapis.com/auth/cloud-platform,\
https://www.googleapis.com/auth/userinfo.email,\
https://www.googleapis.com/auth/colaboratory

colab --auth=adc sessions
```

All four scopes are required: `userinfo.email` for the Colab session backend, `colaboratory` for Colab APIs, and `openid` + `cloud-platform` required by `gcloud`.

> **Note:** Do not confuse CLI auth with `colab auth`. `colab auth -s <session>` injects GCP credentials *inside* the remote VM kernel for BigQuery/GCS—it does not fix CLI `401`/`403` errors.

## 4. Verify Connection & Cleanup

```bash
# Check auth identity, scopes, and token expiry (debug helper)
colab whoami

# Read-only checks (no VM allocated)
colab sessions
colab usage
```

Optional end-to-end smoke test (allocates a CPU VM, runs code, and releases it):

```bash
colab new -s smoke-test
echo 'print("Hello from Colab!")' | colab exec -s smoke-test
colab stop -s smoke-test
colab sessions
```

Always pass `-s <name>` and run `colab stop -s <name>` when done—active runtimes consume compute units.

## 5. Use with Content Studio on Linux

Content Studio's wrapper ([`colab_cli.py`](../voice/colab/colab_cli.py)) enables WSL only when `sys.platform == "win32" and shutil.which("colab") is None`, so on Linux it calls the native `colab` binary directly with no WSL setup needed.

From the Content Studio root:

```bash
python3 -m pip install -r voice/colab/requirements.txt
python3 -X utf8 -m voice.colab.render_narration_colab --status
python3 -X utf8 -m voice.colab.render_narration_colab --list-voices
```

For preview/render commands, delivery benchmarks, and session reuse, see the [voice-cloning guide](../voice/README.md#preview-and-render-on-colab) and the [Google Colab skill](../.agents/skills/google-colab/SKILL.md). Translate the PowerShell variable syntax in those examples to bash when running on Linux.

## Troubleshooting

| Symptom | Fix |
| --- | --- |
| `colab: command not found` | Add `export PATH="$HOME/.local/bin:$PATH"` to `~/.bashrc` and restart your shell |
| Repeated login prompts / `NoKeyringError` | Reinstall with `uv tool install --with keyrings.alt google-colab-cli` and set `PYTHON_KEYRING_BACKEND=keyrings.alt.file.PlaintextKeyring` |
| `401` / `403` errors | Run `colab whoami`; if using ADC, re-run `gcloud auth application-default login` with all four scopes above |
| `400` on `colab new --gpu L4` | Account lacks quota/tier for that GPU; try `--gpu T4` or omit `--gpu` for CPU |
| Forgotten session still running | Run `colab sessions`, then `colab stop -s <session-name>` |
