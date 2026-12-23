/* Shared learning database for Lexis, Context and Pathway.
   Content vocabulary lives in language-data.js.
   This store unifies learner progress across all three modules on this browser/device.
   Legacy keys are retained as recovery backups after migration. */
(function (window) {
  "use strict";
  const STORAGE_KEY = "lexis-context-learning-db-v1";
  const MODULES = new Set(["lexis", "context", "pathway"]);
  const LEGACY_KEYS = {
    lexis: [
      "ik-progress-six-section",
      "ik-progress-five-section",
      "ik-progress-three-section",
      "ik-progress"
    ],
    context: ["coach-state"],
    pathway: ["pathway_progress_v1"]
  };

  function isRecord(value) {
    return value !== null && typeof value === "object" && !Array.isArray(value);
  }

  function stripA1PathwayProgress(value) {
    if (!isRecord(value)) return { value, changed: false };
    const cleaned = {};
    let changed = false;
    for (const [key, entry] of Object.entries(value)) {
      if (/^a1(?:-|$)/i.test(key) && key.toLowerCase() !== "a1-01") changed = true;
      else cleaned[key] = entry;
    }
    return { value: cleaned, changed };
  }

  function cleanLegacyPathwayBackup() {
    try {
      const raw = localStorage.getItem("pathway_progress_v1");
      if (raw == null) return;
      const legacy = JSON.parse(raw);
      const result = stripA1PathwayProgress(legacy);
      if (result.changed) localStorage.setItem("pathway_progress_v1", JSON.stringify(result.value));
    } catch (error) {}
  }

  function readDatabase() {
    try {
      const value = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
      if (isRecord(value) && value.version === 1 && isRecord(value.modules)) {
        cleanLegacyPathwayBackup();
        if (isRecord(value.modules.pathway)) {
          const cleaned = stripA1PathwayProgress(value.modules.pathway);
          if (cleaned.changed) {
            value.modules.pathway = cleaned.value;
            value.updatedAt = new Date().toISOString();
            try { localStorage.setItem(STORAGE_KEY, JSON.stringify(value)); } catch (error) {}
          }
        }
        return value;
      }
    } catch (error) {}
    cleanLegacyPathwayBackup();
    return { version: 1, modules: {}, updatedAt: null };
  }

  function clone(value) {
    return value == null ? value : JSON.parse(JSON.stringify(value));
  }

  function getModule(name) {
    if (!MODULES.has(name)) return null;
    const db = readDatabase();
    if (isRecord(db.modules[name])) return clone(db.modules[name]);

    for (const key of LEGACY_KEYS[name]) {
      try {
        const raw = localStorage.getItem(key);
        if (raw == null) continue;
        const legacyValue = JSON.parse(raw);
        if (!isRecord(legacyValue)) continue;

        const migratedValue = name === "pathway"
          ? stripA1PathwayProgress(legacyValue).value
          : legacyValue;
        db.modules[name] = migratedValue;
        db.updatedAt = new Date().toISOString();
        if (name === "pathway") {
          try { localStorage.setItem(key, JSON.stringify(migratedValue)); } catch (error) {}
        }
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
        } catch (error) {
          // Keep the legacy value readable in this session if storage is full or unavailable.
        }
        return clone(legacyValue);
      } catch (error) {}
    }
    return null;
  }

  function setModule(name, value) {
    if (!MODULES.has(name) || !isRecord(value)) return false;
    try {
      const db = readDatabase();
      const nextValue = name === "pathway"
        ? stripA1PathwayProgress(value).value
        : value;
      db.modules[name] = clone(nextValue);
      if (name === "pathway") {
        try { localStorage.setItem("pathway_progress_v1", JSON.stringify(nextValue)); } catch (error) {}
      }
      db.updatedAt = new Date().toISOString();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
      return true;
    } catch (error) {
      console.warn("Learning database could not be saved:", error);
      return false;
    }
  }

  function getSnapshot() {
    return clone(readDatabase());
  }

  window.LEARNING_PLATFORM_DB = Object.freeze({
    version: 1,
    storageKey: STORAGE_KEY,
    getModule,
    setModule,
    getSnapshot
  });
})(window);
