/* ============================================================
   ui.js — DOM rendering + input wiring.
   No gameplay decisions here; just show state and forward
   user intent (button presses, key presses) to game.js.
   ============================================================ */

const UI = (() => {
  const dom = {};
  let toastTimer = null;

  function cacheDom() {
    dom.machine = document.getElementById("machine");
    dom.playfield = document.getElementById("playfield");
    dom.clawRig = document.getElementById("clawRig");
    dom.claw = document.getElementById("claw");
    dom.cable = document.getElementById("clawCable");
    dom.collectionWindow = document.getElementById("collectionWindow");
    dom.chuteGlow = document.getElementById("chuteGlow");

    dom.btnLeft = document.getElementById("btnLeft");
    dom.btnRight = document.getElementById("btnRight");
    dom.btnDrop = document.getElementById("btnDrop");
    dom.surpriseBtn = document.getElementById("surpriseBtn");
    dom.muteBtn = document.getElementById("muteBtn");

    dom.collectedCount = document.getElementById("collectedCount");
    dom.totalCount = document.getElementById("totalCount");

    dom.collectionToggleBtn = document.getElementById("collectionToggleBtn");
    dom.collectionPanel = document.getElementById("collectionPanel");
    dom.closeCollectionBtn = document.getElementById("closeCollectionBtn");
    dom.collectionGrid = document.getElementById("collectionGrid");
    dom.resetBtn = document.getElementById("resetBtn");
    dom.resetGameBtn = document.getElementById("resetGameBtn");

    dom.rewardOverlay = document.getElementById("rewardOverlay");
    dom.rewardCard = document.getElementById("rewardCard");
    dom.rewardToyImg = document.getElementById("rewardToyImg");
    dom.rewardToyName = document.getElementById("rewardToyName");
    dom.rewardToyMessage = document.getElementById("rewardToyMessage");
    dom.continueBtn = document.getElementById("continueBtn");

    dom.viewerOverlay = document.getElementById("viewerOverlay");
    dom.viewerCard = document.getElementById("viewerCard");
    dom.viewerTitle = document.getElementById("viewerTitle");
    dom.viewerToyImg = document.getElementById("viewerToyImg");
    dom.viewerToyName = document.getElementById("viewerToyName");
    dom.viewerToyMessage = document.getElementById("viewerToyMessage");
    dom.viewerCloseBtn = document.getElementById("viewerCloseBtn");

    dom.missToast = document.getElementById("missToast");
    dom.hintText = document.getElementById("hintText");
  }

  // -------------------------------------------------- playfield toys ---

  function renderPlayfieldToys(activeToys) {
    dom.playfield.innerHTML = "";
    activeToys.forEach((toy) => {
      const el = document.createElement("div");
      el.className = "toy";
      el.dataset.toyId = toy.id;
      el.style.left = toy.position.x + "%";
      el.style.top = toy.position.y + "%";
      el.innerHTML = `
        <div class="toy__shadow"></div>
        <img src="${toy.image}" alt="${toy.name}" draggable="false">
      `;
      dom.playfield.appendChild(el);
    });
  }

  function getToyElement(id) {
    return dom.playfield.querySelector(`.toy[data-toy-id="${id}"]`);
  }

  function highlightToy(id, on) {
    const el = getToyElement(id);
    if (el) el.classList.toggle("is-target", on);
  }

  function clearAllHighlights() {
    dom.playfield.querySelectorAll(".toy.is-target").forEach((el) => el.classList.remove("is-target"));
  }

  // -------------------------------------------------------- collection ---

  function renderCollection(collectedIds, secretUnlocked) {
    dom.collectionGrid.innerHTML = "";
    TOYS.forEach((toy) => {
      const collected = collectedIds.includes(toy.id);
      const locked = toy.secret ? !collected || !secretUnlocked : !collected;

      const slot = document.createElement("button");
      slot.type = "button";
      slot.className =
        "collection-slot " +
        (locked ? "collection-slot--locked" : "collection-slot--unlocked") +
        (toy.secret ? " collection-slot--secret" : "");
      slot.setAttribute("aria-label", locked ? "Locked toy" : toy.name);

      if (!locked) {
        slot.innerHTML = `<img src="${toy.image}" alt="${toy.name}" draggable="false">`;
        slot.addEventListener("click", () => handlers.onViewToy?.(toy.id));
      }
      dom.collectionGrid.appendChild(slot);
    });

    const collectedCount = TOYS.filter((t) => collectedIds.includes(t.id)).length;
    dom.collectedCount.textContent = collectedCount;
    dom.totalCount.textContent = TOYS.length;
  }

  function openCollectionPanel() {
    dom.collectionPanel.classList.add("is-open");
  }
  function closeCollectionPanel() {
    dom.collectionPanel.classList.remove("is-open");
  }
  function toggleCollectionPanel() {
    dom.collectionPanel.classList.toggle("is-open");
  }

  // ----------------------------------------------------------- reward ---

  function showReward(toy) {
    dom.rewardToyImg.innerHTML = `<img src="${toy.image}" alt="${toy.name}" draggable="false">`;
    dom.rewardToyName.textContent = toy.name === "???" ? "A secret toy" : toy.name;
    dom.rewardToyMessage.textContent = toy.message;
    document.getElementById("rewardTitle").textContent = toy.secret
      ? "✨ you found the secret one ✨"
      : "✨ you got it! ✨";
    dom.rewardOverlay.classList.add("is-visible");
    dom.rewardOverlay.setAttribute("aria-hidden", "false");
    Animation.playRewardCardIn(dom.rewardCard);
    dom.continueBtn.focus();
  }

  function hideReward() {
    dom.rewardOverlay.classList.remove("is-visible");
    dom.rewardOverlay.setAttribute("aria-hidden", "true");
  }

  function showViewer(toy) {
    dom.viewerToyImg.innerHTML = `<img src="${toy.image}" alt="${toy.name}" draggable="false">`;
    dom.viewerToyName.textContent = toy.name === "???" ? "A secret toy" : toy.name;
    dom.viewerTitle.textContent = toy.secret ? "✨ your secret toy ✨" : "♡";
    dom.viewerToyMessage.textContent = toy.message;
    dom.viewerOverlay.classList.add("is-visible");
    dom.viewerOverlay.setAttribute("aria-hidden", "false");
    Animation.playRewardCardIn(dom.viewerCard);
  }

  function hideViewer() {
    dom.viewerOverlay.classList.remove("is-visible");
    dom.viewerOverlay.setAttribute("aria-hidden", "true");
  }

  function showToast(text) {
    dom.missToast.textContent = text;
    dom.missToast.classList.remove("is-visible");
    void dom.missToast.offsetWidth; // restart animation
    dom.missToast.classList.add("is-visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => dom.missToast.classList.remove("is-visible"), 1800);
  }

  function setMuteButtonState(muted) {
    dom.muteBtn.setAttribute("aria-pressed", muted ? "true" : "false");
    dom.muteBtn.setAttribute("aria-label", muted ? "Unmute sound" : "Mute sound");
  }

  function setDropEnabled(enabled) {
    dom.btnDrop.disabled = !enabled;
  }
  function setSurpriseEnabled(enabled) {
    dom.surpriseBtn.disabled = !enabled;
  }

  // ------------------------------------------------------------ input ---

  let handlers = {};

  function bindControlEvents(h) {
    handlers = h;

    // -- pointer-based D-pad (mouse, touch, stylus all unified) --
    const bindHold = (el, onDown, onUp) => {
      el.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        el.setPointerCapture?.(e.pointerId);
        el.classList.add("is-pressed");
        onDown();
      });
      const release = () => {
        el.classList.remove("is-pressed");
        onUp();
      };
      el.addEventListener("pointerup", release);
      el.addEventListener("pointercancel", release);
      el.addEventListener("pointerleave", release);
    };

    bindHold(dom.btnLeft, () => handlers.onLeftDown?.(), () => handlers.onLeftUp?.());
    bindHold(dom.btnRight, () => handlers.onRightDown?.(), () => handlers.onRightUp?.());

    dom.btnDrop.addEventListener("click", () => handlers.onDrop?.());
    dom.surpriseBtn.addEventListener("click", () => handlers.onSurprise?.());
    dom.muteBtn.addEventListener("click", () => handlers.onMute?.());
    dom.collectionToggleBtn.addEventListener("click", () => {
      toggleCollectionPanel();
      handlers.onOpenCollection?.();
    });
    dom.closeCollectionBtn.addEventListener("click", () => closeCollectionPanel());
    dom.resetBtn.addEventListener("click", () => handlers.onResetGame?.());
    dom.resetGameBtn.addEventListener("click", () => handlers.onResetGame?.());
    dom.continueBtn.addEventListener("click", () => handlers.onContinue?.());
    dom.viewerCloseBtn.addEventListener("click", () => hideViewer());
    dom.rewardOverlay.addEventListener("click", (e) => {
      if (e.target === dom.rewardOverlay) handlers.onContinue?.();
    });
    dom.viewerOverlay.addEventListener("click", (e) => {
      if (e.target === dom.viewerOverlay) hideViewer();
    });

    // -- keyboard --
    const activeKeys = new Set();
    window.addEventListener("keydown", (e) => {
      const key = e.key.toLowerCase();
      if (["arrowleft", "a", "arrowright", "d", " "].includes(key)) {
        e.preventDefault(); // stop page scroll
      }
      if (activeKeys.has(key)) return;
      activeKeys.add(key);

      if (key === "arrowleft" || key === "a") handlers.onLeftDown?.();
      else if (key === "arrowright" || key === "d") handlers.onRightDown?.();
      else if (key === " ") handlers.onDrop?.();
      else if (key === "escape") {
        hideViewer();
      }
    });
    window.addEventListener("keyup", (e) => {
      const key = e.key.toLowerCase();
      activeKeys.delete(key);
      if (key === "arrowleft" || key === "a") handlers.onLeftUp?.();
      else if (key === "arrowright" || key === "d") handlers.onRightUp?.();
    });
  }

  function setHint(text) {
    dom.hintText.textContent = text;
  }

  return {
    cacheDom,
    dom,
    renderPlayfieldToys,
    getToyElement,
    highlightToy,
    clearAllHighlights,
    renderCollection,
    openCollectionPanel,
    closeCollectionPanel,
    toggleCollectionPanel,
    showReward,
    hideReward,
    showViewer,
    hideViewer,
    showToast,
    setMuteButtonState,
    setDropEnabled,
    setSurpriseEnabled,
    bindControlEvents,
    setHint,
  };
})();
