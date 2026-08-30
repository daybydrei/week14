/* ============================================================
   storage.js — thin localStorage wrapper.
   Keeps the collection and mute state across visits/refreshes.
   ============================================================ */

const SaveData = {
  _available: null,

  isAvailable() {
    if (this._available !== null) return this._available;
    try {
      const testKey = "__clawMachineTest__";
      window.localStorage.setItem(testKey, "1");
      window.localStorage.removeItem(testKey);
      this._available = true;
    } catch (e) {
      this._available = false;
    }
    return this._available;
  },

  getCollection() {
    if (!this.isAvailable()) return [];
    try {
      const raw = window.localStorage.getItem(CONFIG.storageKeys.collection);
      return raw ? JSON.parse(raw) : [];
    } catch (e) {
      return [];
    }
  },

  saveCollection(idsArray) {
    if (!this.isAvailable()) return;
    try {
      window.localStorage.setItem(
        CONFIG.storageKeys.collection,
        JSON.stringify(idsArray)
      );
    } catch (e) {
      /* storage full or blocked — fail silently, gameplay still works */
    }
  },

  clearCollection() {
    if (!this.isAvailable()) return;
    try {
      window.localStorage.removeItem(CONFIG.storageKeys.collection);
    } catch (e) {}
  },

  getMuted() {
    if (!this.isAvailable()) return false;
    try {
      return window.localStorage.getItem(CONFIG.storageKeys.muted) === "1";
    } catch (e) {
      return false;
    }
  },

  saveMuted(isMuted) {
    if (!this.isAvailable()) return;
    try {
      window.localStorage.setItem(CONFIG.storageKeys.muted, isMuted ? "1" : "0");
    } catch (e) {}
  },
};
