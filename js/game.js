/* ============================================================
   game.js — orchestrates everything: state, input -> decisions,
   and hands off to animation.js / ui.js to actually show it.
   ============================================================ */

const GameState = {
  IDLE: "idle",
  DROPPING: "dropping", // covers the whole drop→grab→travel→release→land flow
  REWARD: "reward",
};

const Game = (() => {
  let state = GameState.IDLE;
  let collectedIds = [];
  let attemptsSinceLastGrab = 0;
  let pendingRewardToy = null;

  // -------------------------------------------------------- helpers ---

  function secretUnlocked() {
    const uniqueCollected = TOYS.filter((t) => !t.secret && collectedIds.includes(t.id)).length;
    return uniqueCollected >= CONFIG.gameplay.secretUnlockCount;
  }

  function eligibleToys() {
    return TOYS.filter((t) => !t.secret || secretUnlocked());
  }

  function getActiveToys() {
    const eligible = eligibleToys();
    const uncollected = eligible.filter((t) => !collectedIds.includes(t.id));
    // if everything obtainable has already been won, let her keep playing
    // for fun by refilling the machine rather than leaving it empty
    return uncollected.length > 0 ? uncollected : eligible;
  }

  function findNearestToy(xPct, toyList) {
    let nearest = null;
    let bestDist = Infinity;
    toyList.forEach((toy) => {
      const el = UI.getToyElement(toy.id);
      if (!el) return;
      const dist = Math.abs(toy.position.x - xPct);
      if (dist < bestDist) {
        bestDist = dist;
        nearest = toy;
      }
    });
    return { toy: nearest, distance: bestDist };
  }

  function refreshPlayfield() {
    UI.renderPlayfieldToys(getActiveToys());
  }

  function updateTargetHighlight() {
    if (state !== GameState.IDLE) return;
    UI.clearAllHighlights();
    const { toy, distance } = findNearestToy(Claw.getX(), getActiveToys());
    if (toy && distance <= CONFIG.gameplay.aimAssistThresholdPct) {
      UI.highlightToy(toy.id, true);
    }
  }

  // ------------------------------------------------------------ drop ---

  function performDrop({ forcedToy = null } = {}) {
    if (state !== GameState.IDLE) return;

    state = GameState.DROPPING;
    Claw.lockMovement();
    UI.setDropEnabled(false);
    UI.setSurpriseEnabled(false);
    UI.clearAllHighlights();

    const active = getActiveToys();
    const { toy: nearestToy, distance: rawDistance } = forcedToy
      ? { toy: forcedToy, distance: 0 }
      : findNearestToy(Claw.getX(), active);

    if (!nearestToy) {
      // nothing in the machine at all — shouldn't really happen, but
      // handle it gracefully instead of erroring
      Animation.playMiss().eventCallback("onComplete", () => finishAsMiss());
      return;
    }

    // the claw should visibly descend to *this toy's* height, not some
    // fixed depth, so the grab looks physically real rather than magnetic
    const targetDepth = nearestToy.position.y + CONFIG.drop.descendReachOffsetPct;

    // ---- hidden aim assist: nudge the claw a little toward the target ----
    if (CONFIG.gameplay.assistEnabled && !forcedToy && rawDistance <= CONFIG.gameplay.aimAssistThresholdPct) {
      Claw.nudgeToward(nearestToy.position.x, CONFIG.gameplay.aimAssistMaxShiftPct);
    }

    const finalDistance = forcedToy ? 0 : Math.abs(nearestToy.position.x - Claw.getX());

    // ---- generous + progressive grab radius ----
    const radius =
      CONFIG.gameplay.baseGrabRadiusPct + CONFIG.gameplay.grabRadiusStepPct * attemptsSinceLastGrab;
    const guaranteed =
      forcedToy !== null || attemptsSinceLastGrab >= CONFIG.gameplay.guaranteedAfterAttempts - 1;

    const success = guaranteed || finalDistance <= radius;

    if (!success) {
      attemptsSinceLastGrab += 1;
      const tl = Animation.playMiss(targetDepth);
      tl.eventCallback("onComplete", () => finishAsMiss());
      return;
    }

    // success!
    attemptsSinceLastGrab = 0;
    const toyEl = UI.getToyElement(nearestToy.id);
    Animation.playWinSequence({
      toy: nearestToy,
      toyEl,
      chuteXPct: CONFIG.chuteXPct,
      depthPct: targetDepth,
      onDone: () => finishAsWin(nearestToy),
    });
  }

  function finishAsMiss() {
    Claw.unlockMovement();
    UI.setDropEnabled(true);
    UI.setSurpriseEnabled(true);
    state = GameState.IDLE;
    UI.showToast("Almost! Try again ♡");
    updateTargetHighlight();
  }

  function finishAsWin(toy) {
    if (!collectedIds.includes(toy.id)) {
      collectedIds.push(toy.id);
      SaveData.saveCollection(collectedIds);
    }
    if (toy.secret) AudioManager.secretChime();
    else AudioManager.winChime();

    pendingRewardToy = toy;
    state = GameState.REWARD;
    UI.renderCollection(collectedIds, secretUnlocked());
    UI.showReward(toy);
  }

  function closeReward() {
    UI.hideReward();
    pendingRewardToy = null;
    state = GameState.IDLE;
    Claw.unlockMovement();
    UI.setDropEnabled(true);
    UI.setSurpriseEnabled(true);
    refreshPlayfield();
    updateTargetHighlight();
  }

  // -------------------------------------------------------- surprise ---

  function surpriseMe() {
    if (state !== GameState.IDLE) return;
    const active = getActiveToys();
    if (!active.length) return;

    const choice = active[Math.floor(Math.random() * active.length)];
    UI.setSurpriseEnabled(false);
    UI.setDropEnabled(false);
    Claw.lockMovement();

    Claw.setX(choice.position.x, { animate: true });
    AudioManager.clawMove();

    // give the travel tween time to finish, then guarantee the grab
    window.setTimeout(() => {
      Claw.unlockMovement();
      state = GameState.IDLE;
      performDrop({ forcedToy: choice });
    }, 450);
  }

  // ------------------------------------------------------------ reset ---

  function resetGame() {
    const confirmed = window.confirm(
      "Reset the whole game? This clears every collected toy and can't be undone."
    );
    if (!confirmed) return;

    // -- wipe progress --
    collectedIds = [];
    SaveData.clearCollection();
    attemptsSinceLastGrab = 0;
    pendingRewardToy = null;

    // -- close anything that might be open --
    UI.hideReward();
    UI.hideViewer();
    UI.closeCollectionPanel();

    // -- put the physical machine back to a clean idle state, even if a
    //    drop/win animation happened to be mid-flight --
    hardResetClaw();

    state = GameState.IDLE;
    UI.setDropEnabled(true);
    UI.setSurpriseEnabled(true);

    // -- redraw everything from scratch --
    refreshPlayfield();
    UI.renderCollection(collectedIds, secretUnlocked());
    updateTargetHighlight();
    UI.showToast("Everything's reset ♡");
  }

  function hardResetClaw() {
    const { rig, claw, cable } = Claw.els();

    // stop any in-flight GSAP tweens so nothing keeps animating after reset
    if (window.gsap) gsap.killTweensOf([rig, claw, cable]);

    // remove any toy currently mid-carry or mid-fall
    claw.querySelectorAll(".claw-toy").forEach((el) => el.remove());
    UI.dom.collectionWindow.querySelectorAll(".landed-toy").forEach((el) => el.remove());

    claw.classList.remove("is-closed", "has-toy");
    const idleDepth = CONFIG.claw.idleCableHeightPct + "%";
    cable.style.height = idleDepth;
    claw.style.top = idleDepth;

    Claw.unlockMovement();
    Claw.stopMoving();
    Claw.setX(CONFIG.claw.startX);
  }

  // -------------------------------------------------------------- init ---

  function init() {
    UI.cacheDom();
    collectedIds = SaveData.getCollection();

    Claw.init({
      rig: UI.dom.clawRig,
      claw: UI.dom.claw,
      cable: UI.dom.cable,
      onMove: () => {
        AudioManager.clawMove();
        updateTargetHighlight();
      },
    });

    Animation.init({
      machine: UI.dom.machine,
      rig: UI.dom.clawRig,
      claw: UI.dom.claw,
      cable: UI.dom.cable,
      collectionWindow: UI.dom.collectionWindow,
      chuteGlow: UI.dom.chuteGlow,
    });

    AudioManager.init();
    UI.setMuteButtonState(AudioManager.isMuted());

    refreshPlayfield();
    UI.renderCollection(collectedIds, secretUnlocked());
    updateTargetHighlight();

    UI.bindControlEvents({
      onLeftDown: () => { if (state === GameState.IDLE) Claw.startMoving(-1); },
      onLeftUp: () => Claw.stopMoving(),
      onRightDown: () => { if (state === GameState.IDLE) Claw.startMoving(1); },
      onRightUp: () => Claw.stopMoving(),
      onDrop: () => { AudioManager.buttonClick(); performDrop(); },
      onSurprise: () => { AudioManager.buttonClick(); surpriseMe(); },
      onMute: () => {
        const muted = AudioManager.toggleMuted();
        UI.setMuteButtonState(muted);
      },
      onOpenCollection: () => UI.renderCollection(collectedIds, secretUnlocked()),
      onResetGame: () => resetGame(),
      onContinue: () => { AudioManager.buttonClick(); closeReward(); },
      onViewToy: (id) => {
        const toy = getToyById(id);
        if (toy) UI.showViewer(toy);
      },
    });

    // gentle idle claw settle after the page loads
    if (window.gsap) {
      gsap.from(UI.dom.claw, { y: -10, duration: 0.8, ease: "bounce.out", delay: 0.3 });
    }
  }

  return { init };
})();

document.addEventListener("DOMContentLoaded", Game.init);
