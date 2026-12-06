/* LINGUA shared content registry.
   Provides one stable, read-only content API across Lexis, Context and Pathway.
   Source arrays remain backward-compatible during the staged migration. */
(function (root) {
  "use strict";
  if (root.LINGUA_CONTENT_DB && root.LINGUA_CONTENT_DB.schemaVersion === 1) return;

  const normalize = value => String(value || "")
    .normalize("NFKC")
    .toLocaleLowerCase("en")
    .trim()
    .replace(/[.!?…]+$/g, "")
    .replace(/\s+/g, " ");
  const encodeId = value => encodeURIComponent(normalize(value)).replace(/%/g, "~");
  const rawCollections = {
    words: root.DECKS && root.DECKS.words,
    spokenSupplement: root.SPOKEN_SUPPLEMENT,
    verbs: root.DECKS && root.DECKS.verbs,
    sentences: root.DECKS && root.DECKS.sentences,
    expressions: root.DAILY_PATTERNS,
    structures: root.BASIC_STRUCTURES,
    pronouns: root.PRONOUN_CARDS,
    contextVocabulary: root.CONTEXT_VOCABULARY,
    stories: root.A2_STORIES
  };
  const collections = Object.create(null);
  const recordsById = Object.create(null);
  const vocabularyIndex = Object.create(null);
  const recordsByTerm = Object.create(null);

  function makeRecord(type, raw, index) {
    if (!raw || typeof raw !== "object") return null;
    const isStory = type === "stories";
    const front = String(isStory ? raw.title || "" : raw.front || "").trim();
    if (!front) return null;
    const record = {
      ...raw,
      id: "lingua:" + type + ":" + encodeId(front),
      registryType: type,
      registrySource: type,
      front,
      meaning: String(raw.meaning || ""),
      example: String(raw.example || ""),
      translation: String(raw.translation || raw.tr || ""),
      level: String(raw.level || ""),
      category: String(raw.category || raw.topic || ""),
      record: Object.freeze({ ...raw }),
      sourceIndex: index
    };
    if (isStory) {
      record.title = front;
      record.text = String(raw.text || "");
      record.translation = String(raw.tr || "");
      record.unit = String(raw.unit || "");
      record.focus = String(raw.focus || "");
      record.words = Array.isArray(raw.words) ? raw.words.slice() : [];
      record.questions = Array.isArray(raw.questions) ? raw.questions.slice() : [];
    }
    return Object.freeze(record);
  }

  Object.keys(rawCollections).forEach(type => {
    const source = Array.isArray(rawCollections[type]) ? rawCollections[type] : [];
    const list = [];
    source.forEach((raw, index) => {
      const record = makeRecord(type, raw, index);
      if (!record) return;
      let id = record.id;
      if (recordsById[id]) {
        let suffix = 2;
        while (recordsById[id + ":" + suffix]) suffix++;
        id = id + ":" + suffix;
      }
      const stableRecord = id === record.id ? record : Object.freeze({ ...record, id });
      list.push(stableRecord);
      recordsById[id] = stableRecord;
      const key = normalize(record.front);
      if (!recordsByTerm[key]) recordsByTerm[key] = [];
      recordsByTerm[key].push(stableRecord);
      if (type !== "sentences" && type !== "stories" && !vocabularyIndex[key]) vocabularyIndex[key] = stableRecord;
    });
    collections[type] = Object.freeze(list);
  });

  const api = {
    schemaVersion: 1,
    normalizeTerm: normalize,
    getCollection(name) { return collections[name] || Object.freeze([]); },
    getById(id) { return recordsById[String(id || "")] || null; },
    find(term) { return (recordsByTerm[normalize(term)] || []).slice(); },
    getVocabulary(term) { return vocabularyIndex[normalize(term)] || null; },
    getStory(idOrTitle) {
      const direct = recordsById[String(idOrTitle || "")];
      if (direct && direct.registryType === "stories") return direct;
      const matches = recordsByTerm[normalize(idOrTitle)] || [];
      return matches.find(item => item.registryType === "stories") || null;
    },
    resolveStoryWord(item) {
      const term = typeof item === "string" ? item : Array.isArray(item) ? item[0] : "";
      const localMeaning = Array.isArray(item) ? item[1] : "";
      if (localMeaning) return { term, meaning: localMeaning, source: "story" };
      const shared = this.getVocabulary(term);
      return shared
        ? { term, meaning: shared.meaning || "Anlam henüz eklenmedi", source: shared.registryType, id: shared.id }
        : { term, meaning: "Anlam henüz eklenmedi", source: "missing", id: null };
    },
    getStats() {
      return Object.keys(collections).reduce((result, name) => {
        result[name] = collections[name].length;
        return result;
      }, {});
    }
  };
  root.LINGUA_CONTENT_DB = Object.freeze(api);
})(window);
