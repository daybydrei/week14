# For You ♡ — a little claw machine

A cozy, pastel, pixel-art claw machine game, built as a personal gift. No
lives, no timer, no losing — just move the claw, press drop, and watch the
toy travel through the machine into the prize chute.

---

## 1. How to run it

It's a static site — no build step, no server-side code.

**Easiest:** double-click `index.html` to open it in a browser.

**Recommended (avoids any local-file quirks in some browsers):** serve it
with any static file server, for example:

```bash
cd claw-machine
python3 -m http.server 8080
# then open http://localhost:8080
```

or, if you have Node:

```bash
npx serve claw-machine
```

## 2. How to play

- **Desktop:** `←` / `A` and `→` / `D` to move, `Space` or the on-screen
  **DROP** button to drop the claw.
- **Mobile / tablet:** tap-and-hold the ◀ / ▶ buttons to move, tap **DROP**
  to play. All buttons use Pointer Events, so mouse, touch, and stylus all
  behave the same way.
- Tap the ribbon icon (🎀) to open your collection, tap a collected toy to
  re-read its message, or tap **🎁 Surprise me** to have the machine pick a
  toy for you.
- Tap the ↺ icon (or **reset everything** inside the collection panel) to
  wipe the collection and start fresh — it asks for confirmation first,
  since it can't be undone.

Progress is saved automatically (see §11), so closing the tab is safe.

## 3. Project structure

```
claw-machine/
├── index.html
├── assets/images/toys/     ← original SVG pixel-art sprites
├── css/                    ← style.css, machine.css, controls.css, animations.css
├── js/                     ← config.js, storage.js, audio.js, toys.js,
│                              claw.js, animation.js, ui.js, game.js
└── README.md
```

`js/game.js` is the only file that makes gameplay *decisions*. Everything
else either shows things (`ui.js`, `animation.js`), moves the claw
(`claw.js`), plays sound (`audio.js`), or holds data (`config.js`,
`toys.js`, `storage.js`).

## 4. Adding a new toy

Open `js/toys.js` and add one object to the `TOYS` array:

```js
{
  id: "otter",
  name: "Otter",
  image: "assets/images/toys/otter.svg",
  message: "Something short, warm, and yours to write.",
  position: { x: 55, y: 40 },   // % position inside the machine glass
  secret: false,
}
```

Then drop an `otter.svg` (or `.png`) into `assets/images/toys/`. Nothing
else in the engine needs to change — the playfield, collection grid, reward
card, and win animation are all data-driven off this array.

### Generating a matching sprite

Every toy sprite in this project was generated from `gen_sprites.py`
(included in the project root of the working copy this was built in — feel
free to recreate a similar script) using one shared **master art
direction**, so a new toy stays visually consistent:

> Original cute pastel pixel-art arcade aesthetic, chunky pixel shapes,
> limited cohesive palette (pastel cyan `#BFEEF0`, cream `#FFF6E9`, warm
> brown outline `#4A3222`, muted coral `#F6C6C0`), rounded plush silhouette,
> simple expressive face (two dot eyes, one small nose/blush), subtle
> pixel highlights, consistent lighting from the top-left, ~14×14 pixel
> grid, transparent background, no embedded text, no gradients, no
> photorealism.

If you'd rather hand-draw or commission a new sprite, keep it inside a
similar pixel grid and palette so it matches the rest of the set.

## 5. Changing messages

Messages live right next to each toy's data in `js/toys.js` — edit the
`message` string directly. Keep them short; the reward card is designed for
one to two sentences.

## 6. Changing toy positions

Each toy has `position: { x, y }` in `js/toys.js`, expressed as a
percentage of the glass area (0–100). Nudge these to rearrange the machine.

## 7. Changing colors / palette

All colors are CSS custom properties defined once at the top of
`css/style.css`, under `:root`. Change a value there (e.g. `--coral-strong`)
and it updates everywhere it's used.

## 8. Changing claw movement / feel

Open `js/config.js`:

- `claw.moveSpeedPctPerSec` — how fast the claw slides left/right.
- `drop.descendDuration`, `drop.liftDuration`, etc. — timing of each step
  of the win sequence (see `js/animation.js` → `playWinSequence`).

## 9. Changing the aim assist / difficulty

