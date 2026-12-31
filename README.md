# THE UNFOLDING

A browser-based dark-fantasy 2.5D action roguelite. Explore the structure, survive nine waves, defeat its guardians and choose how your character evolves.

## Run locally

1. Extract the project.
2. Open the folder in VS Code.
3. Start **Live Server** (or any static HTTP server) from `index.html`.
4. Open the local URL in a modern desktop browser.

The game uses Phaser 3.90 from jsDelivr, so an internet connection is required when the browser first loads the game. Character sprites and sound effects are generated in the game code; no separate asset download is needed.

## Controls

### Keyboard + mouse
- WASD / Arrow keys: move
- Space: dodge
- Shift: jump
- Left mouse: melee attack and aim
- F: three-hit light combo
- Q: consume a Vitality Flask
- Hold E, aim, release: fire ultimate
- T: switch Burst / Beam ultimate
- 1 / 2 / 3: melee range
- Right mouse: cycle melee range
- M: toggle sound
- Esc: return to the Threshold

### Controller
- Left stick: move
- Right stick: aim
- A / Cross: dodge
- X / Square: jump
- R1 / RB: melee attack
- L1 / LB: change range
- L2 / LT: hold to align Burst, release to fire
- R2 / RT: hold to align Beam, release to fire
- B / Circle: heal
- R3: light combo

Controller bindings can be changed from Controller Settings in the menu.

## Deployment (GitHub Pages)

This is a static website; no backend or build step is required.

1. Create a GitHub repository (for example `the-unfolding`).
2. Upload the contents of this folder to the repository root (make sure `index.html` is at the root).
3. In GitHub, open **Settings → Pages**.
4. Under **Build and deployment**, choose **Deploy from a branch**.
5. Select `main` and `/ (root)`, then Save.
6. Wait for the Pages deployment to finish. Your public URL will be shown in the Pages section, usually `https://YOUR-USERNAME.github.io/REPOSITORY-NAME/`.

The game can then be opened from any modern desktop browser at that URL. For controller support, use a browser with Gamepad API support (Chrome, Edge or Firefox) and connect the controller before entering the game. Fullscreen must be initiated by a user action, as required by browsers.

## Project structure

```text
the-unfolding-game/
├── index.html
├── style.css
├── README.md
├── .nojekyll
└── src/
    └── main.js
```

## Notes

- Phaser is loaded from jsDelivr CDN.
- Pixel-art character sprites are procedurally drawn at runtime.
- Ambient drone and combat sound effects are synthesized with Web Audio after the first user interaction.
- Progression shards and controller bindings are stored in browser local storage.


### Audio
The game generates its ambient soundtrack and combat sound effects in the browser using Web Audio. Audio starts after the first click or key press (browser autoplay policy). Press **M** during a run to mute/unmute.
