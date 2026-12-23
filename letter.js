(() => {
  "use strict";

  const stage = document.getElementById("stage");
  const backdrop = document.getElementById("poet-backdrop");
  const fxCanvas = document.getElementById("poet-fx");
  const envelopeLayer = document.getElementById("envelope-layer");
  const envelopeButton = document.getElementById("envelope-btn");
  const paperLayer = document.getElementById("paper-layer");
  const poemText = document.getElementById("poem-text");
  const poemAudio = document.getElementById("poem-audio");
  const replayTools = document.getElementById("replay-tools");
  if (!stage || !envelopeButton || !paperLayer || !poemText || !poemAudio) return;

  // The poem and its recitation come from the supplied reference video.
  // Onsets follow its spoken line ranges; individual word onsets are lightly distributed within each line.
  const POEM_LINES = [
    [
      { text: "انتي", at: 0.32 }, { text: "اجمل", at: 0.74, accent: true }, { text: "من", at: 1.12 },
      { text: "تفاصيل", at: 1.56 }, { text: "العمر", at: 2.04, accent: true },
    ],
    [
      { text: "وانتي", at: 2.94 }, { text: "اجمل", at: 3.28, accent: true }, { text: "من", at: 3.67 },
      { text: "بهالدنيا", at: 4.04 }, { text: "عبر", at: 4.58, accent: true },
    ],
    [
      { text: "مال", at: 5.74 }, { text: "عيني", at: 6.00 }, { text: "في", at: 6.35 },
      { text: "هوى", at: 6.69, accent: true }, { text: "غيرك", at: 7.03 }, { text: "نظر", at: 7.50, accent: true },
    ],
    [
      { text: "وما", at: 8.12 }, { text: "لعيني", at: 8.37 }, { text: "في", at: 8.67 },
      { text: "هوى", at: 8.94, accent: true }, { text: "غيرك", at: 9.20 }, { text: "شعر", at: 9.53, accent: true },
    ],
    [
      { text: "اليا", at: 9.74 }, { text: "حضرتي", at: 10.09, accent: true }, { text: "غاب", at: 10.53 },
      { text: "عنا", at: 10.91 }, { text: "القمر", at: 11.45, accent: true },
    ],
    [
      { text: "حتى", at: 13.06 }, { text: "القمر", at: 13.40, accent: true }, { text: "في", at: 13.83 },
      { text: "حسنك", at: 14.14, accent: true }, { text: "اصلاً", at: 14.62 }, { text: "منبهر", at: 15.12, accent: true },
    ],
    [
      { text: "انتي", at: 15.76 }, { text: "قصيدة", at: 16.10, accent: true }, { text: "عشتها", at: 16.44 },
      { text: "صوت", at: 16.88, accent: true }, { text: "وصور", at: 17.42, accent: true },
    ],
    [
      { text: "يا", at: 18.22 }, { text: "اجمل", at: 18.48, accent: true }, { text: "قصيدة", at: 18.82 },
      { text: "عاشت", at: 19.15, accent: true }, { text: "بوسط", at: 19.48 }, { text: "الخبر", at: 19.96, accent: true },
    ],
  ];
  const CODE_RETIRE_AT = 13.8;
  const ENVELOPE_AT = 14.5;
  const POEM_END_AT = 20.8;

  const wordNodes = [];
  POEM_LINES.forEach((line, lineIndex) => {
    const row = document.createElement("span");
    row.className = "pline" + (lineIndex === 4 ? " couplet-break" : "");
    line.forEach((word, wordIndex) => {
      const span = document.createElement("span");
      span.className = "w" + (word.accent ? " accent" : "");
      span.textContent = word.text;
      row.appendChild(span);
      wordNodes.push({ el: span, at: word.at });
      if (wordIndex < line.length - 1) row.appendChild(document.createTextNode(" "));
    });
    poemText.appendChild(row);
  });

  const fx = fxCanvas ? fxCanvas.getContext("2d") : null;
  let fxWidth = 0, fxHeight = 0, fxFrame = 0, fxLast = 0, fxActive = false;
  const rain = [];
  const embers = [];
  let emberSprite = null;

  function fitFX() {
    if (!fx || !fxCanvas) return;
    const rect = stage.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    fxWidth = rect.width; fxHeight = rect.height;
    fxCanvas.width = Math.round(fxWidth * dpr);
    fxCanvas.height = Math.round(fxHeight * dpr);
    fx.setTransform(dpr, 0, 0, dpr, 0, 0);
    rain.length = 0; embers.length = 0;
    for (let i = 0; i < 54; i++) rain.push({ x: Math.random() * fxWidth, y: Math.random() * fxHeight, len: 12 + Math.random() * 22, speed: 300 + Math.random() * 210, alpha: 0.05 + Math.random() * 0.12 });
    for (let i = 0; i < 25; i++) embers.push({ x: Math.random() * fxWidth, y: Math.random() * fxHeight, size: 1 + Math.random() * 2, vy: 12 + Math.random() * 25, phase: Math.random() * 6.28 });
  }
  function sprite() {
    if (emberSprite) return emberSprite;
    emberSprite = document.createElement("canvas"); emberSprite.width = 32; emberSprite.height = 32;
    const c = emberSprite.getContext("2d");
    const g = c.createRadialGradient(16, 16, 0, 16, 16, 16);
    g.addColorStop(0, "rgba(255,240,174,.9)"); g.addColorStop(.38, "rgba(248,190,74,.42)"); g.addColorStop(1, "rgba(248,170,48,0)");
    c.fillStyle = g; c.fillRect(0, 0, 32, 32);
    return emberSprite;
  }
  function startFX() {
    if (!fx) return;
    fitFX(); fxActive = true; fxLast = performance.now(); cancelAnimationFrame(fxFrame);
    function step(now) {
      if (!fxActive) return;
      const dt = Math.min((now - fxLast) / 1000, .06); fxLast = now; fx.clearRect(0, 0, fxWidth, fxHeight);
      fx.lineWidth = 1;
      rain.forEach((d) => {
        d.x += d.speed * .11 * dt; d.y += d.speed * dt;
        if (d.y > fxHeight + d.len) { d.y = -d.len; d.x = Math.random() * fxWidth; }
        fx.strokeStyle = `rgba(214,226,230,${d.alpha})`; fx.beginPath(); fx.moveTo(d.x, d.y); fx.lineTo(d.x + d.len * .12, d.y + d.len); fx.stroke();
      });
      const glint = sprite();
      embers.forEach((p) => {
        p.y -= p.vy * dt; p.x += Math.sin(now / 1100 + p.phase) * 8 * dt;
        if (p.y < -10) { p.y = fxHeight + 10; p.x = Math.random() * fxWidth; }
        fx.globalAlpha = .35 + .55 * (.5 + .5 * Math.sin(now / 760 + p.phase));
        const size = p.size * 7; fx.drawImage(glint, p.x - size / 2, p.y - size / 2, size, size);
      });
      fx.globalAlpha = 1; fxFrame = requestAnimationFrame(step);
    }
    fxFrame = requestAnimationFrame(step);
  }
  function stopFX() { fxActive = false; cancelAnimationFrame(fxFrame); if (fx) fx.clearRect(0, 0, fxWidth, fxHeight); }
  window.addEventListener("resize", () => { if (fxActive) fitFX(); });

  let codeRetired = false;
  let envelopeShown = false;
  let envelopeOpened = false;
  let recitationStarted = false;
  let recitationFinished = false;
  let closing = false;
  let wordIndex = 0;
  let liveAudio = false;
  let fallbackStart = 0;
  let watchFrame = 0;
  let verseFrame = 0;
  const timers = new Set();

  function later(fn, ms) {
    const id = setTimeout(() => { timers.delete(id); fn(); }, ms);
    timers.add(id); return id;
  }
  function clearTimers() { timers.forEach(clearTimeout); timers.clear(); cancelAnimationFrame(verseFrame); }
  function clearWords() { wordIndex = 0; wordNodes.forEach((w) => w.el.classList.remove("on")); }
  function lightWords(t) { while (wordIndex < wordNodes.length && wordNodes[wordIndex].at <= t) wordNodes[wordIndex++].el.classList.add("on"); }
  function showAllWords() { wordNodes.forEach((w) => w.el.classList.add("on")); wordIndex = wordNodes.length; }
  function retireCode() { if (codeRetired) return; codeRetired = true; stage.classList.add("code-retired"); }

  function showEnvelope() {
    if (envelopeShown) return;
    retireCode(); envelopeShown = true;
    stage.classList.remove("env-open", "paper-up", "env-closing", "env-done");
    stage.classList.add("env-show"); envelopeLayer.setAttribute("aria-hidden", "false"); replayTools.setAttribute("aria-hidden", "true");
  }

  function openEnvelope() {
    if (envelopeOpened || !envelopeShown) return;
    envelopeOpened = true; recitationStarted = false; recitationFinished = false; closing = false; clearWords();
    if (window.__storyAudio) {
      window.__storyAudio.armPoemAudio();
      window.__storyAudio.beginPoemMode();
    }
    stage.classList.add("env-open"); envelopeLayer.setAttribute("aria-hidden", "true");
    later(() => {
      startFX(); stage.classList.add("paper-up");
      backdrop.setAttribute("aria-hidden", "false"); paperLayer.setAttribute("aria-hidden", "false");
      if (window.__storyControl) window.__storyControl.setBackgroundPaused(true);
    }, 520);
    later(startRecitation, 1050);
  }

  function startRecitation() {
    if (recitationStarted) return;
    recitationStarted = true; liveAudio = false; fallbackStart = performance.now();
    if (window.__storyAudio) window.__storyAudio.markPoemReciting();
    try { poemAudio.pause(); poemAudio.currentTime = 0; poemAudio.volume = 1; poemAudio.muted = false; } catch (_error) {}
    const playAttempt = poemAudio.play();
    if (playAttempt && typeof playAttempt.then === "function") {
      playAttempt.then(() => { liveAudio = true; if (window.__storyAudio) window.__storyAudio.syncUI(); })
        .catch(() => { liveAudio = false; });
    }
    tickVerse();
  }

  function tickVerse() {
    cancelAnimationFrame(verseFrame);
    if (recitationFinished) return;
    const t = liveAudio && !poemAudio.paused && Number.isFinite(poemAudio.duration)
      ? poemAudio.currentTime
      : (performance.now() - fallbackStart) / 1000;
    lightWords(t);
    if (t >= POEM_END_AT || (liveAudio && poemAudio.ended)) { finishRecitation(); return; }
    verseFrame = requestAnimationFrame(tickVerse);
  }

  function finishRecitation() {
    if (recitationFinished) return;
    recitationFinished = true; cancelAnimationFrame(verseFrame); showAllWords();
    later(() => {
      try { poemAudio.pause(); poemAudio.currentTime = 0; poemAudio.volume = 1; } catch (_error) {}
      closeLetter();
    }, 1450);
  }

  function closeLetter() {
    if (closing) return;
    closing = true;
    if (window.__storyControl) window.__storyControl.setBackgroundPaused(false);
    stage.classList.remove("paper-up"); paperLayer.setAttribute("aria-hidden", "true"); backdrop.setAttribute("aria-hidden", "true");
    later(() => stage.classList.add("env-closing"), 360);
    later(() => stage.classList.remove("env-open"), 560);
    later(() => {
      stopFX(); stage.classList.remove("env-show", "env-closing"); stage.classList.add("env-done");
      replayTools.setAttribute("aria-hidden", "false"); envelopeShown = false; envelopeOpened = false;
      if (window.__storyAudio) window.__storyAudio.endPoemMode();
      if (window.__storyMemories && window.__storyMemories.open) later(() => window.__storyMemories.open(0), 850);
    }, 1420);
  }

  function reopenLetter() {
    clearTimers();
    if (window.__storyMemories) window.__storyMemories.close();
    if (window.__storyAudio) window.__storyAudio.endMemoryMode();
    stopFX(); envelopeShown = false; envelopeOpened = false; recitationStarted = false; recitationFinished = false; closing = false;
    if (window.__storyAudio) window.__storyAudio.armPoemAudio();
    clearWords(); showEnvelope(); later(openEnvelope, 140);
  }

  function restartAll(fromStoryControl = false) {
    clearTimers(); stopFX();
    if (window.__storyMemories) window.__storyMemories.close();
    if (window.__storyAudio) { window.__storyAudio.endMemoryMode(); window.__storyAudio.endPoemMode(); }
    if (window.__storyControl) window.__storyControl.setBackgroundPaused(false);
    codeRetired = false; envelopeShown = false; envelopeOpened = false; recitationStarted = false; recitationFinished = false; closing = false; liveAudio = false;
    clearWords(); stage.classList.remove("code-retired", "env-show", "env-open", "paper-up", "env-closing", "env-done", "memories-open");
    envelopeLayer.setAttribute("aria-hidden", "true"); paperLayer.setAttribute("aria-hidden", "true"); backdrop.setAttribute("aria-hidden", "true"); replayTools.setAttribute("aria-hidden", "true");
    try { poemAudio.pause(); poemAudio.currentTime = 0; poemAudio.volume = 1; } catch (_error) {}
    if (!fromStoryControl && window.__storyControl) window.__storyControl.restart({ skipLetter: true });
    startWatcher();
  }

  function startWatcher() {
    cancelAnimationFrame(watchFrame);
    const poll = () => {
      const sec = window.__storyControl && window.__storyControl.getSeconds ? window.__storyControl.getSeconds() : 0;
      if (!codeRetired && sec >= CODE_RETIRE_AT) retireCode();
      if (!envelopeShown && !envelopeOpened && !stage.classList.contains("env-done") && sec >= ENVELOPE_AT) { showEnvelope(); return; }
      watchFrame = requestAnimationFrame(poll);
    };
    watchFrame = requestAnimationFrame(poll);
  }

  envelopeButton.addEventListener("click", (event) => { event.stopPropagation(); openEnvelope(); });
  document.getElementById("reopen-letter")?.addEventListener("click", (event) => { event.stopPropagation(); reopenLetter(); });
  document.getElementById("replay-all")?.addEventListener("click", (event) => { event.stopPropagation(); restartAll(); });
  poemAudio.addEventListener("ended", () => { if (recitationStarted && !recitationFinished) finishRecitation(); });
  poemAudio.addEventListener("play", () => { if (window.__storyAudio) window.__storyAudio.syncUI(); });
  window.__letterReopen = reopenLetter;
  window.__letterRestart = () => restartAll(true);

  const params = new URLSearchParams(window.location.search);
  if (params.get("env") === "1") {
    setTimeout(showEnvelope, 180);
  } else if (params.get("memories") !== "1") {
    startWatcher();
  }
})();
