# Bracken and Buck

A deer stalking game set in Ireland, played in the browser on a phone or computer.

Stalk fallow, sika and red deer with real wind, scent, ballistics, open seasons and legal light. Then track, gralloch, drag out and log the cull. It also has a handbook, a theory test, and a rifle range with the HCAP range test.

All the grounds are invented, including the woods in Waterford and Tipperary. The laws and range test were checked on 27 December 2026. Rules change, so check NPWS before a real outing. This is a game, not legal advice.

## Run it

Browsers won't load the game from a double-clicked file. Serve the folder instead:

    python3 -m http.server 8000

Then open http://localhost:8000. To host it on GitHub Pages, turn Pages on for the branch that holds these files. There is no build step. Everything it needs is in this folder, so it loads nothing from other sites. It saves your settings and cull log in your own browser only.

## Files

- `index.html`: screens and styles
- `js/game.js`: main loop, shooting, scoring, map
- `js/world.js`: ground, trees, sky
- `js/deer.js`: deer and how they behave
- `js/woods.js`: the four invented woods
- `js/data.js`: grounds, law, handbook, quiz
- `js/field.js`: the gralloch
- `js/ui.js`, `js/audio.js`: menus and sound
- `a/`: models and pictures
- `lib/`: three.js and the fonts
- `licences/`: licence texts for other people's work

See `CREDITS.md` for where everything came from.

## Rights

The game code, words, woods and the maker's own photos are copyright of the maker, all rights reserved, unless a licence is added here later. Work by others keeps its own licence, listed in `CREDITS.md`.

## Please note

It shows hunting and the preparing of a carcass, drawn plainly and without gore. It is not training, and passing a test in the game is not a certificate. Real shooting needs the right licences, permission and safety training.
