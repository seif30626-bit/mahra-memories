(() => {
  "use strict";

  const bgAudio = document.getElementById("bg-music");
  const poemAudio = document.getElementById("poem-audio");
  const memoryAudio = document.getElementById("memory-audio");
  const button = document.getElementById("sound-toggle");
  if (!bgAudio || !button) return;

  const BG_TARGET_VOL = 0.78;
  const BG_VOICE_DUCK_RATIO = 0.50;
  const BG_VOICE_DUCK = Number((BG_TARGET_VOL * BG_VOICE_DUCK_RATIO).toFixed(4));

  bgAudio.volume = BG_TARGET_VOL;
  if (poemAudio) poemAudio.volume = 1;
  if (memoryAudio) memoryAudio.volume = 1;

  let bgWanted = false;
  let poemMode = false;
  let memoryMode = false;
  let poemReciting = false;
  let fadeTimer = 0;
  let fadeInterval = 0;
  let currentBgLevel = BG_TARGET_VOL;
  let audioCtx = null;
  let bgSourceNode = null;
  let bgGainNode = null;
  let bgSetupTried = false;

  // GainNode supports reliable fade and ducking in iOS Safari as well as desktop browsers.
  function ensureBgGain() {
    if (bgGainNode) {
      if (audioCtx && audioCtx.state === "suspended") audioCtx.resume().catch(() => {});
      return true;
    }
    if (bgSetupTried) return false;
    bgSetupTried = true;
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return false;
    try {
      audioCtx = new AudioContextClass();
      bgSourceNode = audioCtx.createMediaElementSource(bgAudio);
      bgGainNode = audioCtx.createGain();
      bgAudio.volume = 1;
      bgGainNode.gain.setValueAtTime(currentBgLevel, audioCtx.currentTime);
      bgSourceNode.connect(bgGainNode);
      bgGainNode.connect(audioCtx.destination);
      if (audioCtx.state === "suspended") audioCtx.resume().catch(() => {});
      return true;
    } catch (_error) {
      bgGainNode = null;
      return false;
    }
  }

  function clearFade() {
    if (fadeTimer) { clearTimeout(fadeTimer); fadeTimer = 0; }
    if (fadeInterval) { clearInterval(fadeInterval); fadeInterval = 0; }
  }

  function setBgLevelImmediate(level) {
    clearFade();
    const value = Math.max(0, Math.min(1, level));
    currentBgLevel = value;
    if (bgGainNode && audioCtx) {
      const now = audioCtx.currentTime;
      bgGainNode.gain.cancelScheduledValues(now);
      bgGainNode.gain.setValueAtTime(value, now);
    } else {
      bgAudio.volume = value;
    }
  }

  function fadeBgLevel(target, durationMs, onDone) {
    clearFade();
    const value = Math.max(0, Math.min(1, target));
    const duration = Math.max(1, durationMs);

    if (bgGainNode && audioCtx) {
      if (audioCtx.state === "suspended") audioCtx.resume().catch(() => {});
      const now = audioCtx.currentTime;
      const startValue = bgGainNode.gain.value;
      bgGainNode.gain.cancelScheduledValues(now);
      bgGainNode.gain.setValueAtTime(startValue, now);
      bgGainNode.gain.linearRampToValueAtTime(value, now + duration / 1000);
      currentBgLevel = value;
      if (onDone) fadeTimer = setTimeout(() => { fadeTimer = 0; onDone(); }, duration + 25);
      return;
    }

    const startVolume = bgAudio.volume;
    const startAt = performance.now();
    fadeInterval = setInterval(() => {
      const progress = Math.min(1, (performance.now() - startAt) / duration);
      const nextVolume = startVolume + (value - startVolume) * progress;
      bgAudio.volume = Math.max(0, Math.min(1, nextVolume));
      currentBgLevel = bgAudio.volume;
      if (progress >= 1) {
        clearInterval(fadeInterval);
        fadeInterval = 0;
        if (onDone) onDone();
      }
    }, 30);
  }

  function isMemoryVoicePlaying() {
    return Boolean(memoryMode && memoryAudio && !memoryAudio.paused && !memoryAudio.muted && !memoryAudio.ended);
  }

  function desiredBgLevel() {
    return isMemoryVoicePlaying() ? BG_VOICE_DUCK : BG_TARGET_VOL;
  }

  function syncBgDuck(durationMs) {
    if (poemMode || !bgWanted || bgAudio.paused || bgAudio.muted) return;
    const target = desiredBgLevel();
    fadeBgLevel(target, typeof durationMs === "number" ? durationMs : (target < currentBgLevel ? 300 : 650));
  }

  function isAnyPlaying() {
    if (poemMode && poemAudio) return !poemAudio.paused && !poemAudio.muted && !poemAudio.ended;
    if (memoryMode && memoryAudio) {
      return (!memoryAudio.paused && !memoryAudio.muted && !memoryAudio.ended) || (!bgAudio.paused && !bgAudio.muted);
    }
    return !bgAudio.paused && !bgAudio.muted && !bgAudio.ended;
  }

  function syncUI() {
    const playing = isAnyPlaying();
    button.classList.toggle("is-playing", playing);
    button.classList.remove("is-unavailable");
    button.disabled = false;
    button.setAttribute("aria-pressed", String(playing));
    button.setAttribute("aria-label", playing ? "إيقاف الموسيقى" : "تشغيل الموسيقى");
    button.title = playing ? "إيقاف الموسيقى (M)" : "تشغيل الموسيقى (M)";
  }

  async function toggleAudio() {
    if (poemMode && poemAudio) {
      if (poemAudio.muted) {
        poemAudio.muted = false;
        if (poemAudio.paused && !poemAudio.ended) {
          try { await poemAudio.play(); } catch (_error) {}
        }
      } else {
        poemAudio.muted = true;
      }
      syncUI();
      return;
    }

    if (memoryMode && memoryAudio) {
      const currentlyOn = (!memoryAudio.paused && !memoryAudio.muted && !memoryAudio.ended) || (!bgAudio.paused && !bgAudio.muted);
      if (currentlyOn) {
        memoryAudio.muted = true;
        if (!bgAudio.paused) bgAudio.muted = true;
      } else {
        memoryAudio.muted = false;
        if (memoryAudio.paused) {
          if (memoryAudio.ended) memoryAudio.currentTime = 0;
          try { await memoryAudio.play(); } catch (_error) {}
        }
        if (bgWanted) {
          ensureBgGain();
          bgAudio.muted = false;
          setBgLevelImmediate(desiredBgLevel());
          if (bgAudio.paused) {
            try { await bgAudio.play(); } catch (_error) {}
          }
          syncBgDuck(280);
        }
      }
      syncUI();
      return;
    }

    if (bgAudio.paused || bgAudio.ended) {
      bgWanted = true;
      if (bgAudio.ended) bgAudio.currentTime = 0;
      ensureBgGain();
      bgAudio.muted = false;
      setBgLevelImmediate(BG_TARGET_VOL);
      try { await bgAudio.play(); } catch (_error) { /* Browsers require a user gesture. */ }
    } else {
      bgWanted = false;
      bgAudio.pause();
      bgAudio.muted = false;
      setBgLevelImmediate(BG_TARGET_VOL);
    }
    syncUI();
  }

  // Unlock only the poem recording inside the envelope tap; never pre-play the memories voice.
  function armPoemAudio() {
    if (!poemAudio) return;
    poemReciting = false;
    try {
      poemAudio.muted = true;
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
    if (poemAudio) poemAudio.muted = false;
  }

  function beginPoemMode() {
    poemMode = true;
    memoryMode = false;
    if (memoryAudio) {
      try { memoryAudio.pause(); memoryAudio.currentTime = 0; } catch (_error) {}
    }
    if (!bgAudio.paused) {
      bgWanted = true;
      fadeBgLevel(0, 520, () => {
        bgAudio.pause();
        setBgLevelImmediate(BG_TARGET_VOL);
        syncUI();
      });
    } else {
      syncUI();
    }
  }

  function endPoemMode(skipBgRestore) {
    poemMode = false;
    poemReciting = false;
    if (poemAudio) {
      try { poemAudio.pause(); poemAudio.currentTime = 0; poemAudio.muted = false; } catch (_error) {}
    }
    if (!skipBgRestore && bgWanted && !memoryMode) {
      ensureBgGain();
      setBgLevelImmediate(0.02);
      bgAudio.muted = false;
      const attempt = bgAudio.play();
      if (attempt && typeof attempt.then === "function") {
        attempt.then(() => fadeBgLevel(BG_TARGET_VOL, 750, syncUI)).catch(syncUI);
      } else {
        fadeBgLevel(BG_TARGET_VOL, 750, syncUI);
      }
    } else {
      syncUI();
    }
  }

  function beginMemoryMode() {
    poemMode = false;
    memoryMode = true;
    if (bgWanted) {
      ensureBgGain();
      bgAudio.muted = false;
      setBgLevelImmediate(0.01);
      const attempt = bgAudio.play();
      const target = desiredBgLevel();
      if (attempt && typeof attempt.then === "function") {
        attempt.then(() => fadeBgLevel(desiredBgLevel(), 600, syncUI)).catch(syncUI);
      } else {
        fadeBgLevel(target, 600, syncUI);
      }
    } else {
      syncUI();
    }
  }

  function endMemoryMode() {
    memoryMode = false;
    if (memoryAudio) memoryAudio.muted = false;
    if (bgWanted) {
      ensureBgGain();
      bgAudio.muted = false;
      if (bgAudio.paused) {
        setBgLevelImmediate(0.05);
        const attempt = bgAudio.play();
        if (attempt && typeof attempt.then === "function") {
          attempt.then(() => fadeBgLevel(BG_TARGET_VOL, 650, syncUI)).catch(syncUI);
        } else {
          fadeBgLevel(BG_TARGET_VOL, 650, syncUI);
        }
      } else {
        fadeBgLevel(BG_TARGET_VOL, 650, syncUI);
      }
    } else {
      syncUI();
    }
  }

  button.addEventListener("click", (event) => {
    event.stopPropagation();
    toggleAudio();
  });

  [bgAudio, poemAudio, memoryAudio].filter(Boolean).forEach((audio) => {
    ["play", "playing", "pause", "ended", "volumechange"].forEach((eventName) => {
      audio.addEventListener(eventName, syncUI);
    });
  });
  bgAudio.addEventListener("play", syncUI);
  bgAudio.addEventListener("pause", syncUI);
  bgAudio.addEventListener("ended", syncUI);

  if (memoryAudio) {
    memoryAudio.addEventListener("play", () => { syncBgDuck(300); syncUI(); });
    memoryAudio.addEventListener("playing", () => { syncBgDuck(280); syncUI(); });
    memoryAudio.addEventListener("pause", () => { syncBgDuck(600); syncUI(); });
    memoryAudio.addEventListener("ended", () => { syncBgDuck(750); syncUI(); });
    memoryAudio.addEventListener("volumechange", () => { syncBgDuck(300); syncUI(); });
  }

  window.addEventListener("keydown", (event) => {
    if ((event.key === "m" || event.key === "M") && !event.repeat) toggleAudio();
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
    current: () => (poemMode ? poemAudio : memoryMode ? memoryAudio : bgAudio),
    getBgLevel: () => bgGainNode ? Number(bgGainNode.gain.value.toFixed(4)) : Number(bgAudio.volume.toFixed(4)),
    getTargets: () => ({ normal: BG_TARGET_VOL, ducked: BG_VOICE_DUCK }),
  };

  syncUI();
})();
