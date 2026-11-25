# Pinball sound effects

Fifteen event-specific sound cues, built from three new AI-generated mechanical recordings made with Stability AI’s official Stable Audio 3 Small SFX demo on 2026-11-25:

- Upward and returning flipper actions, plus rubber flipper contact.
- Cabinet side knocks, metal rail ticks and steel-ball collisions.
- Pop bumpers, spring launch, ball lock and ejector.
- Knight’s Tour entry and completion, checkmate, drain and game over.

The original AI recordings are retained in `art/pinball-sounds/ai/`, with model, seed, generation event ID and SHA-256 provenance. The bank uses trimmed transients, filtering, playback-rate changes, layers and echoes to distinguish materials and special events. These are fifteen edited cues derived from three AI generations, not fifteen independent model outputs. Source prompts are in `scripts/pinball-sound-prompts.json`.

Regenerate the AI sources and rebuild with `python scripts/generate-pinball-sounds.py` (Python 3 and numpy). The public demo is quota-limited; the script stops on service errors. Rebuild only the sound bank from the checked-in originals using `python scripts/build-pinball-sound-bank.py`, with no network or inference. The browser never contacts an AI service.

Model: https://huggingface.co/stabilityai/stable-audio-3-small-sfx
Official generation demo: https://huggingface.co/spaces/stabilityai/stable-audio-3
Stability AI output/licensing information: https://stability.ai/license

Playback uses PCM16 mono WAV files at 44.1 kHz, peaking at 0.68. Impact loudness follows collision speed, with stereo placement by table position. Duplicate contacts and simultaneous voices are bounded. The shared Sound effects switch and volume slider control pinball independently of music. Pause, hidden tabs and leaving the game cancel active/pending cues. No sound bank is loaded while muted or merely opening the game.

Checks: `node pinball-sound-check.mjs`, `node pinball-audio-policy-check.mjs`, `node pinball-audio-ui-check.mjs`, and `node pinball-camera-ui-check.mjs`.
