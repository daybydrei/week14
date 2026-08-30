/* ============================================================
   claw.js — everything about moving and posing the claw.
   Gameplay decisions (what happens when you drop) live in
   game.js; this file only knows how to move itself around.
   ============================================================ */

const Claw = (() => {
  let xPct = CONFIG.claw.startX;
  let heldDirection = 0; // -1 left, 0 idle, 1 right
  let rafId = null;
  let lastFrameTime = null;
  let movementLocked = false; // true while dropping/animating

  let rigEl, clawEl, cableEl;
  let onMoveTick = null; // optional callback fired each frame while moving

  function clamp(v) {
    return Math.min(CONFIG.claw.maxX, Math.max(CONFIG.claw.minX, v));
  }

  function applyPosition() {
    rigEl.style.left = xPct + "%";
  }

  function frame(ts) {
    if (lastFrameTime === null) lastFrameTime = ts;
    const dt = (ts - lastFrameTime) / 1000;
    lastFrameTime = ts;

    if (heldDirection !== 0 && !movementLocked) {
      const delta = CONFIG.claw.moveSpeedPctPerSec * dt * heldDirection;
      const next = clamp(xPct + delta);
      if (next !== xPct) {
        xPct = next;
        applyPosition();
        if (onMoveTick) onMoveTick();
      }
    }

    if (heldDirection !== 0) {
      rafId = requestAnimationFrame(frame);
    } else {
      rafId = null;
      lastFrameTime = null;
    }
  }

  function startMoving(direction) {
    if (movementLocked) return;
    heldDirection = direction;
    if (rafId === null) {
      lastFrameTime = null;
      rafId = requestAnimationFrame(frame);
    }
  }

  function stopMoving() {
    heldDirection = 0;
  }

  return {
    init({ rig, claw, cable, onMove }) {
      rigEl = rig;
      clawEl = claw;
      cableEl = cable;
      onMoveTick = onMove || null;
      xPct = CONFIG.claw.startX;
      applyPosition();
    },

    getX() { return xPct; },

    setX(value, { animate = false } = {}) {
      xPct = clamp(value);
      if (animate && window.gsap) {
        gsap.to(rigEl, { left: xPct + "%", duration: 0.4, ease: "power2.inOut" });
      } else {
        applyPosition();
      }
    },

    nudgeToward(targetXPct, maxShiftPct) {
      const diff = targetXPct - xPct;
      const shift = Math.max(-maxShiftPct, Math.min(maxShiftPct, diff));
      xPct = clamp(xPct + shift);
      applyPosition();
    },

    startMoving,
    stopMoving,

    lockMovement() {
      movementLocked = true;
      heldDirection = 0;
    },
    unlockMovement() {
      movementLocked = false;
    },
    isLocked() { return movementLocked; },

    setOpen() {
      clawEl.classList.remove("is-closed");
    },
    setClosed() {
      clawEl.classList.add("is-closed");
    },
    setHasToy(has) {
      clawEl.classList.toggle("has-toy", has);
    },

    els() {
      return { rig: rigEl, claw: clawEl, cable: cableEl };
    },
  };
})();
