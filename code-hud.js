(() => {
  "use strict";

  // Authentic tulip_bouquet.py lines matching the video's live typing stream
  const START_LINE = 294;
  const SOURCE_LINES = [
    "    axis = normalize(normalize(path[-1] - path[-6]) + rng.uniform(-0.20, 0.20, 3) + (0, 0, 0.12))",
    "    frame = flower_frame(axis, rng.uniform(0, TAU))",
    "    knots = np.array((0.0, 0.14, 0.42, 0.75, 1.0))",
    "    closed = np.array((0.04, 0.25, 0.35, 0.27, 0.08))",
    "    opened = closed + loose * (np.array((0.04, 0.29, 0.43, 0.41, 0.35)) - closed)",
    "    s = np.linspace(0, 1, int(1.25 * TULIP_HEIGHT / self.spacing))[:, None]",
    "    u = np.linspace(-1, 1, int(1.15 / self.spacing))[None]",
    "    outline = np.sin(math.pi * (0.15 + 0.62 * s)) ** 0.65 * (1 - s ** 6) ** 0.55",
    "    for petal in range(6):",
    "        outer = petal % 2 == 0",
    "        turn, tall, lean, wave = rng.uniform(-0.10, 0.10), rng.uniform(0.93, 1.06), rng.uniform(-0.03, 0.05), rng.uniform(0, TAU)",
    "        angle = TAU * petal / 6 + turn + math.radians(62) * outline * u",
    "        grids = []",
    "        for profile, flare in ((closed, 0.0), (opened, loose)):",
    "            r = np.polyval(np.polyfit(knots, profile, 4), s) * TULIP_WIDTH",
    "            r = r * ((1.07 if outer else 0.90) + 0.060 * u - 0.07 * u ** 2)",
    "            r = r + lean * flare * s ** 2 + 0.020 * np.exp(-(u / 0.10) ** 2) * np.sin(math.pi * s)",
    "            r = r + 0.010 * np.cos(u * 11) * np.sin(math.pi * s)",
    "            r = r + (0.012 * np.sin(5 * u + wave) * np.abs(u) + 0.05 * flare * (1 - u ** 2)) * s ** 5",
    "            height = TULIP_HEIGHT * tall * s * (1.0 if outer else 1.04) - 0.035 * flare * s ** 6",
    "            grids.append(surface_grid(r * np.cos(angle), height, r * np.sin(angle)) * size @ frame)",
    "        border = 0.70 + 0.07 * np.sin(17 * s + wave) + 0.05 * np.sin(31 * s + 2 * wave * np.sign(u)) - 0.30 * smoothstep(0.55, 1.0, s)",
    "        flame = smoothstep(border + 0.20, border - 0.22, np.abs(u))",
    "        color = mix(rgb(PETAL_PALE), rgb(PETAL_PINK), flame * (0.55 + 0.45 * smoothstep(1.0, 0.6, s)))",
    "        heart = np.exp(-(u / (0.48 - 0.22 * s)) ** 2) * smoothstep(0.98, 0.40, s)",
    "        color = mix(color, rgb(PETAL_DEEP), np.clip(0.72 * heart + deep * 0.45 * flame, 0, 1))",
    "        vein = (0.5 + 0.5 * np.cos(u * 14 * (1 - 0.2 * s) + 0.5 * np.sin(5 * s + wave))) ** 3",
    "        color = mix(color, rgb(PETAL_DEEP), 0.30 * vein * flame)",
    "        color = mix(color, rgb(PETAL_PALE), 0.35 * np.exp(-(u / 0.07) ** 2) * smoothstep(0.95, 0.5, s) * smoothstep(0.1, 0.3, s))",
    "        color = mix(color, rgb(PETAL_BASE), 0.85 * smoothstep(0.22, 0.02, s) * np.ones_like(u))",
    "        if not outer:",
    "            color = color * (0.92 - 0.34 * smoothstep(0.35, 0.95, np.abs(u)) * smoothstep(0.98, 0.70, s))[..., None]",
    "        for _ in range(DEW_PER_PETAL if outer else 0):",
    "            ds = (s - rng.uniform(0.25, 0.85)) * TULIP_HEIGHT",
    "            du = (u - rng.uniform(-0.7, 0.7)) * 0.42",
    "            drop = rng.uniform(0.026, 0.040)",
    "            color = color * (1.0 - 0.30 * np.exp(-((ds + 0.9 * drop) ** 2 + du ** 2) / drop ** 2))[..., None]",
    "            color = mix(color, rgb((255, 255, 255)), 0.92 * np.exp(-(ds ** 2 + du ** 2) / (0.75 * drop) ** 2))",
    "        self._add(path[-1], grids[0], sheet_normals(grids[0]), color, TULIP_M, grids[1], sheet_normals(grids[1]))",
    "    for j in range(7):",
    "        out = np.array([math.cos(TAU * j / 6), 0.0, math.sin(TAU * j / 6)]) * (0.0 if j == 6 else 0.13)",
    "        tall = 0.46 if j == 6 else 0.50",
    "        line = np.array([out * 0.4, out + (0, tall * 0.5, 0), out * 1.15 + (0, tall, 0)]) * size @ frame",
    "        pos, nrm = tube(line, (0.05, 0.05, 0.07) if j == 6 else (0.014, 0.018, 0.036), self.spacing)",
    "        tint = np.where(np.linspace(0, 1, len(pos))[:, None, None] > 0.45, rgb(ANTHER_COLOR), rgb(PISTIL_COLOR))",
    "        tint = rgb(PISTIL_COLOR) if j == 6 else tint",
    "        self._add(path[-1], pos, nrm, np.broadcast_to(tint, pos.shape), STEM_M)",
    "def _leaf(self, k: int) -> None:",
    "    rng = self.rng",
    "    azimuth = TAU * k * 0.618",
    "    reach = rng.uniform(0.7, 1.75)",
    "    x, z = reach * math.sin(azimuth), reach * math.cos(azimuth) * 0.8",
    "    end = np.array([x, dome_height(x, z) - rng.uniform(0.0, 0.55), z]) - KNOT",
    "    self._item(LEAF_M, k / LEAF_COUNT, end)",
    "    path = resample(bezier([(0, 0, 0), end * (0.2, 0.35, 0.2), end * (0.6, 0.75, 0.6), end], 60), int(5.0 / self.spacing))",
    "    t = np.linspace(0, 1, len(path))[:, None]",
    "    v = np.linspace(-1, 1, int(0.55 / self.spacing))[None]",
    "    out = normalize(np.array([x, 0.0, z]) + 1e-6)",
    "    side = normalize(np.cross([0.0, 1.0, 0.0], out) + rng.uniform(-0.5, 0.5) * out)",
    "    width = rng.uniform(0.17, 0.25) * np.sin(math.pi * np.clip(t, 0.0, 1.0) ** 1.5) ** 0.8",
    "    grid = path[:, None] + side * (width * v)[..., None] + out * (0.10 * v ** 2 * np.ones_like(t))[..., None]",
    "    tone = np.clip(0.20 + 0.60 * t - 0.30 * np.exp(-(v / 0.16) ** 2) + 0.12 * np.cos(v * 16), 0, 1)",
    "    self._add(grid, 0, sheet_normals(grid), mix(rgb(LEAF_DARK), rgb(LEAF_LIGHT), tone), LEAF_M)",
  ];

  const KEYWORDS = new Set([
    "for", "in", "if", "else", "elif", "not", "and", "or",
    "def", "return", "class", "import", "from", "as", "None", "True", "False",
  ]);

  const MAX_COLS = 58;
  const CHARS_PER_SEC = 128;

  // Pre-wrap logical source lines into display rows (matching the video's indented wrap style)
  function buildRows() {
    const rows = [];
    for (let i = 0; i < SOURCE_LINES.length; i++) {
      const lineNum = START_LINE + i;
      const raw = SOURCE_LINES[i];
      const indentMatch = raw.match(/^(\s*)/);
      const baseIndent = indentMatch ? indentMatch[1] : "";
      const contIndent = baseIndent + "    ";
      let rest = raw;
      let first = true;

      while (rest.length > MAX_COLS) {
        let cut = rest.lastIndexOf(" ", MAX_COLS);
        if (cut <= baseIndent.length + 4) cut = MAX_COLS;
        rows.push({
          num: first ? String(lineNum) : "",
          text: rest.slice(0, cut),
        });
        rest = contIndent + rest.slice(cut).trimStart();
        first = false;
      }
      rows.push({
        num: first ? String(lineNum) : "",
        text: rest,
      });
    }
    return rows;
  }

  function escapeHtml(str) {
    return str
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  }

  function highlightPython(text) {
    const parts = text.split(/(\b[A-Za-z_][A-Za-z0-9_]*\b)/g);
    let html = "";
    for (let i = 0; i < parts.length; i++) {
      const part = parts[i];
      if (!part) continue;
      if (KEYWORDS.has(part)) {
        html += `<span class="tok-kw">${part}</span>`;
      } else {
        html += escapeHtml(part);
      }
    }
    return html;
  }

  const allRows = buildRows();
  const container = document.getElementById("code-lines");
  const viewportEl = document.getElementById("code-viewport");

  function computeVisibleRows() {
    if (!viewportEl || !container) return 14;
    const h = viewportEl.clientHeight || 180;
    const cs = getComputedStyle(container);
    const fs = parseFloat(cs.fontSize) || 9.5;
    const lh = parseFloat(cs.lineHeight) || fs * 1.45;
    return Math.max(10, Math.ceil(h / (lh + 1)) + 2);
  }

  let visibleRows = computeVisibleRows();

  let rowIdx = 0;
  let charIdx = 0;
  let carry = 0;
  let lastTime = performance.now();

  // Pre-fill the full measured height of the code panel so there is zero empty black gap above or below
  function seedInitial() {
    container.innerHTML = "";
    rowIdx = 0;
    charIdx = 0;
    carry = 0;
    visibleRows = computeVisibleRows();
    const prefill = Math.max(10, visibleRows - 1);
    for (let i = 0; i < prefill; i++) {
      const r = allRows[rowIdx % allRows.length];
      appendRow(r.num, r.text, false);
      rowIdx = (rowIdx + 1) % allRows.length;
    }
    ensureActiveRow();
  }

  function appendRow(num, text, withCursor) {
    const rowEl = document.createElement("div");
    rowEl.className = "code-row";

    const numEl = document.createElement("span");
    numEl.className = "line-num";
    numEl.textContent = num;

    const textEl = document.createElement("span");
    textEl.className = "line-text";
    textEl.innerHTML = highlightPython(text) + (withCursor ? '<span class="cursor"></span>' : "");

    rowEl.appendChild(numEl);
    rowEl.appendChild(textEl);
    container.appendChild(rowEl);

    while (container.children.length > visibleRows) {
      container.removeChild(container.firstChild);
    }
    return rowEl;
  }

  let activeRowEl = null;
  let activeTextEl = null;

  function ensureActiveRow() {
    if (rowIdx >= allRows.length) {
      rowIdx = 0;
    }
    const r = allRows[rowIdx];
    activeRowEl = appendRow(r.num, "", true);
    activeTextEl = activeRowEl.querySelector(".line-text");
    // Skip leading whitespace quickly so cursor starts typing code naturally
    const lead = r.text.match(/^(\s*)/)[1].length;
    charIdx = lead;
    activeTextEl.innerHTML = highlightPython(r.text.slice(0, charIdx)) + '<span class="cursor"></span>';
  }

  function advanceChars(n) {
    for (let step = 0; step < n; step++) {
      const r = allRows[rowIdx];
      if (charIdx < r.text.length) {
        charIdx++;
        activeTextEl.innerHTML = highlightPython(r.text.slice(0, charIdx)) + '<span class="cursor"></span>';
      } else {
        // Finalize current line without cursor and open next row
        activeTextEl.innerHTML = highlightPython(r.text);
        rowIdx = (rowIdx + 1) % allRows.length;
        ensureActiveRow();
      }
    }
  }

  window.__codeHudRestart = seedInitial;
  window.addEventListener("resize", () => {
    visibleRows = computeVisibleRows();
  });
  seedInitial();

  function tick(now) {
    const dt = Math.min((now - lastTime) / 1000.0, 0.08);
    lastTime = now;
    const paused = window.__storyControl && window.__storyControl.isPaused();
    if (!paused) {
      carry += dt * CHARS_PER_SEC;
      const steps = Math.floor(carry);
      if (steps > 0) {
        carry -= steps;
        advanceChars(steps);
      }
    }
    requestAnimationFrame(tick);
  }

  requestAnimationFrame(tick);
})();
