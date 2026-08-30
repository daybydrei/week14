/* ============================================================
   animation.js — every GSAP timeline the game uses.
   Keep gameplay decisions out of here; this file only knows
   how to *show* things, not decide them.
   ============================================================ */

const Animation = (() => {
  const reduceMotion =
    window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  let els = {}; // cached DOM references, set via init()

  function init(refs) {
    els = refs;
  }

  function spawnParticles(container, { count = 10, chars = ["✦", "✧", "♡", "・"], spreadX = 120, spreadY = 90 } = {}) {
    if (reduceMotion) count = Math.min(count, 4);
    const rect = container.getBoundingClientRect();
    const parentRect = container.offsetParent
      ? container.offsetParent.getBoundingClientRect()
      : rect;

    for (let i = 0; i < count; i++) {
      const p = document.createElement("span");
      p.className = "particle";
      p.textContent = chars[Math.floor(Math.random() * chars.length)];
      p.style.color = i % 2 === 0 ? "#EDA6A0" : "#8FDCE0";
      const startX = rect.left - parentRect.left + rect.width / 2;
      const startY = rect.top - parentRect.top + rect.height / 2;
      p.style.left = startX + "px";
      p.style.top = startY + "px";
      container.offsetParent?.appendChild(p);

      const angle = (Math.PI * 2 * i) / count + Math.random() * 0.6;
      const dist = 30 + Math.random() * spreadX;
      gsap.fromTo(
        p,
        { x: 0, y: 0, opacity: 1, scale: 0.6 },
        {
          x: Math.cos(angle) * dist,
          y: Math.sin(angle) * dist - spreadY * 0.3,
          opacity: 0,
          scale: 1.1,
          duration: 0.9 + Math.random() * 0.5,
          ease: "power2.out",
          onComplete: () => p.remove(),
        }
      );
    }
  }

  function screenShake() {
    if (reduceMotion) return;
    els.machine.classList.remove("is-shaking");
    // force reflow so the animation can restart
    void els.machine.offsetWidth;
    els.machine.classList.add("is-shaking");
  }

  // ---------------------------------------------------------- MISS -----
  function playMiss(depthPct) {
    const tl = gsap.timeline();
    const cable = els.cable;
    const claw = els.claw;
    const d = CONFIG.drop;
    const idleDepth = CONFIG.claw.idleCableHeightPct + "%";
    const targetDepth = clampDepth(depthPct ?? d.descendYFallback);
    const scaledDuration = scaleDurationForDepth(targetDepth, d.descendDuration);

    tl.to(cable, { height: targetDepth + "%", duration: scaledDuration, ease: "power1.in" }, 0)
      .to(claw, { top: targetDepth + "%", duration: scaledDuration, ease: "power1.in" }, 0)
      .call(() => Claw.setClosed())
      .to({}, { duration: d.closeDuration })
      .call(() => Claw.setOpen())
      .to(cable, { height: idleDepth, duration: scaledDuration, ease: "power1.out" })
      .to(claw, { top: idleDepth, duration: scaledDuration, ease: "power1.out" }, "<");

    return tl;
  }

  // small helpers so the claw travels proportionally further/slower for
  // toys that sit deeper in the glass, instead of always taking the same
  // amount of time regardless of distance
  function clampDepth(depthPct) {
    const d = CONFIG.drop;
    return Math.min(d.maxDescendY, Math.max(d.minDescendY, depthPct));
  }
  function scaleDurationForDepth(depthPct, baseDuration) {
    const ratio = depthPct / CONFIG.drop.descendYFallback;
    const clampedRatio = Math.min(1.4, Math.max(0.55, ratio));
    return baseDuration * clampedRatio;
  }

  // ------------------------------------------------------- WIN FLOW -----
  /**
   * Plays the full grab -> carry -> release -> land sequence.
   * @param {Object} opts
   *   toy: toy data object
   *   toyEl: the DOM element sitting in the playfield
   *   chuteXPct: horizontal % to travel to
   *   depthPct: how far down (% of glass height) the claw should
   *     actually descend — pass the toy's own vertical position so the
   *     claw visibly stops right at the toy instead of overshooting it
   *   onToyAttached / onLanded / onDone: callback hooks
   */
  function playWinSequence({ toy, toyEl, chuteXPct, depthPct, onLanded, onDone }) {
    const tl = gsap.timeline();
    const cable = els.cable;
    const claw = els.claw;
    const rig = els.rig;
    const d = CONFIG.drop;
    const idleDepth = CONFIG.claw.idleCableHeightPct + "%";
    const targetDepth = clampDepth(depthPct ?? d.descendYFallback);
    const scaledDescend = scaleDurationForDepth(targetDepth, d.descendDuration);
    const scaledLift = scaleDurationForDepth(targetDepth, d.liftDuration);

    // STEP 1 — DROP (descends to the toy's own height, not a fixed depth)
    tl.addLabel("drop")
      .call(() => AudioManager.clawDrop())
      .to(cable, { height: targetDepth + "%", duration: scaledDescend, ease: "power1.in" }, "drop")
      .to(claw, { top: targetDepth + "%", duration: scaledDescend, ease: "power1.in" }, "drop");

    // STEP 2 — CLOSE
    tl.addLabel("close")
      .call(() => {
        Claw.setClosed();
        AudioManager.clawClose();
      })
      .to({}, { duration: d.closeDuration });

    // STEP 3 — GRAB / ATTACH
    let clawToyEl;
    tl.addLabel("grab")
      .call(() => {
        AudioManager.grabSuccess();
        // hide the toy where it sat in the playfield
        gsap.to(toyEl, { opacity: 0, scale: 0.7, duration: 0.18 });
        // create the carried-toy element inside the claw
        clawToyEl = document.createElement("div");
        clawToyEl.className = "claw-toy";
        clawToyEl.innerHTML = `<img src="${toy.image}" alt="${toy.name}" draggable="false">`;
        claw.appendChild(clawToyEl);
        gsap.fromTo(clawToyEl, { scale: 0.4, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.22, ease: "back.out(2)" });
        Claw.setHasToy(true);
      });

    // STEP 4 — LIFT
    tl.addLabel("lift")
      .call(() => AudioManager.clawRise())
      .to(cable, { height: idleDepth, duration: scaledLift, ease: "power1.out" }, "lift")
      .to(claw, { top: idleDepth, duration: scaledLift, ease: "power1.out" }, "lift")
      .call(() => toyEl.remove());

    // STEP 5 — SWING (runs in parallel with travel)
    if (clawToyEl) {
      const swingTl = gsap.timeline({ repeat: 2, yoyo: true });
      swingTl
        .to(clawToyEl, { rotation: -8, duration: 0.22, ease: "sine.inOut" })
        .to(clawToyEl, { rotation: 8, duration: 0.32, ease: "sine.inOut" })
        .to(clawToyEl, { rotation: -3, duration: 0.24, ease: "sine.inOut" })
        .to(clawToyEl, { rotation: 0, duration: 0.2, ease: "sine.inOut" });
      tl.add(swingTl, "lift+=0.1");
    }

    // STEP 6 — TRAVEL to the chute
    tl.addLabel("travel", "lift+=0.15")
      .to(rig, { left: chuteXPct + "%", duration: d.travelToChuteDuration, ease: "power2.inOut" }, "travel")
      .call(() => AudioManager.clawMove(), null, "travel");

    // small dip toward the chute like the claw is delivering the toy
    tl.to(cable, { height: "26%", duration: d.travelToChuteDuration * 0.5, ease: "power1.inOut" }, "travel")
      .to(claw, { top: "26%", duration: d.travelToChuteDuration * 0.5, ease: "power1.inOut" }, "travel")
      .to(cable, { height: idleDepth, duration: d.travelToChuteDuration * 0.5, ease: "power1.inOut" }, "travel+=" + d.travelToChuteDuration * 0.5)
      .to(claw, { top: idleDepth, duration: d.travelToChuteDuration * 0.5, ease: "power1.inOut" }, "travel+=" + d.travelToChuteDuration * 0.5);

    // STEP 7 — RELEASE
    tl.addLabel("release")
      .call(() => {
        Claw.setOpen();
        Claw.setHasToy(false);
        AudioManager.toyRelease();
      })
      .to({}, { duration: d.releaseDuration });

    // STEP 8 — FALL (toy drops out of view, "through" the chute)
    tl.addLabel("fall")
      .call(() => {
        if (!clawToyEl) return;
        gsap.to(clawToyEl, {
          y: 60,
          rotation: 25,
          opacity: 0,
          duration: d.fallDuration,
          ease: "power2.in",
          onComplete: () => clawToyEl.remove(),
        });
      })
      .to({}, { duration: d.fallDuration });

    // STEP 9 — LAND in the collection window
    tl.addLabel("land")
      .call(() => {
        AudioManager.toyLand();
        screenShake();

        const landed = document.createElement("div");
        landed.className = "landed-toy";
        landed.innerHTML = `<img src="${toy.image}" alt="${toy.name}" draggable="false">`;
        els.collectionWindow.appendChild(landed);

        gsap.fromTo(
          landed,
          { y: -70, scale: 0.85, rotation: -6, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            rotation: 0,
            duration: d.bounceDuration,
            ease: "bounce.out",
          }
        );
        // STEP 10 — squash on impact
        gsap.fromTo(
          landed,
          { scaleX: 1, scaleY: 1 },
          { scaleX: 1.18, scaleY: 0.8, duration: 0.1, delay: d.bounceDuration * 0.62, yoyo: true, repeat: 1, ease: "power1.inOut" }
        );

        // STEP 11 — celebrate
        spawnParticles(els.collectionWindow, { count: 12 });
        if (els.chuteGlow) {
          gsap.fromTo(els.chuteGlow, { opacity: 0.9 }, { opacity: 0.3, duration: 0.8, ease: "power1.out" });
        }

        if (onLanded) onLanded(landed);
      })
      .to({}, { duration: 0.5 })
      .call(() => {
        if (onDone) onDone();
      });

    return tl;
  }

  // ------------------------------------------------------- REWARD CARD -----
  function playRewardCardIn(cardEl) {
    const sparkles = cardEl.querySelectorAll(".reward-card__sparkles span");
    const tl = gsap.timeline();
    tl.fromTo(
      cardEl,
      { scale: 0.7, opacity: 0, y: 20 },
      { scale: 1, opacity: 1, y: 0, duration: 0.5, ease: "back.out(1.8)" }
    );
    if (sparkles.length && !reduceMotion) {
      tl.fromTo(
        sparkles,
        { opacity: 0, scale: 0.3 },
        { opacity: 1, scale: 1, duration: 0.35, stagger: 0.06, ease: "back.out(2)" },
        "-=0.2"
      ).to(sparkles, { opacity: 0, duration: 0.6, delay: 0.4 });
    }
    return tl;
  }

  return {
    init,
    playMiss,
    playWinSequence,
    playRewardCardIn,
    spawnParticles,
    screenShake,
    reduceMotion,
  };
})();