Also in `js/config.js`, under `gameplay`:

- `baseGrabRadiusPct` — how generous the very first attempt is.
- `grabRadiusStepPct` — how much more generous each subsequent miss gets.
- `guaranteedAfterAttempts` — after this many attempts at the same visit,
  the grab is guaranteed.
- `aimAssistMaxShiftPct` / `aimAssistThresholdPct` — how far and from how
  far away the claw will subtly drift toward a nearby toy before dropping.
- `assistEnabled: false` turns all of this off, for a more "real" claw
  machine feel.

There is intentionally no way to lose, run out of attempts, or see a
game-over screen — that's a design decision for this project, not a
limitation, but you're welcome to change it.

## 10. How the collection system works

- `collectedIds` (an array of toy `id`s) is the single source of truth for
  progress, held in memory by `game.js` and mirrored to `localStorage`.
- The secret toy (`secret: true` in `toys.js`) stays locked in the
  collection grid and hidden from the playfield until
  `CONFIG.gameplay.secretUnlockCount` *other* toys have been collected.
- Once every obtainable toy has been won, the machine "refills" so there's
  always something to play for — winning a repeat doesn't affect the saved
  collection.
- The ↺ **reset** button (in the top control row, or "reset everything" in
  the collection panel) is a full reset, not just the collection: it clears
  `collectedIds`, wipes the saved collection from `localStorage`, re-locks
  the secret toy, resets the attempt counter used by the progressive grab
  assistance, and returns the claw to its starting position — even if a
  drop/win animation happened to be mid-flight when it's pressed. It always
  asks for confirmation first, since it can't be undone. It does **not**
  touch the mute preference, since that's a personal setting rather than
  game progress.

## 11. How localStorage works

`js/storage.js` wraps `localStorage` behind a small API (`getCollection`,
`saveCollection`, `getMuted`, `saveMuted`, …) and fails silently if storage
is unavailable (e.g. private browsing in some browsers), so the game is
always playable even if progress can't be saved. Data is stored under the
keys defined in `CONFIG.storageKeys` in `js/config.js`.

## 12. Replacing images

Every toy is a single SVG built from a flat grid of colored squares — easy
to open in any text/code editor and tweak by hand, or replace outright with
a PNG (just update the `image` path in `js/toys.js`; anything with a
transparent background works). The machine body, glass, and claw are pure
CSS (see `css/machine.css`) rather than image files, specifically so the
claw's two arms, the cable, and the glass reflection can each move
independently in real time.

## 13. Adding background music / replacing sound effects

Sound effects (claw move, drop, close, grab, release, landing, win chime, …)
are synthesized on the fly with the Web Audio API in `js/audio.js` — no
files to manage there.

Background music is different: it's a real looping audio file you provide.

1. Drop your music file into `assets/audio/`, named `bg-music.mp4` (an
   audio-only mp4/m4a works fine — see the note in that folder).
2. That's it. `js/config.js` → `CONFIG.audio.bgMusicSrc` already points
   at that path, and `js/audio.js` wires it up to `<audio id="bgMusic">`
   in `index.html`.

It will loop continuously for as long as the page is open, starting the
moment she first taps, clicks, or presses a key (browsers block audio
from starting any earlier than that — it's not a bug). It mutes and
unmutes together with the ♪ button, along with all the sound effects.
If the file is missing or the browser can't play the format, it fails
silently and the rest of the game keeps working normally — check the
browser console for a note if you're not sure it loaded.

To use a different filename or format (mp3, ogg, …), just change
`CONFIG.audio.bgMusicSrc` — nothing else needs to change.

If you'd rather replace the *sound effects* with real audio files too,
swap the function bodies in `audio.js` — the public API
(`AudioManager.clawDrop()`, `.winChime()`, etc.) can stay the same so
nothing else in the project needs to change.

## 14. Deploying

This is a fully static site, so any static host works:

- **GitHub Pages:** push the `claw-machine/` folder to a repo and enable
  Pages on the `main` branch (root or `/docs`).
- **Netlify / Vercel / Cloudflare Pages:** drag-and-drop the folder, or
  connect the repo — no build command needed.
- **Anywhere else:** upload the folder over FTP/SFTP to any web host that
  serves static files.

No environment variables, no backend, no build step required.

---

Made with ♡.
