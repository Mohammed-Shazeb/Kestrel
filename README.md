<div align="center">

# KESTREL · OPEN SKIES

**[Play in your browser](https://kestrel-open-skies.kestrelstudios.workers.dev/)** · [Controls](#controls) · [Inside the game](#inside-the-game) · [Build](#build)

A rooftop, a running start, and a whole city to swing through.

[![Relay flips in front of the Metro tower at sunset](docs/launch.jpg)](https://kestrel-open-skies.kestrelstudios.workers.dev/)

**Reached 43 countries and territories** · Three.js · WebGL 2 · Desktop

</div>

I grew up playing Spider-Man games. I wanted to see if I could get that feeling of dropping between skyscrapers, catching a web at the last second and flying back above the rooftops into a browser.

## Your first swing

Choose **Normal**, set the light to **Sunset**, and leave **Swing assist** on. Hold **E** as you leave the tower. Watch the camera lift just before the bottom of the swing. On your next run, release **E** on the way up to throw a flip.

Try **Ultra** on a desktop or laptop with a dedicated GPU. Switch to **Balanced** or **Performance** if the frame rate dips.

| [![Prism swinging through the city at night](docs/night.jpg)](docs/night.jpg) | [![Relay on the red steps in Times Square](docs/square.jpg)](docs/square.jpg) |
|:---:|:---:|
| **Prism · Night run** | **Relay · Times Square** |

## Last Signal

Five connected chapters take you from an ambulance pursuit to a rooftop showdown. Learn the counter timing, fight through three boss phases and decide how the story ends. Checkpoints let you pick up where you left off.

![Prism in a rooftop fight above the city at night](docs/combat.jpg)

## Controls

| Keys | Action |
|---|---|
| **W** · **A / D** · **S** | Run · Steer · Brake |
| **E** | Hold to swing, release to let go |
| **Space** · **Shift** | Jump or pull up · Boost |
| **G** · **Q** · **X** | Glide · Dive · Zip |
| **J** · **K** · **L** | Attack or combo · Dodge or counter · Special |
| **Tab** · **O** · **Esc** | Map · Settings · Pause |

## Inside the game

- **[Swing physics](game/strand.js)** calculates rope tension and launch momentum. [Movement](skyline/movement.cjs) checks how much room the hero has before committing to a flip.
- **[Follow camera](skyline/follow.js)** uses the web anchor and travel speed to anticipate the bottom of an arc. Steering and manual camera input take priority.
- **[City rendering](skyline/city.js)** combines procedural architecture with [surface shaders](skyline/surfaces.glsl) and [window lighting](skyline/windows.glsl).
- **[Character rig](rig.py)** and [animation](motion.py) define the skeleton and motion used by the [browser runtime](game/rig.js).
- **[Regression tests](skyline/swing-check.cjs)** replay the same launch with both heroes to catch extra web shots, camera jolts and changes in flip timing.

## Build

**[The hosted game](https://kestrel-open-skies.kestrelstudios.workers.dev/) is ready to play.** This repository shares the game code and screenshots. A fresh clone needs the separate art and audio files before it can produce a playable build.

<details>
<summary>Local build instructions and required files</summary>

Use Node.js 24 and Chrome. Place the following inputs relative to the project root.

| Location | Required inputs |
|---|---|
| Root and `LOD1/` | Each needs a `character-manifest.json` and the two GLB files it references |
| `game/` | `facade.webp`, `broadway.png`, `masonry.png`, `storefronts.png` |
| `game/web/` | Matching WebP versions of the three PNG textures |
| `game/recordings/` | `manifest.json` and the MP3 clips it references |

```sh
npm ci
npm run build
npm test
```

Open `Kestrel-Skyline.html` for offline play. The split web build goes to `skyline/dist/`. The optional Python character tools use NumPy, SciPy and Pillow.

</details>

## Credits

Built by [Shazeb](https://github.com/Mohammed-Shazeb) with Codex, GPT-6.3 Astra, Three.js, Blender and ElevenLabs.

The swing mechanics adapt parts of [Swingverse](https://github.com/earthtojake/swingverse) by Thompson Labs LLC. The original MIT notice is preserved in [strand.js](game/strand.js).

*Independent fan project. Spider-Man belongs to Marvel.*
