(function () {
  "use strict";

  function byId(id) { return document.getElementById(id); }
  function safeObject(value) { return value && typeof value === "object" && !Array.isArray(value) ? value : {}; }
  function make(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }
  function localDateKey(date) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, "0");
    const d = String(date.getDate()).padStart(2, "0");
    return y + "-" + m + "-" + d;
  }
  function getSnapshot() {
    try {
      if (window.LEARNING_PLATFORM_DB && typeof window.LEARNING_PLATFORM_DB.getSnapshot === "function") {
        return safeObject(window.LEARNING_PLATFORM_DB.getSnapshot()).modules || {};
      }
    } catch (error) {}
    return {};
  }
  function buildPlan(modules) {
    const lexis = safeObject(modules.lexis);
    const recallItems = safeObject(safeObject(lexis.recall).items);
    const now = Date.now();
    const recallRows = Object.values(recallItems).map(safeObject);
    const dueCount = recallRows.filter(item => Number.isFinite(item.due) && item.due <= now).length;
    const scheduledCount = recallRows.filter(item => Number.isFinite(item.due)).length;
    const lexisKeys = ["words", "pronouns", "structures", "tenses", "phrases", "sentences"];
    const lexisLearned = lexisKeys.reduce((sum, key) => sum + (Array.isArray(lexis[key]) ? new Set(lexis[key]).size : 0), 0);
    const lexisDecks = window.LINGUA_DATA && typeof window.LINGUA_DATA.getDecks === "function" ? window.LINGUA_DATA.getDecks() : null;
    const lexisTotal = lexisDecks ? lexisKeys.reduce((sum, key) => sum + (Array.isArray(lexisDecks[key]) ? lexisDecks[key].length : 0), 0) : 0;

    const context = safeObject(modules.context);
    const stories = window.LINGUA_DATA && typeof window.LINGUA_DATA.getCollection === "function" ? window.LINGUA_DATA.getCollection("stories") : [];
    const storyList = Array.isArray(stories) ? stories : [];
    const storyResults = safeObject(context.storyResults);
    const completedResults = Object.values(storyResults).map(safeObject).filter(result => result.complete === true);
    const completedStoryCount = completedResults.length;
    const completedReads = Array.isArray(context.readDone) ? new Set(context.readDone).size : 0;
    const contextQuestions = completedResults.reduce((sum, result) => sum + Math.max(0, Number(result.total) || 0), 0);
    const contextCorrect = completedResults.reduce((sum, result) => sum + Math.max(0, Number(result.correct) || 0), 0);
    const contextAccuracy = contextQuestions ? Math.round(contextCorrect / contextQuestions * 100) : null;
    const contextAverage = completedStoryCount ? Math.round(completedResults.reduce((sum, result) => sum + (Number(result.score) || 0), 0) / completedStoryCount) : null;
    const nextStoryIndex = storyList.findIndex((story, index) => safeObject(storyResults[String(index)]).complete !== true);
    const nextStory = nextStoryIndex >= 0 ? storyList[nextStoryIndex] : null;

    const pathway = safeObject(modules.pathway);
    const pathwayEntries = Object.entries(pathway).filter(([, value]) => value && typeof value === "object" && !Array.isArray(value));
    const scoredLessons = pathwayEntries.filter(([, value]) => Number.isFinite(Number(value.score)));
    const completedLessons = pathwayEntries.filter(([, value]) => value.completed === true && Number(value.score) >= 70).length;
    const pathwayAverage = scoredLessons.length ? Math.round(scoredLessons.reduce((sum, [, value]) => sum + Number(value.score), 0) / scoredLessons.length) : null;
    const startedLesson = pathwayEntries.find(([, value]) => value.started === true && value.completed !== true);
    const firstUnfinishedLesson = pathwayEntries.find(([, value]) => value.completed !== true);
    const pathwayTarget = startedLesson || firstUnfinishedLesson;

    const rawDays = Array.isArray(context.days) ? context.days : [];
    const cutoff = new Date(); cutoff.setDate(cutoff.getDate() - 6);
    const cutoffKey = localDateKey(cutoff);
    const activeDays = new Set(rawDays.map(String).filter(day => day >= cutoffKey && day <= localDateKey(new Date()))).size;

    const tasks = [];
    tasks.push(dueCount > 0
      ? { title: "Lexis · zamanı gelen tekrarlar", detail: dueCount + " planlanmış kart tekrarı hazır. Önce hafızanı yokla, sonra cevabı kontrol et.", href: "../lexis/", action: "Tekrar çalışmasını aç", minutes: 5, priority: 1 }
      : { title: "Lexis · aktif hatırlama", detail: "Kelime ve ifadeleri yalnızca okumak yerine Türkçe ipucundan İngilizcesini hatırlamaya çalış.", href: "../lexis/", action: "Lexis'i aç", minutes: 5, priority: 2 });
    if (nextStory) tasks.push({ title: "Context · okuma ve anlama", detail: completedStoryCount > 0 ? completedStoryCount + " okuma testi tamamlandı. Sıradaki metni oku ve testini bitir." : "Öykü listesinden ilk metni seç; ardından anlama sorularını cevapla.", href: "#reading", action: "Okumaya devam et", minutes: 5, priority: 2 });
    else if (storyList.length) tasks.push({ title: "Context · tekrar zamanı", detail: "Tüm okuma testleri tamamlanmış görünüyor. Önceden zorlandığın metinleri yeniden oku.", href: "#reading", action: "Okumaları gözden geçir", minutes: 5, priority: 3 });
    if (pathwayTarget) tasks.push({ title: "Pathway · ders çalışması", detail: (startedLesson ? "Devam eden dersini tamamla." : "Pathway'de sıradaki derse başla.") + " Ders testi ve açıklamalarını tamamlayarak ilerlemeni kaydet.", href: "../pathway/", action: startedLesson ? "Derse dön" : "Dersleri görüntüle", minutes: 5, priority: startedLesson ? 1 : 3 });
    else tasks.push({ title: "Pathway · öğrenmeyi pekiştir", detail: completedLessons > 0 ? completedLessons + " ders başarıyla tamamlanmış. Önceki derslerden birini kısa tekrar et." : "Ders programını açıp seviyene uygun ilk dersten başlayabilirsin.", href: "../pathway/", action: "Pathway'i aç", minutes: 5, priority: 3 });
    tasks.sort((a, b) => a.priority - b.priority);
    return { dueCount, scheduledCount, lexisLearned, lexisTotal, completedStoryCount, completedReads, totalStories: storyList.length, contextAccuracy, contextAverage, contextQuestions, contextCorrect, completedLessons, pathwayAverage, scoredLessonCount: scoredLessons.length, activeDays, tasks: tasks.slice(0, 3) };
  }

  function render() {
    const root = byId("learningCoach");
    if (!root) return;
    const modules = getSnapshot();
    const plan = buildPlan(modules);
    root.replaceChildren();

    const header = make("div", "coach-heading");
    header.append(make("div", "coach-eyebrow", "LINGUA · KİŞİSEL ÇALIŞMA PLANI"));
    header.append(make("h2", "", "Akıllı Öğrenme Koçu"));
    header.append(make("p", "coach-intro", "Ortak öğrenme kayıtlarına bakarak bugün hangi çalışmaya öncelik verebileceğini önerir."));
    root.append(header);

    const metrics = make("div", "coach-metrics");
    [
      ["Lexis · öğrenilen", plan.lexisTotal ? plan.lexisLearned + " / " + plan.lexisTotal : plan.lexisLearned + " kayıt"],
      ["Lexis · zamanı gelen", plan.dueCount + " tekrar"],
      ["Context · okuma", plan.completedStoryCount + " / " + plan.totalStories + " test"],
      ["Context · doğruluk", plan.contextAccuracy === null ? "Henüz ölçülmedi" : "%" + plan.contextAccuracy],
      ["Pathway · tamamlanan", plan.completedLessons + " ders"],
      ["Pathway · ortalama", plan.pathwayAverage === null ? "Henüz ölçülmedi" : plan.pathwayAverage + "/100"],
      ["Son 7 gün", plan.activeDays + " aktif gün"]
    ].forEach(([label, value]) => {
      const item = make("div", "coach-metric");
      item.append(make("span", "coach-metric-label", label), make("strong", "coach-metric-value", value));
      metrics.append(item);
    });
    root.append(metrics);

    const planHeading = make("h3", "coach-plan-title", "Bugünkü 15 dakikalık plan");
    root.append(planHeading);
    const list = make("div", "coach-task-list");
    plan.tasks.forEach((task, index) => {
      const item = make("article", "coach-task");
      const number = make("span", "coach-task-number", String(index + 1));
      const body = make("div", "coach-task-body");
      body.append(make("h4", "", task.title));
      body.append(make("p", "", task.detail));
      const link = make("a", "coach-task-link", task.action + " · " + task.minutes + " dk");
      link.href = task.href;
      body.append(link);
      item.append(number, body);
      list.append(item);
    });
    root.append(list);

    const analysis = make("p", "coach-note",
      "Gelişim özeti yalnızca kaydedilmiş çalışmaları gösterir: Lexis'te öğrenildi olarak işaretlenen kartlar ve tekrar takvimi; Context'te tamamlanan okuma testlerinin doğruluğu; Pathway'de puanlanmış ders testleri. Konuşma, telaffuz ve serbest yazma becerileri bu puanlara dahil değildir.");
    root.append(analysis);

    const note = make("p", "coach-note",
      "Öneriler bu cihazdaki Lexis, Context ve Pathway ilerleme kayıtlarından üretilir. Bu bir çalışma rehberidir; standartlaştırılmış CEFR seviye ölçümü veya öğretmen değerlendirmesi değildir. Kayıtlar cihaz/tarayıcı yerelindedir.");
    root.append(note);
  }

  function start() {
    render();
    window.addEventListener("pageshow", render);
    window.addEventListener("focus", render);
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start, { once: true });
  } else {
    start();
  }
})();
