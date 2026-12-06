# whip_loadingscreen

The loading screen for [WHIP](https://github.com/WHIPFX/txAdmin-recipe): the WHIP logo over a drifting 3D blueprint,
shown from the moment a player connects until WHIP's landing page is ready.

## Features

- **The logo is the loading light.** The four circles of the logo's I light up in turn, each with one of WHIP's
  interaction icons.
- **A blueprint of WHIP.** Behind the logo, a blueprint sheet tilted in 3D drifts past, drawn with garages, a shop, a
  house, Director runs and interaction prompts.
- **WHIP's map at the end.** Once the game has loaded, the blueprint gives way to WHIP's 3D map drifting over Los
  Santos while WHIP starts up. FiveM's own in-between view never shows. When the landing page is ready, the map flies
  onto its shot and fades into the game, the logo settling where the landing page shows its own.
- **A fallback.** A game that can't run WebGL 2 shows the logo on black.

## Requirements

`whip_core`, which takes the screen away, and `whip_media_map`, which holds the map. Without the map's files the
blueprint stays to the end. If `whip_core` isn't running, the screen closes itself 15 seconds after the game has
loaded.

## Installation

WHIP's txAdmin recipe installs it.

By hand, put `whip_loadingscreen` in your `resources` folder and add this line to `server.cfg`, after
`ensure whip_core`:

```cfg
ensure whip_loadingscreen
```

Run one loading screen only. WHIP's setup report (`whipsetup` in the server console) flags a second one. To use a
different loading screen, remove this one and ensure yours: whip_core closes any loading screen (WHIP's docs, "Loading
screen", say how one can hand over to the landing page as this one does).

## Changing it

To see it in a browser, run `node dev/bp/serve.js` and open the address it prints. To change the blueprint, edit
`dev/blueprint.js` and run `node dev/blueprint.js`; it needs Node.js and Google Chrome (set `CHROME` to Chrome's path
if it isn't found). Nothing in `dev/` is sent to players.

## License

whip_loadingscreen is licensed under the GNU LGPL 3.0; see `COPYING.LESSER`, and `COPYING` for the GPL 3.0 it builds
on. The licence doesn't cover the WHIP name and logo. `NOTICE.md` says what else it doesn't cover, including three.js
(MIT); `whip_core`'s `NOTICE.md` is the full list.
