# Code Sound Effects v2

Smart audio feedback for VS Code diagnostics – cheers when you write a brand new error, says "nope" for repeats.

## Features

- 🎉 **First‑time errors** trigger alternating "faah" / "aahh" sounds.
- 🚫 **Seen‑before errors** (repeated or different) trigger a "nope" sound.
- ⚙️ Configurable trigger mode (`onSave` / `onType`) and cooldown.
- 🔊 Custom sound file paths (fallback to bundled sounds).
- 🧠 Stateful tracking across sessions.

## Configuration

```json
"codeSoundEffects.enabled": true,
"codeSoundEffects.triggerMode": "onSave",
"codeSoundEffects.cooldown": 1500,
"codeSoundEffects.customSounds": {
  "faah": "C:/sounds/cheer1.wav",
  "aahh": "C:/sounds/cheer2.wav",
  "nope": "C:/sounds/nope.wav"
}