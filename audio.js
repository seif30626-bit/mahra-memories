(() => {
  "use strict";

  const poemAudio = document.getElementById("poem-audio");
  const memoryAudio = document.getElementById("memory-audio");
  const button = document.getElementById("sound-toggle");
  if (!poemAudio || !memoryAudio || !button) return;

  let poemMode = false;
  let memoryMode = false;
  let poemReciting = false;

  function activeAudio() {
    if (poemMode) return poemAudio;
    if (memoryMode) return memoryAudio;
    return null;
  }

  function syncUI() {
    const audio = activeAudio();
    const playing = Boolean(audio && !audio.paused && !audio.muted && !audio.ended);
    button.classList.toggle("is-playing", playing);
    button.classList.toggle("is-unavailable", !audio);
    button.disabled = !audio;
    button.setAttribute("aria-pressed", String(playing));
    button.setAttribute("aria-label", playing ? "إيقاف الصوت" : audio ? "تشغيل الصوت" : "الصوت سيبدأ مع الرسالة");
    button.title = audio ? (playing ? "إيقاف الصوت" : "تشغيل الصوت") : "الصوت سيبدأ مع الرسالة";
  }

  async function toggleAudio() {
    const audio = activeAudio();
    if (!audio) return;
    if (!audio.paused && !audio.ended) {
      audio.pause();
    } else {
      if (audio.ended) audio.currentTime = 0;
      audio.muted = false;
      try { await audio.play(); } catch (_error) { /* the scene's play button remains available */ }
    }
    syncUI();
  }

  function armPoemAudio() {
    poemReciting = false;
    poemAudio.muted = true;
    try {
      const attempt = poemAudio.play();
      if (attempt && typeof attempt.then === "function") {
        attempt.then(() => {
          if (!poemReciting) {
            poemAudio.pause();
            poemAudio.currentTime = 0;
          }
          poemAudio.muted = false;
          syncUI();
        }).catch(() => {
          poemAudio.muted = false;
          syncUI();
        });
      } else {
        poemAudio.pause();
        poemAudio.currentTime = 0;
        poemAudio.muted = false;
      }
    } catch (_error) {
      poemAudio.muted = false;
    }
  }

  function markPoemReciting() {
    poemReciting = true;
    poemAudio.muted = false;
  }

  function beginPoemMode() {
    poemMode = true;
    memoryMode = false;
    try { memoryAudio.pause(); memoryAudio.currentTime = 0; } catch (_error) {}
    syncUI();
  }

  function endPoemMode() {
    poemMode = false;
    poemReciting = false;
    try { poemAudio.pause(); poemAudio.currentTime = 0; poemAudio.volume = 1; } catch (_error) {}
    syncUI();
  }

  function beginMemoryMode() {
    poemMode = false;
    memoryMode = true;
    try { poemAudio.pause(); poemAudio.currentTime = 0; } catch (_error) {}
    syncUI();
  }

  function endMemoryMode() {
    memoryMode = false;
    try { memoryAudio.pause(); memoryAudio.currentTime = 0; memoryAudio.volume = 1; } catch (_error) {}
    syncUI();
  }

  button.addEventListener("click", (event) => {
    event.stopPropagation();
    toggleAudio();
  });
  [poemAudio, memoryAudio].forEach((audio) => {
    ["play", "playing", "pause", "ended", "volumechange"].forEach((eventName) => {
      audio.addEventListener(eventName, syncUI);
    });
  });
  window.addEventListener("keydown", (event) => {
    if ((event.key === "m" || event.key === "M") && activeAudio()) toggleAudio();
  });

  window.__storyAudio = {
    armPoemAudio,
    markPoemReciting,
    beginPoemMode,
    endPoemMode,
    beginMemoryMode,
    endMemoryMode,
    syncUI,
    toggle: toggleAudio,
    current: activeAudio,
  };
  syncUI();
})();
