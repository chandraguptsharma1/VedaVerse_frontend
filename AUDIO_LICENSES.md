# VedaVerse — Audio Asset Licenses

All audio files are stored locally under `frontend/public/audio/` in `.ogg` (primary) and `.mp3` (Safari fallback) formats. No remote hotlinks or paid APIs are used at runtime.

## Verified Assets Added via Wikimedia Commons

| Local Path | Sound Role | Source File | License |
| --- | --- | --- | --- |
| `nature/night-birds.{ogg,mp3}` | Nighttime owl / night bird call | [File:Brown_wood_owl_call.ogg](https://commons.wikimedia.org/wiki/File:Brown_wood_owl_call.ogg) | **CC BY-SA 4.0** |
| `office/ceiling-fan.{ogg,mp3}` | Ceiling fan continuous hum | [File:Ventilador.ogg](https://commons.wikimedia.org/wiki/File:Ventilador.ogg) | **CC BY-SA 4.0** |
| `office/meeting-murmur.{ogg,mp3}` | Meeting table soft murmur | [File:Restaurant_ambience.ogg](https://commons.wikimedia.org/wiki/File:Restaurant_ambience.ogg) | **Public Domain** |
| `office/mouse-click.{ogg,mp3}` | Workstation mouse click | [File:Computer_mouse_single_click.ogg](https://commons.wikimedia.org/wiki/File:Computer_mouse_single_click.ogg) | **CC0 1.0** |
| `office/chair.{ogg,mp3}` | Office chair creak & drag | [File:Assorted_creaking_noises_of_office_chair.ogg](https://commons.wikimedia.org/wiki/File:Assorted_creaking_noises_of_office_chair.ogg) | **Public Domain** |
| `office/wooden-door.{ogg,mp3}` | Wooden office door creak/open | [File:Door_handle_creaking.ogg](https://commons.wikimedia.org/wiki/File:Door_handle_creaking.ogg) | **Public Domain** |
| `office/coffee-machine.{ogg,mp3}` | Espresso / coffee machine brew | [File:Espresso_machine.ogg](https://commons.wikimedia.org/wiki/File:Espresso_machine.ogg) | **Public domain** |

## Pre-Existing Local Assets

The following files were already present in `frontend/public/audio/` prior to this update:

- `nature/ocean-shore.{ogg,mp3}`
- `nature/ocean-distant.{ogg,mp3}`
- `nature/sea-breeze.{ogg,mp3}`
- `nature/palm-rustle.{ogg,mp3}`
- `nature/birds-morning.{ogg,mp3}`
- `nature/bird-calls.{ogg,mp3}`
- `nature/crickets-night.{ogg,mp3}`
- `nature/cricket-near.{ogg,mp3}`
- `nature/campfire.{ogg,mp3}`
- `office/typing.{ogg,mp3}`
- `footsteps/wood-floor.{ogg,mp3}`
- `footsteps/wood-bridge.{ogg,mp3}`
- `events/task-complete.{ogg,mp3}`
- `events/sale-chime.{ogg,mp3}`
- `events/sale-coins.{ogg,mp3}`

## RellyBee Creative Studio

RellyBee reuses the existing licensed assets above (keyboard typing, mouse click, wooden-floor and boardwalk footsteps,
wooden door, ceiling fan) for its keyboard/mouse activity, footsteps, door movement and fans. Their licences are unchanged.

Two sounds are **generated procedurally in code** (`src/audio/synth.js`) — no recording, no downloaded or third-party material,
so there are no licence obligations; they are original work released as **CC0 / public domain**:

| Sound id | Role | Source |
| --- | --- | --- |
| `rbProjector` | Screening-room projector motor/fan hum (seamless loop) | Synthesised: 100/200/300 Hz mains hum + low-passed noise |
| `rbRenderDone` | Rendering-complete notification (soft three-note bell) | Synthesised: decaying sine partials (E5-G5-B5) |

Task-related sounds (typing, mouse, projector, render chime) play **only** for real, non-demo studio task states.
Demo data is silent by design. All studio sounds follow the master volume, mute and ambience settings.
