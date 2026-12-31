# THE UNFOLDING

> **An expedition into the unknown.**

**The Unfolding** is a browser-based dark-fantasy 2.5D action roguelite. Enter an impossible structure that has appeared across civilizations under countless names. Fight through its shifting arenas, survive nine waves, defeat its guardians, and shape your build as the expedition deepens.

**Play:** [Open The Unfolding](https://finn-arc.github.io/unfolding/)  
**Repository:** [Finn-arc/unfolding](https://github.com/Finn-arc/unfolding)

---

## The premise

Across different ages, different worlds have discovered the same impossible structure. Some called it a palace. Others called it a sanctuary, a prison, a machine, or a passage.

It changes. It remembers. It draws things in.

But is it preserving the worlds it has absorbed — or slowly consuming them?

You are here to find out.

## Features

- **Fast, aggressive combat** — close the distance, read enemy attacks, dodge, and strike.
- **Nine-wave expedition** — fight through escalating encounters and face a guardian every three waves.
- **Shifting arenas** — the structure changes the space around you as the run progresses.
- **Distinct guardians** — confront powerful bosses with different combat styles.
- **Build choices** — collect rewards and choose upgrades that shape your run.
- **Two ultimate styles** — switch between Burst and Beam, then hold to align and release to fire.
- **Keyboard, mouse, and controller support.**
- **Browser-native audio** — ambient atmosphere and combat effects generated with Web Audio.

## Controls

### Keyboard and mouse

| Input | Action |
| --- | --- |
| WASD / Arrow keys | Move |
| Space | Dodge |
| Shift | Jump |
| Left mouse button | Melee attack and aim |
| F | Three-hit light combo |
| Q | Use a Vitality Flask |
| Hold E, aim, release | Align and fire ultimate |
| T | Switch Burst / Beam |
| 1 / 2 / 3 | Select melee range |
| Right mouse button | Cycle melee range |
| M | Toggle sound |
| Esc | Return to the Threshold |

### Controller

| Input | Action |
| --- | --- |
| Left stick | Move |
| Right stick | Aim |
| A / Cross | Dodge |
| X / Square | Jump |
| R1 / RB | Melee attack |
| L1 / LB | Change melee range |
| L2 / LT | Align Burst |
| R2 / RT | Align Beam |
| B / Circle | Heal |
| R3 | Light combo |

Controller bindings can also be changed from **Controller Settings** in the menu. Connect your controller before entering the game.

## Play locally

The project is a static web game. No backend or build step is required.

1. Clone or download this repository.
2. Open the project folder in VS Code.
3. Start a local static server (for example, the **Live Server** extension).
4. Open the local URL in a modern desktop browser.

Phaser 3.90 is loaded from the jsDelivr CDN, so an internet connection is required when the game loads.

## Deploy with GitHub Pages

1. Keep `index.html` in the repository root.
2. Open **Settings → Pages** in the GitHub repository.
3. Under **Build and deployment**, select **Deploy from a branch**.
4. Choose the `main` branch and `/(root)`.
5. Save, then wait for the Pages deployment to complete.

The public URL for this repository is:

**https://finn-arc.github.io/unfolding/**

## Codebase

The game logic lives in a single JavaScript source file:

- **`src/main.js`** — the main game code, including scenes, combat, enemies, bosses, progression, controls, and audio.

The remaining root files are the lightweight browser entry point and page styling/assets. There is no separate backend, package setup, or multi-module source tree.

## Technical notes

- **Engine:** Phaser 3.90
- **Platform:** HTML, CSS, JavaScript
- **Rendering:** Browser canvas
- **Audio:** Web Audio API
- **Persistence:** Browser local storage
- **Hosting:** GitHub Pages

Audio begins after the first user interaction, in accordance with browser autoplay policies. Press **M** to mute or unmute during a run.

---

## One question from development

*What if dodges had no cooldown?*

Crazy. It would have been.

---

*Step inside. The structure is waiting.*
