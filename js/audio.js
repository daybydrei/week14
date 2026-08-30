/* ============================================================
   audio.js — sound effects + looping background music.

   Sound effects are generated on the fly with the Web Audio API
   (soft, toy-box style blips) so the project stays dependency-free.
   Background music, however, is a real audio file you provide —
   see CONFIG.audio.bgMusicSrc. It loops continuously once it
   starts. Nothing plays until the player interacts with the page,
   so browser autoplay restrictions are never an issue.
   ============================================================ */

const AudioManager = (() => {
  let ctx = null;
  let muted = SaveData.getMuted();
  let unlocked = false;

  let bgMusicEl = null;
  let bgMusicFailed = false;

  function ensureContext() {
    if (ctx) return ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    return ctx;
  }

  function unlock() {
    if (unlocked) return;
    const c = ensureContext();
    if (c && c.state === "suspended") c.resume();
    unlocked = true;
    startBackgroundMusic();
  }

  function setupBackgroundMusic() {
    bgMusicEl = document.getElementById("bgMusic");
    if (!bgMusicEl) return;
    bgMusicEl.loop = true;
    bgMusicEl.volume = CONFIG.audio.bgMusicVolume;
    bgMusicEl.muted = muted;
    bgMusicEl.src = CONFIG.audio.bgMusicSrc;

    // If the file isn't there yet (or the browser can't play the
    // format), fail quietly — the rest of the game stays fully
    // playable, just without music.
    bgMusicEl.addEventListener("error", () => {
      if (bgMusicFailed) return;
      bgMusicFailed = true;
      console.info(
        `Background music not loaded (looked for "${CONFIG.audio.bgMusicSrc}"). ` +
          "Add a music file at that path to enable it — see README.md."
      );
    });
  }

  function startBackgroundMusic() {
    if (!bgMusicEl || bgMusicFailed || muted) return;
    try {
      const playPromise = bgMusicEl.play();
      if (playPromise && playPromise.catch) {
        playPromise.catch(() => {
          // Autoplay was blocked or the file couldn't be decoded —
          // harmless; it'll retry on the next unlock-worthy interaction.
        });
      }
    } catch (e) {
      // Some environments throw synchronously instead of rejecting a
      // promise — treat it the same way: fail quietly, game keeps going.
    }
  }

  function tone({ freq = 440, duration = 0.15, type = "sine", gain = 0.08, glideTo = null, delay = 0 }) {
    if (muted) return;
    const c = ensureContext();
    if (!c) return;
    const t0 = c.currentTime + delay;

    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (glideTo) osc.frequency.exponentialRampToValueAtTime(glideTo, t0 + duration);

    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(gain, t0 + Math.min(0.02, duration / 4));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);

    osc.connect(g);
    g.connect(c.destination);
    osc.start(t0);
    osc.stop(t0 + duration + 0.02);
  }

  function chord(freqs, opts = {}) {
    freqs.forEach((f, i) => tone({ ...opts, freq: f, delay: (opts.delay || 0) + i * (opts.stagger ?? 0.05) }));
  }

  return {
    init() {
      setupBackgroundMusic();

      // Unlock audio (and start music) on first user interaction, as
      // required by browsers.
      const unlockOnce = () => {
        unlock();
        window.removeEventListener("pointerdown", unlockOnce);
        window.removeEventListener("keydown", unlockOnce);
      };
      window.addEventListener("pointerdown", unlockOnce, { once: true });
      window.addEventListener("keydown", unlockOnce, { once: true });
    },

    isMuted() { return muted; },

    setMuted(value) {
      muted = value;
      SaveData.saveMuted(muted);
      if (bgMusicEl) {
        bgMusicEl.muted = muted;
        if (!muted) startBackgroundMusic();
      }
    },

    toggleMuted() {
      this.setMuted(!muted);
      return muted;
    },

    // -------- sound effects --------
    clawMove()   { tone({ freq: 320, duration: 0.05, type: "square", gain: 0.02 }); },
    clawDrop()   { tone({ freq: 260, duration: 0.35, type: "sine", gain: 0.07, glideTo: 140 }); },
    clawClose()  { tone({ freq: 520, duration: 0.09, type: "triangle", gain: 0.09 }); },
    grabSuccess(){ chord([660, 880], { duration: 0.16, type: "sine", gain: 0.08, stagger: 0.06 }); },
    clawRise()   { tone({ freq: 340, duration: 0.3, type: "sine", gain: 0.05, glideTo: 480 }); },
    toyRelease() { tone({ freq: 500, duration: 0.12, type: "triangle", gain: 0.08 }); },
    toyLand()    { tone({ freq: 220, duration: 0.14, type: "sine", gain: 0.09, glideTo: 160 }); },
    buttonClick(){ tone({ freq: 700, duration: 0.05, type: "square", gain: 0.03 }); },
    miss()       { tone({ freq: 300, duration: 0.22, type: "sine", gain: 0.05, glideTo: 220 }); },

    winChime() {
      chord([523.25, 659.25, 783.99, 1046.5], { duration: 0.5, type: "sine", gain: 0.07, stagger: 0.09 });
    },

    secretChime() {
      chord([392, 523.25, 659.25, 783.99, 987.77], { duration: 0.7, type: "sine", gain: 0.08, stagger: 0.08 });
    },
  };
})();
