(() => {
  "use strict";

  const stage = document.getElementById("stage");
  const layer = document.getElementById("memories-layer");
  const viewport = document.getElementById("memories-viewport");
  const track = document.getElementById("memories-track");
  const caption = document.getElementById("mem-caption");
  const counter = document.getElementById("mem-counter");
  const progressHost = document.getElementById("mem-progress-segments");
  const dotsHost = document.getElementById("mem-dots");
  const prev = document.getElementById("mem-prev");
  const next = document.getElementById("mem-next");
  const voiceButton = document.getElementById("mem-voice-btn");
  const voiceLabel = document.getElementById("mem-voice-label");
  const audio = document.getElementById("memory-audio");
  if (!stage || !layer || !track || !caption || !audio) return;

  const MEMORIES = [
    { type: "image", src: "./assets/memories/photo_01.jpg", position: "50% 28%", start: 0, end: 5.96, caption: "عرفتك صدفة، وفترة كبيرة عدّت." },
    { type: "image", src: "./assets/memories/photo_02.jpg", position: "50% 34%", start: 5.96, end: 11.24, caption: "مش متخيّلة قد إيه الفترة دي عدّت." },
    { type: "image", src: "./assets/memories/photo_03.jpg", position: "50% 34%", start: 11.24, end: 14.58, caption: "أنا فعلًا عايز أشوفك." },
    { type: "image", src: "./assets/memories/photo_04.jpg", position: "50% 28%", start: 14.58, end: 22.78, caption: "حبيت أهديكي حاجة بسيطة، من حاجة بحبها." },
    { type: "image", src: "./assets/memories/photo_05.jpg", position: "50% 34%", start: 22.78, end: 26.90, caption: "أتمنى لك دايمًا الخير والصحة والسعادة." },
    { type: "image", src: "./assets/memories/photo_06.jpg", position: "50% 30%", start: 26.90, end: 32.64, caption: "وسنة سعيدة عليكي، وأتمنى أفرحك." },
    {
      type: "finale", start: 32.64, end: 34.15, caption: "كنتِ إنسانة طيبة جدًا.",
      words: [
        { text: "كنتِ", at: 32.68, line: 0, accent: false },
        { text: "إنسانة", at: 32.96, line: 0, accent: true },
        { text: "طيبة", at: 33.28, line: 1, accent: true },
        { text: "جدًا", at: 33.62, line: 1, accent: true },
      ],
    },
  ];

  const ARABIC_DIGITS = ["٠", "١", "٢", "٣", "٤", "٥", "٦", "٧", "٨", "٩"];
  const localDigits = (value) => String(value).replace(/\d/g, (digit) => ARABIC_DIGITS[Number(digit)]);
  let isOpen = false;
  let activeIndex = 0;
  let audioLive = false;
  let pendingSeek = null;
  let fallbackOffset = 0;
  let fallbackStart = 0;
  let fallbackRunning = false;
  let frameRequest = 0;
  const slides = [];
  const dotButtons = [];
  const videoElements = [];
  const progressFills = [];
  const finaleWords = [];

  function buildSlider() {
    MEMORIES.forEach((item, index) => {
      const segment = document.createElement("div");
      segment.className = "mem-seg";
      const fill = document.createElement("div");
      fill.className = "mem-seg-fill";
      segment.appendChild(fill);
      progressHost.appendChild(segment);
      progressFills.push(fill);

      const slide = document.createElement("figure");
      slide.className = "mem-slide";
      slide.dataset.index = String(index);
      const frame = document.createElement("div");
      frame.className = "mem-frame";

      if (item.type === "finale") {
        const card = document.createElement("div");
        card.className = "mem-finale";
        card.setAttribute("dir", "rtl"); card.setAttribute("lang", "ar");
        const glow = document.createElement("span"); glow.className = "mem-finale-glow"; glow.setAttribute("aria-hidden", "true"); card.appendChild(glow);
        const heart = document.createElement("div"); heart.className = "mem-finale-heart"; heart.setAttribute("aria-hidden", "true");
        heart.innerHTML = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>';
        card.appendChild(heart);
        const top = document.createElement("span"); top.className = "mem-finale-ornament"; card.appendChild(top);
        const wordsHost = document.createElement("div"); wordsHost.className = "mem-finale-words";
        const lines = new Map();
        const pairs = [];
        item.words.forEach((word) => {
          let line = lines.get(word.line);
          if (!line) { line = document.createElement("div"); line.className = "mem-finale-line"; lines.set(word.line, line); wordsHost.appendChild(line); }
          const span = document.createElement("span"); span.className = "fw" + (word.accent ? " accent" : ""); span.textContent = word.text; line.appendChild(span); pairs.push({ el: span, at: word.at });
        });
        card.appendChild(wordsHost);
        const bottom = document.createElement("span"); bottom.className = "mem-finale-ornament"; card.appendChild(bottom);
        frame.appendChild(card); finaleWords[index] = pairs;
      } else {
        const image = document.createElement("img");
        image.className = "mem-media"; image.src = item.src; image.alt = item.caption;
        image.loading = index === 0 ? "eager" : "lazy"; image.decoding = "async";
        image.style.objectPosition = item.position || "50% 50%";
        frame.appendChild(image); videoElements[index] = null;
      }
      slide.appendChild(frame); track.appendChild(slide); slides.push(slide);

      const dot = document.createElement("button");
      dot.type = "button"; dot.className = "mem-dot"; dot.setAttribute("role", "tab");
      dot.setAttribute("aria-label", `الذكرى ${localDigits(index + 1)}`);
      dot.setAttribute("aria-selected", "false");
      dot.addEventListener("click", (event) => { event.stopPropagation(); jumpTo(index, true); });
      dotsHost.appendChild(dot); dotButtons.push(dot);
    });
  }

  function updateVoiceUI() {
    if (!voiceButton || !voiceLabel) return;
    const playing = !audio.paused && !audio.muted && !audio.ended;
    voiceButton.classList.toggle("is-playing", playing);
    voiceButton.setAttribute("aria-pressed", String(playing));
    voiceLabel.textContent = playing ? "الصوت شغال" : audio.ended ? "أعيدي الرسالة" : "اسمعي الرسالة";
    if (window.__storyAudio) window.__storyAudio.syncUI();
  }

  function setCaption(text) {
    caption.classList.remove("caption-in");
    void caption.offsetWidth;
    caption.textContent = text;
    caption.classList.add("caption-in");
  }

  function timeToIndex(time) {
    const found = MEMORIES.findIndex((item) => time < item.end);
    return found < 0 ? MEMORIES.length - 1 : found;
  }

  function activate(index) {
    activeIndex = Math.max(0, Math.min(MEMORIES.length - 1, index));
    track.style.transform = `translate3d(${-activeIndex * 100}%, 0, 0)`;
    slides.forEach((slide, i) => slide.classList.toggle("is-active", i === activeIndex));
    dotButtons.forEach((dot, i) => { dot.classList.toggle("is-active", i === activeIndex); dot.setAttribute("aria-selected", String(i === activeIndex)); });
    counter.textContent = `${localDigits(activeIndex + 1)} / ${localDigits(MEMORIES.length)}`;
    prev.disabled = activeIndex === 0; next.disabled = activeIndex === MEMORIES.length - 1;
    setCaption(MEMORIES[activeIndex].caption);
    syncFinale(audio.currentTime || MEMORIES[activeIndex].start, audio.paused || !audioLive);
  }

  function syncProgress(time) {
    MEMORIES.forEach((item, index) => {
      const fill = progressFills[index];
      const amount = time >= item.end ? 1 : time <= item.start ? 0 : (time - item.start) / Math.max(.1, item.end - item.start);
      fill.style.width = `${Math.max(0, Math.min(100, amount * 100)).toFixed(1)}%`;
    });
  }

  function syncFinale(time, showAll) {
    const words = finaleWords[activeIndex];
    if (!words) return;
    words.forEach((word) => word.el.classList.toggle("on", showAll || time >= word.at));
  }

  function startAudioAt(seconds) {
    const target = Math.max(0, Math.min(seconds, 34.1));
    fallbackRunning = false; pendingSeek = target;
    try {
      if (audio.readyState >= 1) audio.currentTime = target;
      audio.muted = false; audio.volume = 1;
    } catch (_error) {}
    const attempt = audio.play();
    if (attempt && typeof attempt.then === "function") {
      attempt.then(() => {
        audioLive = true; fallbackRunning = false;
        if (pendingSeek !== null && Math.abs(audio.currentTime - pendingSeek) > .35) {
          try { audio.currentTime = pendingSeek; } catch (_error) {}
        }
        updateVoiceUI();
      }).catch(() => {
        audioLive = false; pendingSeek = null; fallbackOffset = target; fallbackStart = performance.now(); fallbackRunning = true; updateVoiceUI();
      });
    } else {
      audioLive = true; updateVoiceUI();
    }
  }

  function sync() {
    cancelAnimationFrame(frameRequest);
    if (!isOpen) return;
    let time = MEMORIES[activeIndex].start;
    const playing = audioLive && !audio.paused && !audio.ended;
    if (playing) {
      time = audio.currentTime;
      if (pendingSeek !== null) {
        if (Math.abs(time - pendingSeek) < .45) pendingSeek = null;
        else {
          if (audio.readyState >= 1) { try { audio.currentTime = pendingSeek; } catch (_error) {} }
          time = pendingSeek;
        }
      }
    } else if (audio.ended) {
      time = MEMORIES[MEMORIES.length - 1].end;
    } else if (fallbackRunning) {
      time = fallbackOffset + (performance.now() - fallbackStart) / 1000;
      if (time >= MEMORIES[MEMORIES.length - 1].end) { fallbackRunning = false; time = MEMORIES[MEMORIES.length - 1].end; }
    } else {
      time = audio.currentTime || MEMORIES[activeIndex].start;
    }
    const nextIndex = timeToIndex(time);
    if (nextIndex !== activeIndex) activate(nextIndex);
    syncProgress(time);
    syncFinale(time, !playing && !fallbackRunning);
    frameRequest = requestAnimationFrame(sync);
  }

  function jumpTo(index, syncAudio = true) {
    const target = Math.max(0, Math.min(MEMORIES.length - 1, index));
    const item = MEMORIES[target];
    activate(target); syncProgress(item.start);
    if (syncAudio) {
      const shouldPlay = !audio.paused || audio.ended || fallbackRunning;
      if (audio.readyState >= 1) { try { audio.currentTime = item.start; } catch (_error) {} }
      if (shouldPlay) startAudioAt(item.start);
      else { fallbackOffset = item.start; fallbackStart = performance.now(); }
    }
  }

  function openMemories(startIndex = 0) {
    if (isOpen) { jumpTo(startIndex, true); return; }
    isOpen = true;
    if (window.__storyAudio) window.__storyAudio.beginMemoryMode();
    if (window.__storyControl) window.__storyControl.setBackgroundPaused(true);
    stage.classList.add("memories-open"); layer.setAttribute("aria-hidden", "false");
    activate(startIndex); syncProgress(MEMORIES[startIndex].start); startAudioAt(MEMORIES[startIndex].start); sync();
  }

  function closeMemories() {
    if (!isOpen) return;
    isOpen = false; fallbackRunning = false; audioLive = false; pendingSeek = null; cancelAnimationFrame(frameRequest);
    try { audio.pause(); audio.currentTime = 0; } catch (_error) {}
    videoElements.forEach((video) => { if (video) { try { video.pause(); } catch (_error) {} } });
    stage.classList.remove("memories-open"); layer.setAttribute("aria-hidden", "true"); updateVoiceUI();
    if (window.__storyAudio) window.__storyAudio.endMemoryMode();
    if (window.__storyControl) window.__storyControl.setBackgroundPaused(false);
  }

  function toggleVoice() {
    if (!audio.paused && !audio.ended) { audio.pause(); fallbackRunning = false; updateVoiceUI(); return; }
    if (audio.ended || audio.currentTime >= 33.95) jumpTo(0, false);
    startAudioAt(audio.ended ? 0 : audio.currentTime || MEMORIES[activeIndex].start);
    sync();
  }
  function replay() { jumpTo(0, false); startAudioAt(0); sync(); }

  let touchX = 0, touchY = 0;
  if (viewport) {
    viewport.addEventListener("touchstart", (event) => { if (!isOpen || !event.touches.length) return; touchX = event.touches[0].clientX; touchY = event.touches[0].clientY; }, { passive: true });
    viewport.addEventListener("touchend", (event) => {
      if (!isOpen || !event.changedTouches.length) return;
      const dx = event.changedTouches[0].clientX - touchX, dy = event.changedTouches[0].clientY - touchY;
      if (Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy) * 1.2) jumpTo(activeIndex + (dx < 0 ? 1 : -1), true);
    }, { passive: true });
  }
  prev.addEventListener("click", (event) => { event.stopPropagation(); jumpTo(activeIndex - 1, true); });
  next.addEventListener("click", (event) => { event.stopPropagation(); jumpTo(activeIndex + 1, true); });
  voiceButton.addEventListener("click", (event) => { event.stopPropagation(); toggleVoice(); });
  document.getElementById("mem-replay")?.addEventListener("click", (event) => { event.stopPropagation(); replay(); });
  document.getElementById("mem-reopen-letter")?.addEventListener("click", (event) => { event.stopPropagation(); closeMemories(); if (window.__letterReopen) window.__letterReopen(); });
  document.getElementById("mem-replay-all")?.addEventListener("click", (event) => { event.stopPropagation(); closeMemories(); if (window.__storyControl) window.__storyControl.restart(); });
  document.getElementById("open-memories")?.addEventListener("click", (event) => { event.stopPropagation(); openMemories(0); });
  window.addEventListener("keydown", (event) => {
    if (!isOpen) return;
    if (event.key === "ArrowRight") jumpTo(activeIndex + 1, true);
    else if (event.key === "ArrowLeft") jumpTo(activeIndex - 1, true);
    else if (event.key === " ") { event.preventDefault(); toggleVoice(); }
  });
  audio.addEventListener("play", () => { if (!isOpen) { audio.pause(); audio.currentTime = 0; return; } updateVoiceUI(); });
  audio.addEventListener("pause", updateVoiceUI);
  audio.addEventListener("loadedmetadata", () => { if (pendingSeek !== null) { try { audio.currentTime = pendingSeek; } catch (_error) {} } });
  audio.addEventListener("ended", () => { audioLive = false; pendingSeek = null; fallbackRunning = false; syncProgress(MEMORIES[MEMORIES.length - 1].end); syncFinale(MEMORIES[MEMORIES.length - 1].end, true); updateVoiceUI(); });

  buildSlider();
  window.__storyMemories = { open: openMemories, close: closeMemories, goTo: (index) => jumpTo(index, true), replay, isOpen: () => isOpen, count: MEMORIES.length };
  if (new URLSearchParams(window.location.search).get("memories") === "1") {
    setTimeout(() => { stage.classList.add("code-retired", "env-done"); openMemories(0); }, 280);
  }
})();
