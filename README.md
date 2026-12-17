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

For a higher launch, hold **E + Space** through the bottom of the swing. Swing assist will release the line as you rise. With assist off, let go of **E** yourself.

Try **Ultra** on a desktop or laptop with a dedicated GPU. Switch to **Balanced** or **Performance** if the frame rate dips.

[![Relay leaps above the rooftops with the skyline across the river](docs/rooftops.jpg)](docs/rooftops.jpg)

## Explore New York

Press **Tab** to open the [city map](game/atlas.js). Scroll to zoom, drag to pan, or choose one of 16 landmarks. Try **14 · Liberty Island** at sunset and select **Drop here** for a view back toward Manhattan. At night, follow Broadway through the mix of lit offices and apartment windows.

For a street-level run, drop into **Times Square**. Follow the red taxi lanes past subway entrances and food carts, then turn down a side street to pick up the green bike lanes.

You can drop straight into the harbor, too. Both heroes tread water automatically. Hold **W** to swim, steer with **A / D** and use **Shift** for speed. Press **Space** to launch out of the water or **E** to catch a swing near shore.

[![Sunset reflected in the glass towers along the avenue](docs/avenue.jpg)](docs/avenue.jpg)

## Last Signal

Five connected chapters take you from an ambulance pursuit to a rooftop showdown. Learn the counter timing, fight through three boss phases and decide how the story ends. Checkpoints let you pick up where you left off.

[![Relay clears the last rooftop over the bridge at sunset](docs/river.jpg)](docs/river.jpg)

## Controls

| Keys | Action |
|---|---|
| **W** · **A / D** · **S** | Run · Steer · Brake |
| **E** | Hold to swing, release to let go |
| **Space** · **Shift** | Jump or pull up · Boost |
| **G** · **Q** · **X** | Glide · Dive · Zip |
| **J** · **K** · **L** | Attack or combo · Dodge or counter · Special |
| **Tab** · **O** · **Esc** | Map · Settings · Pause |

### Controller

Focus the game in your browser and press a button on a standard gamepad. Use the D-pad to navigate menus, **A / ✕** to select and **B / ○** to go back.

| Action | Xbox | PlayStation |
|---|---|---|
| Move and look | Left and right sticks | Left and right sticks |
| Swing | RT | R2 |
| Jump | A | ✕ |
| High launch | RT + A | R2 + ✕ |
| Recenter camera | LB | L1 |
| Brake · Boost | LT · RB | L2 · R1 |
| Zip or strike | X | □ |
| Dive or dodge | B | ○ |
| Glide or special attack | Y | △ |
| Map · Pause | View · Menu | Share · Options |

On the map, use the D-pad to choose a landmark and the bumpers to zoom. Press **A / ✕** to drop in.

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
