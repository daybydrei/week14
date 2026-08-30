/* ============================================================
   config.js — every tunable number lives here.
   Change these to change the feel of the game.
   ============================================================ */

const CONFIG = {
  // --- horizontal claw travel, expressed as % of playfield width ---
  claw: {
    minX: 10,           // leftmost claw position (%)
    maxX: 90,           // rightmost claw position (%)
    startX: 50,          // starting position (%)
    moveSpeedPctPerSec: 34,   // how fast the claw travels while held
    keyboardStep: 2.2,       // % moved per animation frame while a key is held
    idleCableHeightPct: 18,  // resting cable/claw depth, as % of glass height
  },

  // --- vertical drop ---
  drop: {
    // the claw now descends to the actual height of the toy it's aiming
    // for (see game.js), rather than one fixed depth — this fallback is
    // only used on the rare occasion there's no target toy at all.
    descendYFallback: 60,
    // how far below a toy's own position (%) the claw stops, so the
    // pincer visually closes around it rather than on top of it.
    descendReachOffsetPct: 6,
    minDescendY: 20,
    maxDescendY: 88,
    descendDuration: 0.55,
    closeDuration: 0.22,
    liftDuration: 0.5,
    travelToChuteDuration: 0.9,
    releaseDuration: 0.18,
    fallDuration: 0.45,
    bounceDuration: 0.5,
  },

  // --- generous, stress-free grabbing ---
  gameplay: {
    assistEnabled: true,
    baseGrabRadiusPct: 9,       // logical grab radius as % of playfield width, attempt 1
    grabRadiusStepPct: 4,       // radius grows per missed attempt
    guaranteedAfterAttempts: 3, // 3rd+ attempt on the same target is a sure thing
    aimAssistMaxShiftPct: 12,   // how far the claw can subtly drift toward a toy before dropping
    aimAssistThresholdPct: 22,  // only nudge if a toy is within this range of the claw
    secretUnlockCount: 5,       // collect this many toys to unlock the secret one
  },

  // --- misc ---
  chuteXPct: 88, // horizontal position (%) of the prize chute, where claw delivers toys

  // --- background music ---
  audio: {
    // drop your music file at this exact path (any browser-playable
    // audio format works: mp4/m4a, mp3, ogg — just update the path/type
    // below if you use a different filename or format)
    bgMusicSrc: "assets/audio/bg-music.mp4",
    bgMusicVolume: 0.22, // kept low so it sits behind the sound effects
  },

  storageKeys: {
    collection: "clawMachine.collection.v1",
    muted: "clawMachine.muted.v1",
  },
};
