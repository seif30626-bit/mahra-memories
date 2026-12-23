(() => {
  "use strict";

  // Constants matching tulip_bouquet.py
  const INTRO_SECONDS = 4.0;
  const LOOP_SECONDS = 11.0;
  const BACKGROUND = [5, 5, 5];
  const SEED = 7;

  const PAPER_TIMES = [0.00, 0.42];
  const TULIP_TIMES = [0.14, 0.88];
  const SPRAY_TIMES = [0.26, 0.92];
  const RIBBON_TIMES = [0.62, 0.97];
  const BLOOM_TIMES = [0.52, 1.00];
  const ENTRY_DISTANCE = 8.5;
  const ENTRY_FLIGHT = 0.52;
  const ENTRY_DIP = 0.09;

  const TULIPS = [
    [0.05, -1.05], [-1.00, -0.85], [0.98, -0.72], [-1.60, -0.15],
    [1.55, -0.15], [-0.52, -0.20], [0.55, -0.15], [-1.12, 0.62],
    [1.08, 0.66], [0.08, 0.62], [-0.45, 1.25], [0.62, 1.30],
  ];
  const TULIP_HEIGHT = 1.24;
  const TULIP_WIDTH = 1.16;
  const DEW_PER_PETAL = 3;
  const LEAF_COUNT = 20;
  const SPRAY_COUNT = 40;
  const BLOSSOMS_PER_SPRAY = 11;

  const TURN_ANGLE = 23.0;
  const SWAY = 0.05;
  const BREATH = 0.22;
  const CAMERA_TILT = 20.0;
  const CAMERA_DISTANCE = 17.0;
  const VIEW_WIDTH = 6.40;
  const CENTER_HEIGHT = -0.30;

  const SUN_SHADOW = 0.30;
  const SUN_DRIFT = 0.9;
  const DUST_COUNT = 64;
  const RAY_LIGHT = 0.30;
  const GROW_GLOW = 0.95;

  const PETAL_COUNT = 190;
  const FALLING_PETALS = 30;
  const PETAL_SIZE = [0.17, 0.30];
  const VORTEX_TURNS = 1.6;
  const VORTEX_ARMS = 3;
  const VORTEX_FLIGHT = 0.52;

  const CELL_FILL = 0.56;
  const BRIGHTNESS = 1.55;
  const OUTLINE = 0.52;
  const OCCLUSION = 0.62;
  const TRANSLUCENCY = 0.42;

  const PETAL_PINK = [246, 112, 146];
  const PETAL_DEEP = [206, 30, 86];
  const PETAL_PALE = [255, 230, 226];
  const PETAL_BASE = [244, 226, 170];
  const STEM_COLOR = [112, 150, 70];
  const LEAF_LIGHT = [116, 160, 66];
  const LEAF_DARK = [22, 56, 26];
  const TWIG_COLOR = [116, 136, 60];
  const BLOSSOM_COLORS = [
    [255, 246, 224],
    [255, 246, 224],
    [236, 150, 168],
    [188, 196, 134],
  ];
  const PAPER_LIGHT = [250, 228, 196];
  const PAPER_DARK = [150, 108, 76];
  const RIBBON_LIGHT = [255, 176, 180];
  const RIBBON_DARK = [176, 78, 92];
  const SUN_COLOR = [255, 232, 198];
  const SHADE_COLOR = [228, 184, 170];
  const DUST_COLOR = [255, 206, 130];
  const RAY_COLOR = [255, 176, 104];
  const GLOW_COLOR = [255, 214, 140];
  const ANTHER_COLOR = [92, 62, 40];
  const PISTIL_COLOR = [222, 218, 132];

  const EMPTY_M = 0;
  const TULIP_M = 1;
  const STEM_M = 2;
  const LEAF_M = 3;
  const BLOSSOM_M = 4;
  const PAPER_M = 5;
  const RIBBON_M = 6;
  const PETAL_M = 7;

  const SHINE_TABLE = new Float32Array([0, 0.10, 0.08, 0.12, 0.05, 0.08, 0.40, 0.10]);
  const AMBIENT_TABLE = new Float32Array([0, 0.50, 0.42, 0.36, 0.66, 0.42, 0.50, 0.60]);

  const TOKENS = [
    [" ", " ", " "],
    ["(;)", "tulip()", "tulip{}bloom()"],
    ["|;", "stem|", "stem()"],
    [";,", "leaf;", "leaf()"],
    ["*", "*o", "@*"],
    [":;", "wrap=", "paper[]="],
    ["=-", "bow()", "ribbon[]"],
    ["~", "petal", "petal"],
  ];

  const TAU = Math.PI * 2;
  const KNOT = [0.0, -2.30, 0.0];
  const keyLen = Math.hypot(-0.62, 0.55, 0.56);
  const KEY_LIGHT = [-0.62 / keyLen, 0.55 / keyLen, 0.56 / keyLen];

  // Deterministic PRNG (Mulberry32 + Box-Muller)
  class RNG {
    constructor(seed) {
      this.s = (seed * 2654435761) >>> 0;
      this._hasSpare = false;
      this._spare = 0;
    }
    random() {
      this.s = (this.s + 0x6d2b79f5) >>> 0;
      let t = Math.imul(this.s ^ (this.s >>> 15), 1 | this.s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    }
    uniform(lo, hi) {
      return lo + (hi - lo) * this.random();
    }
    integers(lo, hi) {
      if (hi === undefined) {
        hi = lo;
        lo = 0;
      }
      return lo + Math.floor(this.random() * (hi - lo));
    }
    normal(mean = 0, std = 1) {
      if (this._hasSpare) {
        this._hasSpare = false;
        return mean + std * this._spare;
      }
      let u = 0, v = 0;
      while (u <= 1e-12) u = this.random();
      v = this.random();
      const mag = Math.sqrt(-2.0 * Math.log(u));
      this._spare = mag * Math.sin(TAU * v);
      this._hasSpare = true;
      return mean + std * mag * Math.cos(TAU * v);
    }
    permutation(n) {
      const a = new Int32Array(n);
      for (let i = 0; i < n; i++) a[i] = i;
      for (let i = n - 1; i > 0; i--) {
        const j = this.integers(0, i + 1);
        const tmp = a[i];
        a[i] = a[j];
        a[j] = tmp;
      }
      return a;
    }
  }

  function clamp(x, lo, hi) {
    return x < lo ? lo : x > hi ? hi : x;
  }

  function smoothstep(lo, hi, x) {
    const t = clamp((x - lo) / (hi - lo), 0.0, 1.0);
    return t * t * (3.0 - 2.0 * t);
  }

  function mix3(a, b, t, out) {
    out[0] = a[0] + (b[0] - a[0]) * t;
    out[1] = a[1] + (b[1] - a[1]) * t;
    out[2] = a[2] + (b[2] - a[2]) * t;
    return out;
  }

  function norm3(v) {
    const len = Math.max(Math.hypot(v[0], v[1], v[2]), 1e-9);
    return [v[0] / len, v[1] / len, v[2] / len];
  }

  function cross3(a, b) {
    return [
      a[1] * b[2] - a[2] * b[1],
      a[2] * b[0] - a[0] * b[2],
      a[0] * b[1] - a[1] * b[0],
    ];
  }

  function linspace(start, stop, num, endpoint = true) {
    const out = new Float64Array(num);
    if (num <= 1) {
      if (num === 1) out[0] = start;
      return out;
    }
    const step = (stop - start) / (endpoint ? num - 1 : num);
    for (let i = 0; i < num; i++) out[i] = start + i * step;
    return out;
  }

  function polyfit4(xs, ys) {
    // Solve 5x5 Vandermonde system for c0*x^4 + c1*x^3 + c2*x^2 + c3*x + c4 = y
    const n = 5;
    const A = Array.from({ length: n }, (_, i) => {
      const x = xs[i];
      return [x * x * x * x, x * x * x, x * x, x, 1.0, ys[i]];
    });
    for (let col = 0; col < n; col++) {
      let pivot = col;
      for (let r = col + 1; r < n; r++) {
        if (Math.abs(A[r][col]) > Math.abs(A[pivot][col])) pivot = r;
      }
      [A[col], A[pivot]] = [A[pivot], A[col]];
      const div = A[col][col];
      for (let j = col; j <= n; j++) A[col][j] /= div;
      for (let r = 0; r < n; r++) {
        if (r === col) continue;
        const f = A[r][col];
        for (let j = col; j <= n; j++) A[r][j] -= f * A[col][j];
      }
    }
    return [A[0][5], A[1][5], A[2][5], A[3][5], A[4][5]];
  }

  function polyval4(c, x) {
    return (((c[0] * x + c[1]) * x + c[2]) * x + c[3]) * x + c[4];
  }

  function flowerFrame(axis, spin) {
    const ref = Math.abs(axis[1]) > 0.9 ? [0, 0, 1] : [0, 1, 0];
    const side = norm3(cross3(ref, axis));
    const other = cross3(side, axis);
    const c = Math.cos(spin), s = Math.sin(spin);
    return [
      [c * side[0] + s * other[0], c * side[1] + s * other[1], c * side[2] + s * other[2]],
      [axis[0], axis[1], axis[2]],
      [c * other[0] - s * side[0], c * other[1] - s * side[1], c * other[2] - s * side[2]],
    ];
  }

  function applyFrame(x, y, z, size, frame) {
    const sx = x * size, sy = y * size, sz = z * size;
    return [
      sx * frame[0][0] + sy * frame[1][0] + sz * frame[2][0],
      sx * frame[0][1] + sy * frame[1][1] + sz * frame[2][1],
      sx * frame[0][2] + sy * frame[1][2] + sz * frame[2][2],
    ];
  }

  function bezier(pts, n) {
    const out = new Float64Array(n * 3);
    const p0 = pts[0], p1 = pts[1], p2 = pts[2], p3 = pts[3];
    for (let i = 0; i < n; i++) {
      const t = n > 1 ? i / (n - 1) : 0;
      const u = 1 - t;
      const b0 = u * u * u, b1 = 3 * t * u * u, b2 = 3 * t * t * u, b3 = t * t * t;
      const idx = i * 3;
      out[idx] = b0 * p0[0] + b1 * p1[0] + b2 * p2[0] + b3 * p3[0];
      out[idx + 1] = b0 * p0[1] + b1 * p1[1] + b2 * p2[1] + b3 * p3[1];
      out[idx + 2] = b0 * p0[2] + b1 * p1[2] + b2 * p2[2] + b3 * p3[2];
    }
    return out;
  }

  function pathLength(path) {
    const n = path.length / 3;
    let sum = 0;
    for (let i = 1; i < n; i++) {
      const a = (i - 1) * 3, b = i * 3;
      sum += Math.hypot(path[b] - path[a], path[b + 1] - path[a + 1], path[b + 2] - path[a + 2]);
    }
    return sum;
  }

  function resample(path, n) {
    const oldN = path.length / 3;
    const out = new Float64Array(n * 3);
    for (let i = 0; i < n; i++) {
      const u = n > 1 ? (i / (n - 1)) * (oldN - 1) : 0;
      const i0 = Math.min(Math.floor(u), oldN - 1);
      const i1 = Math.min(i0 + 1, oldN - 1);
      const f = u - i0;
      const a = i0 * 3, b = i1 * 3, o = i * 3;
      out[o] = path[a] + (path[b] - path[a]) * f;
      out[o + 1] = path[a + 1] + (path[b + 1] - path[a + 1]) * f;
      out[o + 2] = path[a + 2] + (path[b + 2] - path[a + 2]) * f;
    }
    return out;
  }

  function gradient1D(path) {
    const n = path.length / 3;
    const out = new Float64Array(n * 3);
    for (let i = 0; i < n; i++) {
      const i0 = i === 0 ? 0 : i - 1;
      const i1 = i === n - 1 ? n - 1 : i + 1;
      const scale = i === 0 || i === n - 1 ? 1.0 : 0.5;
      const a = i0 * 3, b = i1 * 3, o = i * 3;
      out[o] = (path[b] - path[a]) * scale;
      out[o + 1] = (path[b + 1] - path[a + 1]) * scale;
      out[o + 2] = (path[b + 2] - path[a + 2]) * scale;
    }
    return out;
  }

  function sheetNormals(grid, R, C) {
    const nrm = new Float32Array(R * C * 3);
    for (let r = 0; r < R; r++) {
      const r0 = r === 0 ? 0 : r - 1;
      const r1 = r === R - 1 ? R - 1 : r + 1;
      const sr = r === 0 || r === R - 1 ? 1.0 : 0.5;
      for (let c = 0; c < C; c++) {
        const c0 = c === 0 ? 0 : c - 1;
        const c1 = c === C - 1 ? C - 1 : c + 1;
        const sc = c === 0 || c === C - 1 ? 1.0 : 0.5;
        const ar = (r0 * C + c) * 3, br = (r1 * C + c) * 3;
        const ac = (r * C + c0) * 3, bc = (r * C + c1) * 3;
        const drx = (grid[br] - grid[ar]) * sr;
        const dry = (grid[br + 1] - grid[ar + 1]) * sr;
        const drz = (grid[br + 2] - grid[ar + 2]) * sr;
        const dcx = (grid[bc] - grid[ac]) * sc;
        const dcy = (grid[bc + 1] - grid[ac + 1]) * sc;
        const dcz = (grid[bc + 2] - grid[ac + 2]) * sc;
        const nx = dry * dcz - drz * dcy;
        const ny = drz * dcx - drx * dcz;
        const nz = drx * dcy - dry * dcx;
        const len = Math.max(Math.hypot(nx, ny, nz), 1e-9);
        const o = (r * C + c) * 3;
        nrm[o] = nx / len;
        nrm[o + 1] = ny / len;
        nrm[o + 2] = nz / len;
      }
    }
    return nrm;
  }

  function tube(path, radiusProfile, spacing) {
    const n = Math.max(3, Math.floor(pathLength(path) / spacing));
    const center = resample(path, n);
    const prof = Array.isArray(radiusProfile) ? radiusProfile : [radiusProfile];
    const rArr = new Float64Array(n);
    let rMax = 0;
    for (let i = 0; i < n; i++) {
      const u = n > 1 ? (i / (n - 1)) * (prof.length - 1) : 0;
      const i0 = Math.min(Math.floor(u), prof.length - 1);
      const i1 = Math.min(i0 + 1, prof.length - 1);
      const f = u - i0;
      rArr[i] = prof[i0] + (prof[i1] - prof[i0]) * f;
      if (rArr[i] > rMax) rMax = rArr[i];
    }
    const m = Math.max(6, Math.floor((TAU * rMax) / spacing));
    const tang = gradient1D(center);
    const pos = new Float32Array(n * m * 3);
    const nrm = new Float32Array(n * m * 3);
    const cosA = new Float64Array(m);
    const sinA = new Float64Array(m);
    for (let j = 0; j < m; j++) {
      const ang = (TAU * j) / m;
      cosA[j] = Math.cos(ang);
      sinA[j] = Math.sin(ang);
    }
    for (let i = 0; i < n; i++) {
      const ti = i * 3;
      const t = norm3([tang[ti], tang[ti + 1], tang[ti + 2]]);
      const side = norm3(cross3(t, [0.31, 0.22, 0.92]));
      const up = cross3(side, t);
      const cx = center[ti], cy = center[ti + 1], cz = center[ti + 2];
      const rad = rArr[i];
      for (let j = 0; j < m; j++) {
        const ca = cosA[j], sa = sinA[j];
        const nx = side[0] * ca + up[0] * sa;
        const ny = side[1] * ca + up[1] * sa;
        const nz = side[2] * ca + up[2] * sa;
        const o = (i * m + j) * 3;
        nrm[o] = nx;
        nrm[o + 1] = ny;
        nrm[o + 2] = nz;
        pos[o] = cx + nx * rad;
        pos[o + 1] = cy + ny * rad;
        pos[o + 2] = cz + nz * rad;
      }
    }
    return { pos, nrm, n, m };
  }

  function domeHeight(x, z) {
    return 1.55 - 0.24 * x * x - 0.62 * z;
  }

  class Bouquet {
    constructor(spacing) {
      this.spacing = spacing;
      this.rng = new RNG(SEED);
      this.grain = new RNG(SEED + 2);
      this.chunks = [];
      this.totalPoints = 0;
      this.kinds = [];
      this.delays = [];
      this.headings = [];

      this._paper();
      this._ribbon();
      for (let k = 0; k < TULIPS.length; k++) {
        const [x, z] = TULIPS[k];
        this._tulip(k, [x, domeHeight(x, z), z]);
      }
      for (let k = 0; k < LEAF_COUNT; k++) this._leaf(k);
      for (let k = 0; k < SPRAY_COUNT; k++) this._spray(k);

      const N = this.totalPoints;
      this.count = N;
      this.offset = new Float32Array(N * 3);
      this.local = new Float32Array(N * 3);
      this.opening = new Float32Array(N * 3);
      this.nrm = new Float32Array(N * 3);
      this.nrmOpen = new Float32Array(N * 3);
      this.color = new Float32Array(N * 3);
      this.material = new Uint8Array(N);
      this.item = new Int32Array(N);
      this.arrive = new Float32Array(N);

      let cursor = 0;
      for (const ch of this.chunks) {
        this.offset.set(ch.offset, cursor * 3);
        this.local.set(ch.local, cursor * 3);
        this.opening.set(ch.opening, cursor * 3);
        this.nrm.set(ch.nrm, cursor * 3);
        this.nrmOpen.set(ch.nrmOpen, cursor * 3);
        this.color.set(ch.color, cursor * 3);
        this.material.set(ch.material, cursor);
        this.item.set(ch.item, cursor);
        this.arrive.set(ch.arrive, cursor);
        cursor += ch.n;
      }
      this.chunks = null;

      const itemCount = this.kinds.length;
      this.itemCount = itemCount;
      this.kind = new Int32Array(this.kinds);
      this.delay = new Float32Array(this.delays);
      this.heading = new Float32Array(itemCount * 3);
      for (let i = 0; i < itemCount; i++) {
        this.heading[i * 3] = this.headings[i][0];
        this.heading[i * 3 + 1] = this.headings[i][1];
        this.heading[i * 3 + 2] = this.headings[i][2];
      }
      this.phase = new Float32Array(itemCount);
      for (let i = 0; i < itemCount; i++) this.phase[i] = this.rng.uniform(0, TAU);

      this.bend = new Float32Array(N);
      for (let i = 0; i < N; i++) {
        const m = this.material[i];
        if (m === TULIP_M || m === STEM_M || m === LEAF_M || m === BLOSSOM_M) {
          const b = clamp(this.offset[i * 3 + 1] / 4.0, 0.0, 1.3);
          this.bend[i] = b * b;
        }
      }

      // Reusable state buffers
      this._grow = new Float32Array(itemCount);
      this._bloom = new Float32Array(itemCount);
      this._sway = new Float32Array(itemCount * 3);
      this._entry = new Float32Array(itemCount * 3);
    }

    _item(kind, delay = 0.0, end = [0, 1, 0]) {
      this.headings.push(norm3(end));
      this.kinds.push(kind);
      this.delays.push(delay);
    }

    _add(n, offsetArr, localArr, nrmArr, colorArr, material, openedArr, nrmOpenArr, arriveArr, keepArr) {
      let count = n;
      if (keepArr) {
        count = 0;
        for (let i = 0; i < n; i++) if (keepArr[i]) count++;
      }
      if (count === 0) return;

      const offset = new Float32Array(count * 3);
      const local = new Float32Array(count * 3);
      const opening = new Float32Array(count * 3);
      const nrm = new Float32Array(count * 3);
      const nrmOpen = new Float32Array(count * 3);
      const color = new Float32Array(count * 3);
      const mat = new Uint8Array(count);
      const item = new Int32Array(count);
      const arrive = new Float32Array(count);

      const itemId = this.kinds.length - 1;
      const offIsVec = offsetArr.length === 3;
      const locIsVec = localArr.length === 3;
      const colIsVec = colorArr.length === 3;
      const arrIsNum = typeof arriveArr === "number";

      let out = 0;
      for (let i = 0; i < n; i++) {
        if (keepArr && !keepArr[i]) continue;
        const o3 = out * 3, i3 = i * 3;
        if (offIsVec) {
          offset[o3] = offsetArr[0];
          offset[o3 + 1] = offsetArr[1];
          offset[o3 + 2] = offsetArr[2];
        } else {
          offset[o3] = offsetArr[i3];
          offset[o3 + 1] = offsetArr[i3 + 1];
          offset[o3 + 2] = offsetArr[i3 + 2];
        }
        if (locIsVec) {
          local[o3] = localArr[0];
          local[o3 + 1] = localArr[1];
          local[o3 + 2] = localArr[2];
        } else {
          local[o3] = localArr[i3];
          local[o3 + 1] = localArr[i3 + 1];
          local[o3 + 2] = localArr[i3 + 2];
        }
        if (openedArr) {
          opening[o3] = openedArr[i3] - local[o3];
          opening[o3 + 1] = openedArr[i3 + 1] - local[o3 + 1];
          opening[o3 + 2] = openedArr[i3 + 2] - local[o3 + 2];
        }
        nrm[o3] = nrmArr[i3];
        nrm[o3 + 1] = nrmArr[i3 + 1];
        nrm[o3 + 2] = nrmArr[i3 + 2];
        if (nrmOpenArr) {
          nrmOpen[o3] = nrmOpenArr[i3];
          nrmOpen[o3 + 1] = nrmOpenArr[i3 + 1];
          nrmOpen[o3 + 2] = nrmOpenArr[i3 + 2];
        } else {
          nrmOpen[o3] = nrm[o3];
          nrmOpen[o3 + 1] = nrm[o3 + 1];
          nrmOpen[o3 + 2] = nrm[o3 + 2];
        }
        if (colIsVec) {
          color[o3] = colorArr[0];
          color[o3 + 1] = colorArr[1];
          color[o3 + 2] = colorArr[2];
        } else {
          color[o3] = colorArr[i3];
          color[o3 + 1] = colorArr[i3 + 1];
          color[o3 + 2] = colorArr[i3 + 2];
        }
        mat[out] = material;
        item[out] = itemId;
        arrive[out] = arrIsNum ? arriveArr : arriveArr[i];
        out++;
      }

      this.chunks.push({ n: count, offset, local, opening, nrm, nrmOpen, color, material: mat, item, arrive });
      this.totalPoints += count;
    }

    _paper() {
      this._item(PAPER_M);
      const layers = [[5, 0.5], [7, 0.1]];
      const tmp = [0, 0, 0];
      for (let layer = 0; layer < layers.length; layer++) {
        const [corners, turn] = layers[layer];
        const C = Math.floor((TAU * 2.6) / this.spacing);
        const R = Math.floor(5.8 / this.spacing);
        const aArr = linspace(-Math.PI, Math.PI, C, false);
        const sArr = linspace(0, 1, R, true);
        const grid = new Float32Array(R * C * 3);
        const color = new Float32Array(R * C * 3);
        const arrive = new Float32Array(R * C);
        const keep = new Uint8Array(R * C);

        for (let r = 0; r < R; r++) {
          const s = sArr[r];
          const lipS = smoothstep(0.80, 1.0, s);
          const rimS = 0.8 * smoothstep(0.975, 0.99, s);
          for (let c = 0; c < C; c++) {
            const a = aArr[c];
            const side = Math.abs(a) / Math.PI;
            let m = ((a / TAU) * corners + turn) % 1.0;
            if (m < 0) m += 1.0;
            const wedge = Math.abs(m * 2 - 1);
            const limit = 0.35 + 0.50 * smoothstep(0.0, 0.55, side) + 0.10 * smoothstep(0.5, 1.0, side);
            const q = s * (limit + 0.12 * wedge * smoothstep(0.05, 0.3, side) - 0.05 * layer);
            const fold = Math.sin(a * 9 + 1.4 * layer) + 0.5 * Math.sin(a * 16 + 2.0);
            const lip = lipS * (1.0 - smoothstep(0.35, 0.75, side));
            let rad = 0.30 + 2.35 * Math.pow(q, 0.80) + 0.10 * layer * smoothstep(0.1, 0.5, q) + 0.14 * lip;
            rad += 0.055 * fold * smoothstep(0.0, 0.2, q) * (1 - 0.6 * q);
            const y = 5.0 * q - 0.16 * lip * lip;
            const idx = r * C + c;
            const i3 = idx * 3;
            grid[i3] = rad * Math.sin(a);
            grid[i3 + 1] = y;
            grid[i3 + 2] = rad * Math.cos(a);
            const tone = clamp(0.66 + 0.16 * fold * (1 - 0.6 * q) + 0.10 * s - 0.35 * Math.exp(-((q / 0.07) ** 2)), 0, 1);
            mix3(PAPER_DARK, PAPER_LIGHT, tone, tmp);
            color[i3] = tmp[0] + (255 - tmp[0]) * rimS;
            color[i3 + 1] = tmp[1] + (244 - tmp[1]) * rimS;
            color[i3 + 2] = tmp[2] + (216 - tmp[2]) * rimS;
            arrive[idx] = 0.15 + 0.85 * q;
            const hidden = layer === 1 && side > 0.62 && s < 0.80;
            keep[idx] = hidden ? 0 : 1;
          }
        }
        this._add(R * C, grid, [0, 0, 0], sheetNormals(grid, R, C), color, PAPER_M, null, null, arrive, keep);
      }

      // Lower skirt under ribbon knot
      const C = Math.floor((TAU * 1.4) / this.spacing);
      const R = Math.floor(2.5 / this.spacing);
      const aArr = linspace(0, TAU, C, false);
      const sArr = linspace(0, 1, R, true);
      const grid = new Float32Array(R * C * 3);
      const color = new Float32Array(R * C * 3);
      const arrive = new Float32Array(R * C);
      const keep = new Uint8Array(R * C);
      for (let r = 0; r < R; r++) {
        const s = sArr[r];
        const baseR = 0.30 + 0.72 * Math.sin((Math.PI / 2) * Math.pow(s, 0.8));
        for (let c = 0; c < C; c++) {
          const a = aArr[c];
          const fold = Math.sin(a * 7) + 0.5 * Math.sin(a * 12 + 1.0);
          const rad = baseR * (1 + 0.10 * fold * (1 - 0.4 * s));
          const idx = r * C + c;
          const i3 = idx * 3;
          grid[i3] = rad * Math.sin(a);
          grid[i3 + 1] = -1.75 * s + 0.05 * fold * s;
          grid[i3 + 2] = rad * Math.cos(a);
          const tone = clamp(0.55 + 0.26 * fold + 0.15 * s, 0, 1);
          mix3(PAPER_DARK, PAPER_LIGHT, tone, tmp);
          color[i3] = tmp[0];
          color[i3 + 1] = tmp[1];
          color[i3 + 2] = tmp[2];
          arrive[idx] = 0.45 * s;
          keep[idx] = Math.cos(a) > -0.55 ? 1 : 0;
        }
      }
      this._add(R * C, grid, [0, 0, 0], sheetNormals(grid, R, C), color, PAPER_M, null, null, arrive, keep);
    }

    _ribbon() {
      this._item(RIBBON_M);
      const tmp = [0, 0, 0];
      const C = Math.floor((TAU * 0.5) / this.spacing);
      const R = Math.max(6, Math.floor(0.30 / this.spacing));
      const aArr = linspace(0, TAU, C, false);
      const hArr = linspace(-1, 1, R, true);
      const band = new Float32Array(R * C * 3);
      const color = new Float32Array(R * C * 3);
      const arrive = new Float32Array(R * C);
      for (let r = 0; r < R; r++) {
        const h = hArr[r];
        const tone = 0.6 + 0.3 * Math.cos(h * 7);
        mix3(RIBBON_DARK, RIBBON_LIGHT, tone, tmp);
        for (let c = 0; c < C; c++) {
          const a = aArr[c];
          const idx = r * C + c;
          const i3 = idx * 3;
          band[i3] = 0.40 * Math.sin(a);
          band[i3 + 1] = 0.13 * h;
          band[i3 + 2] = 0.40 * Math.cos(a);
          color[i3] = tmp[0];
          color[i3 + 1] = tmp[1];
          color[i3 + 2] = tmp[2];
          let mod = (a - Math.PI) % TAU;
          if (mod < 0) mod += TAU;
          arrive[idx] = 0.30 * Math.abs(mod / Math.PI - 1.0);
        }
      }
      this._add(R * C, [0, 0, 0], band, sheetNormals(band, R, C), color, RIBBON_M, null, null, arrive, null);

      const front = [0.0, 0.02, 0.46];
      for (const sign of [-1, 1]) {
        const loop = bezier([[0, 0, 0], [sign * 1.25, 0.95, 0.20], [sign * 1.75, -0.70, 0.34], [0, 0, 0.10]], 80);
        const tail = bezier([[0, 0, 0.05], [sign * 0.35, -0.50, 0.42], [sign * 0.50, -1.15, 0.75], [sign * 1.05, -2.05, 0.80]], 60);
        for (const [path, width] of [[loop, 0.14], [tail, 0.15]]) {
          const n = Math.floor((pathLength(path) / this.spacing) * 1.2);
          const tArr = linspace(0, 1, n, true);
          const center = resample(path, n);
          const grad = gradient1D(center);
          const V = Math.max(7, Math.floor((2 * width / this.spacing) * 1.2));
          const vArr = linspace(-1, 1, V, true);
          const grid = new Float32Array(n * V * 3);
          const col = new Float32Array(n * V * 3);
          const arr = new Float32Array(n * V);
          for (let i = 0; i < n; i++) {
            const gi = i * 3;
            const flat = norm3(cross3([grad[gi], grad[gi + 1], grad[gi + 2]], [0, 0, 1]));
            const across = norm3([0.8 * flat[0], 0.8 * flat[1], 0.8 * flat[2] + 0.5]);
            const t = tArr[i];
            const w = width * (0.35 + 0.65 * smoothstep(0, 0.2, t));
            const cx = front[0] + center[gi];
            const cy = front[1] + center[gi + 1];
            const cz = front[2] + center[gi + 2];
            const baseTone = 0.55 + 0.35 * Math.sin(9 * t + sign);
            const ar = 0.32 + 0.68 * t;
            for (let j = 0; j < V; j++) {
              const v = vArr[j];
              const idx = i * V + j;
              const o3 = idx * 3;
              grid[o3] = cx + across[0] * w * v;
              grid[o3 + 1] = cy + across[1] * w * v;
              grid[o3 + 2] = cz + across[2] * w * v;
              const tone = clamp(baseTone + 0.25 * Math.pow(Math.abs(v), 4), 0, 1);
              mix3(RIBBON_DARK, RIBBON_LIGHT, tone, tmp);
              col[o3] = tmp[0];
              col[o3 + 1] = tmp[1];
              col[o3 + 2] = tmp[2];
              arr[idx] = ar;
            }
          }
          this._add(n * V, [0, 0, 0], grid, sheetNormals(grid, n, V), col, RIBBON_M, null, null, arr, null);
        }
      }

      const ballN = 900;
      const bPos = new Float32Array(ballN * 3);
      const bNrm = new Float32Array(ballN * 3);
      for (let i = 0; i < ballN; i++) {
        const b = norm3([this.grain.normal(), this.grain.normal(), this.grain.normal()]);
        const o3 = i * 3;
        bNrm[o3] = b[0]; bNrm[o3 + 1] = b[1]; bNrm[o3 + 2] = b[2];
        bPos[o3] = front[0] + b[0] * 0.15;
        bPos[o3 + 1] = front[1] + b[1] * 0.14;
        bPos[o3 + 2] = front[2] + 0.08 + b[2] * 0.10;
      }
      this._add(ballN, [0, 0, 0], bPos, bNrm, RIBBON_LIGHT, RIBBON_M, null, null, 0.28, null);
    }

    _stem(endWorld, radius, color, material) {
      const end = [endWorld[0] - KNOT[0], endWorld[1] - KNOT[1], endWorld[2] - KNOT[2]];
      const path = bezier(
        [
          [0, 0, 0],
          [end[0] * 0.15, end[1] * 0.35, end[2] * 0.15],
          [end[0] * 0.75, end[1] * 0.68, end[2] * 0.75],
          end,
        ],
        40
      );
      const tb = tube(path, radius, this.spacing);
      this._add(tb.n * tb.m, tb.pos, [0, 0, 0], tb.nrm, color, material, null, null, 0.0, null);
      return path;
    }

    _tulip(k, base) {
      this._item(TULIP_M, k / (TULIPS.length - 1), [base[0] - KNOT[0], base[1] - KNOT[1], base[2] - KNOT[2]]);
      const rng = this.rng;
      const size = rng.uniform(0.88, 1.10);
      const deep = rng.uniform(0.0, 0.55);
      const loose = rng.uniform(0.35, 1.0);
      const path = this._stem(base, 0.055, STEM_COLOR, STEM_M);
      const pn = path.length / 3;
      const tip = [path[(pn - 1) * 3], path[(pn - 1) * 3 + 1], path[(pn - 1) * 3 + 2]];
      const prev = [path[(pn - 6) * 3], path[(pn - 6) * 3 + 1], path[(pn - 6) * 3 + 2]];
      const dir = norm3([tip[0] - prev[0], tip[1] - prev[1], tip[2] - prev[2]]);
      const axis = norm3([
        dir[0] + rng.uniform(-0.20, 0.20),
        dir[1] + rng.uniform(-0.20, 0.20),
        dir[2] + rng.uniform(-0.20, 0.20) + 0.12,
      ]);
      const frame = flowerFrame(axis, rng.uniform(0, TAU));
      const knots = [0.0, 0.14, 0.42, 0.75, 1.0];
      const closed = [0.04, 0.25, 0.35, 0.27, 0.08];
      const target = [0.04, 0.29, 0.43, 0.41, 0.35];
      const opened = closed.map((v, i) => v + loose * (target[i] - v));
      const polyClosed = polyfit4(knots, closed);
      const polyOpened = polyfit4(knots, opened);

      const R = Math.floor((1.25 * TULIP_HEIGHT) / this.spacing);
      const C = Math.floor(1.15 / this.spacing);
      const sArr = linspace(0, 1, R, true);
      const uArr = linspace(-1, 1, C, true);
      const outline = new Float64Array(R);
      const rClosed = new Float64Array(R);
      const rOpened = new Float64Array(R);
      for (let r = 0; r < R; r++) {
        const s = sArr[r];
        outline[r] = Math.pow(Math.sin(Math.PI * (0.15 + 0.62 * s)), 0.65) * Math.pow(1 - Math.pow(s, 6), 0.55);
        rClosed[r] = polyval4(polyClosed, s) * TULIP_WIDTH;
        rOpened[r] = polyval4(polyOpened, s) * TULIP_WIDTH;
      }

      const rad62 = (62 * Math.PI) / 180;
      const tmp = [0, 0, 0];

      for (let petal = 0; petal < 6; petal++) {
        const outer = petal % 2 === 0;
        const turn = rng.uniform(-0.10, 0.10);
        const tall = rng.uniform(0.93, 1.06);
        const lean = rng.uniform(-0.03, 0.05);
        const wave = rng.uniform(0, TAU);
        const gClosed = new Float32Array(R * C * 3);
        const gOpened = new Float32Array(R * C * 3);
        const color = new Float32Array(R * C * 3);

        const dews = [];
        if (outer) {
          for (let d = 0; d < DEW_PER_PETAL; d++) {
            dews.push([rng.uniform(0.25, 0.85), rng.uniform(-0.7, 0.7), rng.uniform(0.026, 0.040)]);
          }
        }

        const baseAng = (TAU * petal) / 6 + turn;
        const outerScale = outer ? 1.07 : 0.90;
        const outerH = outer ? 1.0 : 1.04;

        for (let r = 0; r < R; r++) {
          const s = sArr[r];
          const sinPiS = Math.sin(Math.PI * s);
          const s2 = s * s, s5 = s2 * s2 * s, s6 = s5 * s;
          const outR = outline[r];
          const rc0 = rClosed[r], ro0 = rOpened[r];
          const flameS = 0.55 + 0.45 * smoothstep(1.0, 0.6, s);
          const heartS = smoothstep(0.98, 0.40, s);
          const heartDen = 0.48 - 0.22 * s;
          const ribS = 0.35 * smoothstep(0.95, 0.5, s) * smoothstep(0.1, 0.3, s);
          const baseS = 0.85 * smoothstep(0.22, 0.02, s);
          const innerS = smoothstep(0.98, 0.70, s);
          const borderBase = 0.70 + 0.07 * Math.sin(17 * s + wave) - 0.30 * smoothstep(0.55, 1.0, s);

          for (let c = 0; c < C; c++) {
            const u = uArr[c];
            const au = Math.abs(u);
            const u2 = u * u;
            const ang = baseAng + rad62 * outR * u;
            const cosAng = Math.cos(ang), sinAng = Math.sin(ang);
            const uFactor = outerScale + 0.060 * u - 0.07 * u2;
            const ridge = (0.020 * Math.exp(-((u / 0.10) ** 2)) + 0.010 * Math.cos(u * 11)) * sinPiS;
            const tipWave = 0.012 * Math.sin(5 * u + wave) * au;

            const radC = rc0 * uFactor + ridge + tipWave * s5;
            const hC = TULIP_HEIGHT * tall * s * outerH;
            const pC = applyFrame(radC * cosAng, hC, radC * sinAng, size, frame);

            const radO = ro0 * uFactor + lean * loose * s2 + ridge + (tipWave + 0.05 * loose * (1 - u2)) * s5;
            const hO = hC - 0.035 * loose * s6;
            const pO = applyFrame(radO * cosAng, hO, radO * sinAng, size, frame);

            const idx = (r * C + c) * 3;
            gClosed[idx] = pC[0]; gClosed[idx + 1] = pC[1]; gClosed[idx + 2] = pC[2];
            gOpened[idx] = pO[0]; gOpened[idx + 1] = pO[1]; gOpened[idx + 2] = pO[2];

            const signU = u > 0 ? 1 : u < 0 ? -1 : 0;
            const border = borderBase + 0.05 * Math.sin(31 * s + 2 * wave * signU);
            const flame = smoothstep(border + 0.20, border - 0.22, au);
            mix3(PETAL_PALE, PETAL_PINK, flame * flameS, tmp);
            const heart = Math.exp(-((u / heartDen) ** 2)) * heartS;
            mix3(tmp, PETAL_DEEP, clamp(0.72 * heart + deep * 0.45 * flame, 0, 1), tmp);
            const vein = Math.pow(0.5 + 0.5 * Math.cos(u * 14 * (1 - 0.2 * s) + 0.5 * Math.sin(5 * s + wave)), 3);
            mix3(tmp, PETAL_DEEP, 0.30 * vein * flame, tmp);
            mix3(tmp, PETAL_PALE, ribS * Math.exp(-((u / 0.07) ** 2)), tmp);
            mix3(tmp, PETAL_BASE, baseS, tmp);
            if (!outer) {
              const dim = 0.92 - 0.34 * smoothstep(0.35, 0.95, au) * innerS;
              tmp[0] *= dim; tmp[1] *= dim; tmp[2] *= dim;
            }
            for (let d = 0; d < dews.length; d++) {
              const [ds0, du0, drop] = dews[d];
              const ds = (s - ds0) * TULIP_HEIGHT;
              const du = (u - du0) * 0.42;
              const sh = 1.0 - 0.30 * Math.exp(-(((ds + 0.9 * drop) ** 2 + du * du) / (drop * drop)));
              tmp[0] *= sh; tmp[1] *= sh; tmp[2] *= sh;
              const hi = 0.92 * Math.exp(-((ds * ds + du * du) / ((0.75 * drop) ** 2)));
              tmp[0] += (255 - tmp[0]) * hi;
              tmp[1] += (255 - tmp[1]) * hi;
              tmp[2] += (255 - tmp[2]) * hi;
            }
            color[idx] = tmp[0]; color[idx + 1] = tmp[1]; color[idx + 2] = tmp[2];
          }
        }
        this._add(
          R * C,
          tip,
          gClosed,
          sheetNormals(gClosed, R, C),
          color,
          TULIP_M,
          gOpened,
          sheetNormals(gOpened, R, C),
          0.0,
          null
        );
      }

      // 6 stamens + 1 central pistil
      for (let j = 0; j < 7; j++) {
        const sc = j === 6 ? 0.0 : 0.13;
        const ox = Math.cos((TAU * j) / 6) * sc;
        const oz = Math.sin((TAU * j) / 6) * sc;
        const tall = j === 6 ? 0.46 : 0.50;
        const p0 = applyFrame(ox * 0.4, 0, oz * 0.4, size, frame);
        const p1 = applyFrame(ox, tall * 0.5, oz, size, frame);
        const p2 = applyFrame(ox * 1.15, tall, oz * 1.15, size, frame);
        const line = new Float64Array([p0[0], p0[1], p0[2], p1[0], p1[1], p1[2], p2[0], p2[1], p2[2]]);
        const tb = tube(line, j === 6 ? [0.05, 0.05, 0.07] : [0.014, 0.018, 0.036], this.spacing);
        const col = new Float32Array(tb.n * tb.m * 3);
        for (let r = 0; r < tb.n; r++) {
          const frac = tb.n > 1 ? r / (tb.n - 1) : 0;
          const c = j === 6 ? PISTIL_COLOR : frac > 0.45 ? ANTHER_COLOR : PISTIL_COLOR;
          for (let m = 0; m < tb.m; m++) {
            const o3 = (r * tb.m + m) * 3;
            col[o3] = c[0]; col[o3 + 1] = c[1]; col[o3 + 2] = c[2];
          }
        }
        this._add(tb.n * tb.m, tip, tb.pos, tb.nrm, col, STEM_M, null, null, 0.0, null);
      }
    }

    _leaf(k) {
      const rng = this.rng;
      const azimuth = TAU * k * 0.618;
      const reach = rng.uniform(0.7, 1.75);
      const x = reach * Math.sin(azimuth);
      const z = reach * Math.cos(azimuth) * 0.8;
      const end = [x - KNOT[0], domeHeight(x, z) - rng.uniform(0.0, 0.55) - KNOT[1], z - KNOT[2]];
      this._item(LEAF_M, k / LEAF_COUNT, end);
      const R = Math.floor(5.0 / this.spacing);
      const path = resample(
        bezier([[0, 0, 0], [end[0] * 0.2, end[1] * 0.35, end[2] * 0.2], [end[0] * 0.6, end[1] * 0.75, end[2] * 0.6], end], 60),
        R
      );
      const C = Math.floor(0.55 / this.spacing);
      const tArr = linspace(0, 1, R, true);
      const vArr = linspace(-1, 1, C, true);
      const out = norm3([x + 1e-6, 1e-6, z + 1e-6]);
      const cr = cross3([0, 1, 0], out);
      const twist = rng.uniform(-0.5, 0.5);
      const side = norm3([cr[0] + twist * out[0], cr[1] + twist * out[1], cr[2] + twist * out[2]]);
      const maxW = rng.uniform(0.17, 0.25);

      const grid = new Float32Array(R * C * 3);
      const col = new Float32Array(R * C * 3);
      const tmp = [0, 0, 0];
      for (let r = 0; r < R; r++) {
        const t = tArr[r];
        const w = maxW * Math.pow(Math.sin(Math.PI * Math.pow(clamp(t, 0, 1), 1.5)), 0.8);
        const px = path[r * 3], py = path[r * 3 + 1], pz = path[r * 3 + 2];
        for (let c = 0; c < C; c++) {
          const v = vArr[c];
          const o3 = (r * C + c) * 3;
          const cup = 0.10 * v * v;
          grid[o3] = px + side[0] * w * v + out[0] * cup;
          grid[o3 + 1] = py + side[1] * w * v + out[1] * cup;
          grid[o3 + 2] = pz + side[2] * w * v + out[2] * cup;
          const tone = clamp(0.20 + 0.60 * t - 0.30 * Math.exp(-((v / 0.16) ** 2)) + 0.12 * Math.cos(v * 16), 0, 1);
          mix3(LEAF_DARK, LEAF_LIGHT, tone, tmp);
          col[o3] = tmp[0]; col[o3 + 1] = tmp[1]; col[o3 + 2] = tmp[2];
        }
      }
      this._add(R * C, grid, [0, 0, 0], sheetNormals(grid, R, C), col, LEAF_M, null, null, 0.0, null);
    }

    _spray(k) {
      const rng = this.rng;
      const azimuth = TAU * k * 0.618;
      const reach = 1.85 * Math.sqrt((k + 0.5) / SPRAY_COUNT);
      const ca = Math.cos(azimuth);
      let x = reach * Math.sin(azimuth);
      const z = reach * ca * (ca > 0 ? 0.55 : 0.85);
      if (z > 0) x *= 0.82;
      const lift = z < -0.3 ? 0.75 + 0.35 * rng.random() : 0.30 * rng.random() + 0.42;
      const endWorld = [x, domeHeight(x, z) + lift, z];
      this._item(BLOSSOM_M, k / SPRAY_COUNT, [endWorld[0] - KNOT[0], endWorld[1] - KNOT[1], endWorld[2] - KNOT[2]]);
      const path = this._stem(endWorld, 0.014, TWIG_COLOR, STEM_M);
      const pn = path.length / 3;
      const baseCol = BLOSSOM_COLORS[rng.integers(0, BLOSSOM_COLORS.length)];
      const ballN = Math.max(30, Math.floor(0.10 / (this.spacing * this.spacing)));
      const ball = new Float32Array(ballN * 3);
      for (let i = 0; i < ballN; i++) {
        const b = norm3([this.grain.normal(), this.grain.normal(), this.grain.normal()]);
        ball[i * 3] = b[0]; ball[i * 3 + 1] = b[1]; ball[i * 3 + 2] = b[2];
      }
      const twigSteps = Math.max(4, Math.floor(0.5 / this.spacing));
      const twigNrm = new Float32Array(twigSteps * 3);
      for (let i = 0; i < twigSteps; i++) {
        twigNrm[i * 3] = 0.0; twigNrm[i * 3 + 1] = 0.5; twigNrm[i * 3 + 2] = 0.8;
      }
      const twigCol = [TWIG_COLOR[0] * 0.9, TWIG_COLOR[1] * 0.9, TWIG_COLOR[2] * 0.9];

      for (let j = 0; j < BLOSSOMS_PER_SPRAY; j++) {
        const ri = Math.floor(pn * rng.uniform(0.80, 0.99));
        const rx = path[ri * 3], ry = path[ri * 3 + 1], rz = path[ri * 3 + 2];
        const d = norm3([rng.normal(), rng.normal() + 0.9, rng.normal()]);
        const len = rng.uniform(0.16, 0.44);
        const ex = rx + d[0] * len, ey = ry + d[1] * len, ez = rz + d[2] * len;
        const twig = new Float32Array(twigSteps * 3);
        for (let s = 0; s < twigSteps; s++) {
          const f = twigSteps > 1 ? s / (twigSteps - 1) : 0;
          twig[s * 3] = rx + (ex - rx) * f;
          twig[s * 3 + 1] = ry + (ey - ry) * f;
          twig[s * 3 + 2] = rz + (ez - rz) * f;
        }
        this._add(twigSteps, twig, [0, 0, 0], twigNrm, twigCol, STEM_M, null, null, 0.0, null);
        const rad = rng.uniform(0.032, 0.054);
        const bScaled = new Float32Array(ballN * 3);
        for (let i = 0; i < ballN * 3; i++) bScaled[i] = ball[i] * rad;
        const shade = rng.uniform(0.85, 1.05);
        this._add(
          ballN,
          [ex, ey, ez],
          bScaled,
          ball,
          [baseCol[0] * shade, baseCol[1] * shade, baseCol[2] * shade],
          BLOSSOM_M,
          null,
          null,
          0.0,
          null
        );
      }
    }

    computeState(t, phase) {
      const n = this.itemCount;
      const grow = this._grow, bloom = this._bloom, sway = this._sway, entry = this._entry;
      let tulipBloomSum = 0, tulipCount = 0;

      for (let i = 0; i < n; i++) {
        const k = this.kind[i];
        let b0, b1, isPlant = false;
        if (k === PAPER_M) { b0 = PAPER_TIMES[0]; b1 = PAPER_TIMES[1]; }
        else if (k === RIBBON_M) { b0 = RIBBON_TIMES[0]; b1 = RIBBON_TIMES[1]; }
        else if (k === BLOSSOM_M) { b0 = SPRAY_TIMES[0]; b1 = SPRAY_TIMES[1]; isPlant = true; }
        else { b0 = TULIP_TIMES[0]; b1 = TULIP_TIMES[1]; isPlant = true; }

        const len = (isPlant ? ENTRY_FLIGHT : 1.0) * (b1 - b0);
        const start = b0 + this.delay[i] * (b1 - b0 - len);
        const gRaw = clamp((t - start) / len, 0.0, 1.0);
        const glide = isPlant ? Math.pow(1.0 - gRaw, 2.4) : 0.0;
        const dip = isPlant ? ENTRY_DIP * (Math.sin(Math.PI * clamp((gRaw - 0.62) / 0.38, 0, 1)) ** 2) : 0.0;
        const dist = ENTRY_DISTANCE * glide - dip;
        const i3 = i * 3;
        entry[i3] = this.heading[i3] * dist + 0.16 * glide * Math.sin(5.0 * gRaw + this.phase[i]);
        entry[i3 + 1] = this.heading[i3 + 1] * dist;
        entry[i3 + 2] = this.heading[i3 + 2] * dist;

        grow[i] = isPlant ? (gRaw > 0 ? 1.0 : 0.0) : (k === PAPER_M ? smoothstep(0, 1, gRaw) : gRaw);

        const late = BLOOM_TIMES[0] + 0.35 * this.delay[i] * (BLOOM_TIMES[1] - BLOOM_TIMES[0]);
        let bl = smoothstep(0, 1, (t - late) / (0.65 * (BLOOM_TIMES[1] - BLOOM_TIMES[0])));
        bl *= 1.0 - BREATH * (0.5 - 0.5 * Math.cos(phase + this.phase[i] * 0.3));
        bloom[i] = bl;
        if (k === TULIP_M) { tulipBloomSum += bl; tulipCount++; }

        const sw = SWAY * (1.0 - glide);
        sway[i3] = sw * Math.sin(2 * phase + this.phase[i]);
        sway[i3 + 1] = 0.0;
        sway[i3 + 2] = sw * Math.cos(phase + this.phase[i]);
      }
      return tulipCount > 0 ? tulipBloomSum / tulipCount : 0;
    }
  }

  class Petals {
    constructor() {
      const ROWS = 13, COLS = 10;
      const rng = new RNG(SEED + 3);
      const n = PETAL_COUNT;
      const sArr = linspace(0, 1, ROWS, true);
      const uArr = linspace(-1, 1, COLS, true);
      const grid = new Float32Array(ROWS * COLS * 3);
      const baseTone = new Float32Array(ROWS * COLS * 3);
      const tmp = [0, 0, 0];

      for (let r = 0; r < ROWS; r++) {
        const s = sArr[r];
        const width = 0.40 * Math.pow(Math.sin(Math.PI * (0.10 + 0.82 * s)), 0.7);
        const smS = smoothstep(0.0, 0.35, s);
        for (let c = 0; c < COLS; c++) {
          const u = uArr[c];
          const o3 = (r * COLS + c) * 3;
          grid[o3] = width * u;
          grid[o3 + 1] = 0.16 * u * u + 0.22 * (s - 0.5) * (s - 0.5);
          grid[o3 + 2] = s - 0.5;
          mix3(PETAL_BASE, PETAL_PINK, smS, tmp);
          mix3(tmp, PETAL_PALE, 0.7 * u * u, tmp);
          baseTone[o3] = tmp[0]; baseTone[o3 + 1] = tmp[1]; baseTone[o3 + 2] = tmp[2];
        }
      }
      this.shapeCount = ROWS * COLS;
      this.shape = grid;
      this.normal = sheetNormals(grid, ROWS, COLS);
      this.color = new Float32Array(n * this.shapeCount * 3);
      for (let i = 0; i < n; i++) {
        const shade = rng.uniform(0.82, 1.05);
        const base = i * this.shapeCount * 3;
        for (let k = 0; k < this.shapeCount * 3; k++) {
          this.color[base + k] = baseTone[k] * shade;
        }
      }

      this.size = new Float32Array(n);
      this.axis = new Float32Array(n * 3);
      this.angle = new Float32Array(n);
      this.drift = new Float32Array(n);
      this.spin = new Int32Array(n);
      this.around = new Float32Array(n);
      this.spread = new Float32Array(n);
      this.start = new Float32Array(n);
      this.home = new Float32Array(n);
      this.depth = new Float32Array(n);

      const perm = rng.permutation(n);
      const launchBase = linspace(0.0, 1.0 - VORTEX_FLIGHT, n, true);
      this.launch = new Float32Array(n);

      for (let i = 0; i < n; i++) {
        this.size[i] = rng.uniform(PETAL_SIZE[0], PETAL_SIZE[1]);
        const ax = norm3([rng.normal(), rng.normal(), rng.normal()]);
        this.axis[i * 3] = ax[0]; this.axis[i * 3 + 1] = ax[1]; this.axis[i * 3 + 2] = ax[2];
        this.angle[i] = rng.uniform(0, TAU);
        this.drift[i] = rng.uniform(0, TAU);
        this.spin[i] = rng.integers(2, 5);
        this.launch[i] = launchBase[perm[i]];
        this.around[i] = (TAU * (i % VORTEX_ARMS)) / VORTEX_ARMS + rng.normal(0, 0.16);
        this.spread[i] = rng.uniform(0.92, 1.14);
        this.start[i] = (i * 0.618) % 1.0;
        const side = i % 2 === 0 ? 1.0 : -1.0;
        this.home[i] = side * Math.pow(rng.uniform(0.2, 1.0), 0.6) * VIEW_WIDTH * 0.50;
        this.depth[i] = i % 4 === 0 ? 2.7 : -3.2;
      }
    }
  }

  class Scene {
    constructor(width, height, cellW, cellH) {
      this.width = width;
      this.height = height;
      this.cellW = cellW;
      this.cellH = cellH;
      this.cols = Math.ceil(width / cellW);
      this.rows = Math.ceil(height / cellH);
      this.totalCells = this.cols * this.rows;
      this.cx = width / 2;
      this.cy = height / 2;
      this.focal = (width * CAMERA_DISTANCE) / VIEW_WIDTH;

      this.bouquet = new Bouquet(Math.max(0.064, (0.97 * cellW / this.focal) * CAMERA_DISTANCE));
      this.petals = new Petals();

      // Preallocate frame buffers
      this.near = new Float32Array(this.totalCells);
      this.sumR = new Float32Array(this.totalCells);
      this.sumG = new Float32Array(this.totalCells);
      this.sumB = new Float32Array(this.totalCells);
      this.counts = new Int32Array(this.totalCells);
      this.cellMat = new Uint8Array(this.totalCells);
      this.cellColor = new Uint8Array(this.totalCells * 3);
      this.blurA = new Float32Array(this.totalCells);
      this.blurB = new Float32Array(this.totalCells);
      this.prefix = new Float64Array(Math.max(this.cols, this.rows) + 40);

      // Visibility pre-culling
      const allIds = new Int32Array(this.bouquet.count);
      for (let i = 0; i < this.bouquet.count; i++) allIds[i] = i;

      const loopMoments = [];
      for (let i = 0; i < 18; i++) loopMoments.push([1.0, (TAU * i) / 18]);
      this.visible = this._findVisible(allIds, loopMoments, 0.12);

      const introMoments = [];
      for (let i = 0; i < 24; i++) {
        const t = 0.04 + (0.96 * i) / 23;
        introMoments.push([t, (TAU * (t - 1.0) * INTRO_SECONDS) / LOOP_SECONDS]);
      }
      this.forming = this._findVisible(allIds, introMoments, 0.22);

      // Scratch arrays sized to max active points
      const maxPts = Math.max(this.visible.length, this.forming.length) + PETAL_COUNT * this.petals.shapeCount;
      this.scrX = new Float32Array(maxPts);
      this.scrY = new Float32Array(maxPts);
      this.scrZ = new Float32Array(maxPts);
      this.scrCell = new Int32Array(maxPts);
      this.scrDepth = new Float32Array(maxPts);
      this.scrId = new Int32Array(maxPts);
      this.scrOpened = new Float32Array(maxPts);
      this.scrFresh = new Float32Array(maxPts);
      this.scrLooseNrm = new Float32Array(PETAL_COUNT * this.petals.shapeCount * 3);
    }

    _viewMatrix(phase) {
      const yaw = ((TURN_ANGLE * Math.PI) / 180) * Math.sin(phase);
      const tilt = (CAMERA_TILT * Math.PI) / 180;
      return [Math.cos(yaw), Math.sin(yaw), Math.cos(tilt), Math.sin(tilt)];
    }

    _findVisible(allIds, moments, slack) {
      const b = this.bouquet;
      const seen = new Uint8Array(b.count);
      const near = this.near;
      const total = this.totalCells;
      const cols = this.cols, rows = this.rows;
      const invCW = 1 / this.cellW, invCH = 1 / this.cellH;
      const cx = this.cx, cy = this.cy, focal = this.focal;
      const kx = KNOT[0], ky = KNOT[1], kz = KNOT[2];

      const tmpCell = new Int32Array(b.count);
      const tmpDepth = new Float32Array(b.count);

      for (const [t, phase] of moments) {
        b.computeState(t, phase);
        const grow = b._grow, bloom = b._bloom, sway = b._sway, entry = b._entry;
        const [cyaw, syaw, cp, sp] = this._viewMatrix(phase);
        near.fill(Infinity);
        const isIntro = t < 1.0;

        for (let i = 0; i < b.count; i++) {
          const it = b.item[i];
          const g = grow[it];
          if (isIntro && (g <= 0.0 || b.arrive[i] > 1.25 * g)) {
            tmpCell[i] = -1;
            continue;
          }
          const i3 = i * 3;
          const isPaper = b.material[i] === PAPER_M;
          const spread = isIntro && isPaper ? 0.30 + 0.70 * g : 1.0;
          const op = bloom[it];
          const bend = b.bend[i];
          const it3 = it * 3;
          let wx = kx + b.offset[i3] * spread + b.local[i3] + b.opening[i3] * op + sway[it3] * bend;
          let wy = ky + b.offset[i3 + 1] + b.local[i3 + 1] + b.opening[i3 + 1] * op;
          let wz = kz + b.offset[i3 + 2] * spread + b.local[i3 + 2] + b.opening[i3 + 2] * op + sway[it3 + 2] * bend;
          if (isIntro) {
            wx += entry[it3];
            wy += entry[it3 + 1];
            wz += entry[it3 + 2];
          }
          const x1 = cyaw * wx + syaw * wz;
          const z1 = -syaw * wx + cyaw * wz;
          const y2 = cp * wy - sp * z1;
          const z2 = sp * wy + cp * z1;
          const depth = CAMERA_DISTANCE - z2;
          const scale = focal / depth;
          const col = Math.floor((cx + scale * x1) * invCW);
          const row = Math.floor((cy - scale * (y2 - CENTER_HEIGHT)) * invCH);
          if (col >= 0 && col < cols && row >= 0 && row < rows) {
            const cell = row * cols + col;
            tmpCell[i] = cell;
            tmpDepth[i] = depth;
            if (depth < near[cell]) near[cell] = depth;
          } else {
            tmpCell[i] = -1;
          }
        }
        for (let i = 0; i < b.count; i++) {
          const cell = tmpCell[i];
          if (cell >= 0 && tmpDepth[i] <= near[cell] + slack) seen[i] = 1;
        }
      }

      let cnt = 0;
      for (let i = 0; i < b.count; i++) if (seen[i]) cnt++;
      const out = new Int32Array(cnt);
      let k = 0;
      for (let i = 0; i < b.count; i++) if (seen[i]) out[k++] = i;
      return out;
    }

    render(phase, t) {
      const b = this.bouquet;
      const p = this.petals;
      const isIntro = t < 1.0;
      const chosen = isIntro ? this.forming : this.visible;
      const bloomMean = b.computeState(t, phase);
      const grow = b._grow, bloom = b._bloom, sway = b._sway, entry = b._entry;
      const [cyaw, syaw, cp, sp] = this._viewMatrix(phase);

      const cols = this.cols, rows = this.rows, total = this.totalCells;
      const invCW = 1 / this.cellW, invCH = 1 / this.cellH;
      const cx = this.cx, cy = this.cy, focal = this.focal;
      const kx = KNOT[0], ky = KNOT[1], kz = KNOT[2];

      const near = this.near;
      near.fill(Infinity);

      const scrX = this.scrX, scrY = this.scrY, scrZ = this.scrZ;
      const scrCell = this.scrCell, scrDepth = this.scrDepth, scrId = this.scrId;
      const scrOpened = this.scrOpened, scrFresh = this.scrFresh;

      const smIntroT = isIntro ? smoothstep(1.0, 0.85, t) : 0.0;
      let solidCount = 0;

      // 1. Project bouquet points
      for (let ci = 0; ci < chosen.length; ci++) {
        const i = chosen[ci];
        const it = b.item[i];
        const g = grow[it];
        if (isIntro && (g <= 0.0 || b.arrive[i] > 1.25 * g)) continue;
        const i3 = i * 3;
        const mat = b.material[i];
        const isPaper = mat === PAPER_M;
        const spread = isIntro && isPaper ? 0.30 + 0.70 * g : 1.0;
        const op = bloom[it];
        const bend = b.bend[i];
        const it3 = it * 3;
        let wx = kx + b.offset[i3] * spread + b.local[i3] + b.opening[i3] * op + sway[it3] * bend;
        let wy = ky + b.offset[i3 + 1] + b.local[i3 + 1] + b.opening[i3 + 1] * op;
        let wz = kz + b.offset[i3 + 2] * spread + b.local[i3 + 2] + b.opening[i3 + 2] * op + sway[it3 + 2] * bend;
        if (isIntro) {
          wx += entry[it3];
          wy += entry[it3 + 1];
          wz += entry[it3 + 2];
        }
        const x1 = cyaw * wx + syaw * wz;
        const z1 = -syaw * wx + cyaw * wz;
        const y2 = cp * wy - sp * z1;
        const z2 = sp * wy + cp * z1;
        const depth = CAMERA_DISTANCE - z2;
        const scale = focal / depth;
        const col = Math.floor((cx + scale * x1) * invCW);
        const row = Math.floor((cy - scale * (y2 - CENTER_HEIGHT)) * invCH);
        if (col < 0 || col >= cols || row < 0 || row >= rows) continue;

        const cell = row * cols + col;
        if (depth < near[cell]) near[cell] = depth;

        const k = solidCount++;
        scrX[k] = x1; scrY[k] = y2; scrZ[k] = z2;
        scrCell[k] = cell;
        scrDepth[k] = depth;
        scrId[k] = i;
        scrOpened[k] = op;
        if (isIntro) {
          if (isPaper) {
            scrFresh[k] = GROW_GLOW * Math.exp(-(1.25 * g - b.arrive[i]) / 0.07) * smoothstep(1.0, 0.8, g);
          } else if (mat === TULIP_M) {
            scrFresh[k] = GROW_GLOW * 0.75 * op * (1.0 - op) * smIntroT;
          } else {
            scrFresh[k] = 0.0;
          }
        } else {
          scrFresh[k] = 0.0;
        }
      }

      // 2. Project loose swirling / falling petals
      let totalCount = solidCount;
      const looseFresh = 0.14 * (1.0 - smoothstep(0.6, 1.0, t));
      const pCount = isIntro ? PETAL_COUNT : FALLING_PETALS;
      const tiltRad = (CAMERA_TILT * Math.PI) / 180;
      const cosTilt = Math.cos(tiltRad), sinTilt = Math.sin(tiltRad);
      const shape = p.shape, sNrm = p.normal, sCnt = p.shapeCount;
      const scrLooseNrm = this.scrLooseNrm;
      let looseIdx = 0;

      for (let pi = 0; pi < pCount; pi++) {
        let fall = (p.start[pi] + phase / TAU) % 1.0;
        if (fall < 0) fall += 1.0;
        let px = p.home[pi] + 0.40 * Math.sin(phase + p.drift[pi]) + 0.14 * Math.sin(3 * phase + p.drift[pi]);
        let py = 5.7 - 11.6 * fall;
        let pz = p.depth[pi];
        let sz = p.size[pi] * smoothstep(0.0, 0.03, fall) * smoothstep(1.0, 0.97, fall);
        let ang = p.angle[pi] + p.spin[pi] * phase;

        if (isIntro) {
          const prog = clamp((t - p.launch[pi]) / VORTEX_FLIGHT, 0.0, 1.0);
          const orbit = p.around[pi] + TAU * VORTEX_TURNS * Math.pow(prog, 0.85);
          const rad = p.spread[pi] * (1.30 + 2.30 * Math.pow(prog, 0.75));
          const h = -5.4 + 11.6 * Math.pow(prog, 1.15);
          const toward = rad * Math.cos(orbit);
          const sx = rad * Math.sin(orbit);
          const sy = h * cosTilt - toward * sinTilt;
          const szw = h * sinTilt + toward * cosTilt;
          const settle = pi < FALLING_PETALS ? smoothstep(0.50, 1.0, t) : 0.0;
          px = sx + (px - sx) * settle;
          py = sy + (py - sy) * settle;
          pz = szw + (pz - szw) * settle;
          sz = sz * settle + p.size[pi] * smoothstep(0.0, 0.08, prog) * smoothstep(1.0, 0.94, prog) * (1.0 - settle);
          if (pi < FALLING_PETALS) sz *= smoothstep(0.15, 0.9, Math.abs(2 * settle - 1));
          ang += 5.0 * prog;
        }
        sz *= 1.0 - smoothstep(0.2, -0.5, px) * smoothstep(-4.0, -4.7, py);
        if (sz <= 0.01) continue;

        const ax = p.axis[pi * 3], ay = p.axis[pi * 3 + 1], az = p.axis[pi * 3 + 2];
        const ca = Math.cos(ang), sa = Math.sin(ang), omc = 1.0 - ca;
        // Rodrigues 3x3 matrix rows
        const m00 = ca + ax * ax * omc, m01 = ax * ay * omc - az * sa, m02 = ax * az * omc + ay * sa;
        const m10 = ay * ax * omc + az * sa, m11 = ca + ay * ay * omc, m12 = ay * az * omc - ax * sa;
        const m20 = az * ax * omc - ay * sa, m21 = az * ay * omc + ax * sa, m22 = ca + az * az * omc;

        const baseColorId = pi * sCnt;
        for (let s = 0; s < sCnt; s++) {
          const s3 = s * 3;
          const vx = shape[s3], vy = shape[s3 + 1], vz = shape[s3 + 2];
          const wx = (m00 * vx + m01 * vy + m02 * vz) * sz + px;
          const wy = (m10 * vx + m11 * vy + m12 * vz) * sz + py;
          const wz = (m20 * vx + m21 * vy + m22 * vz) * sz + pz;
          const depth = CAMERA_DISTANCE - wz;
          const scale = focal / depth;
          const col = Math.floor((cx + scale * wx) * invCW);
          const row = Math.floor((cy - scale * (wy - CENTER_HEIGHT)) * invCH);
          if (col < 0 || col >= cols || row < 0 || row >= rows) continue;

          const cell = row * cols + col;
          if (depth < near[cell]) near[cell] = depth;

          const k = totalCount++;
          scrX[k] = wx; scrY[k] = wy; scrZ[k] = wz;
          scrCell[k] = cell;
          scrDepth[k] = depth;
          scrId[k] = baseColorId + s;
          scrFresh[k] = looseFresh;

          const nx = sNrm[s3], ny = sNrm[s3 + 1], nz = sNrm[s3 + 2];
          const l3 = looseIdx * 3;
          scrLooseNrm[l3] = m00 * nx + m01 * ny + m02 * nz;
          scrLooseNrm[l3 + 1] = m10 * nx + m11 * ny + m12 * nz;
          scrLooseNrm[l3 + 2] = m20 * nx + m21 * ny + m22 * nz;
          scrOpened[k] = looseIdx++;
        }
      }

      // 3. Shade front-most points and accumulate per cell
      const sumR = this.sumR, sumG = this.sumG, sumB = this.sumB, counts = this.counts, cellMat = this.cellMat;
      sumR.fill(0); sumG.fill(0); sumB.fill(0); counts.fill(0); cellMat.fill(0);

      const klx = KEY_LIGHT[0], kly = KEY_LIGHT[1], klz = KEY_LIGHT[2];
      const sunDrift = SUN_DRIFT * Math.sin(phase);
      const glowR = GLOW_COLOR[0], glowG = GLOW_COLOR[1], glowB = GLOW_COLOR[2];

      for (let k = 0; k < totalCount; k++) {
        const cell = scrCell[k];
        const depth = scrDepth[k];
        const nearest = near[cell];
        if (depth > nearest + 0.045) continue;

        const isLoose = k >= solidCount;
        const id = scrId[k];
        const mat = isLoose ? PETAL_M : b.material[id];
        if (depth === nearest) cellMat[cell] = mat;

        let nx, ny, nz, cr, cg, cb;
        if (!isLoose) {
          const i3 = id * 3;
          const op = scrOpened[k];
          const onx = b.nrm[i3] + (b.nrmOpen[i3] - b.nrm[i3]) * op;
          const ony = b.nrm[i3 + 1] + (b.nrmOpen[i3 + 1] - b.nrm[i3 + 1]) * op;
          const onz = b.nrm[i3 + 2] + (b.nrmOpen[i3 + 2] - b.nrm[i3 + 2]) * op;
          const nx1 = cyaw * onx + syaw * onz;
          const nz1 = -syaw * onx + cyaw * onz;
          nx = nx1;
          ny = cp * ony - sp * nz1;
          nz = sp * ony + cp * nz1;
          const nl = Math.max(Math.hypot(nx, ny, nz), 1e-9);
          nx /= nl; ny /= nl; nz /= nl;
          cr = b.color[i3]; cg = b.color[i3 + 1]; cb = b.color[i3 + 2];
        } else {
          const l3 = (scrOpened[k] | 0) * 3;
          nx = scrLooseNrm[l3]; ny = scrLooseNrm[l3 + 1]; nz = scrLooseNrm[l3 + 2];
          const nl = Math.max(Math.hypot(nx, ny, nz), 1e-9);
          nx /= nl; ny /= nl; nz /= nl;
          const c3 = id * 3;
          cr = p.color[c3]; cg = p.color[c3 + 1]; cb = p.color[c3 + 2];
        }

        const px = scrX[k], py = scrY[k], pz = scrZ[k];
        let vx = -px, vy = -py, vz = CAMERA_DISTANCE - pz;
        const vl = Math.max(Math.hypot(vx, vy, vz), 1e-9);
        vx /= vl; vy /= vl; vz /= vl;

        if (nx * vx + ny * vy + nz * vz < 0) {
          nx = -nx; ny = -ny; nz = -nz;
        }
        const nlDot = nx * klx + ny * kly + nz * klz;
        const diffuse = Math.max((nlDot + 0.30) / 1.30, 0.0);
        let hx = klx + vx, hy = kly + vy, hz = klz + vz;
        const hl = Math.max(Math.hypot(hx, hy, hz), 1e-9);
        const mirror = Math.max((nx * hx + ny * hy + nz * hz) / hl, 0.0);

        const shine = SHINE_TABLE[mat];
        const ambient = AMBIENT_TABLE[mat];
        const across = px * 0.80 + py * 0.60 - pz * 0.25 + sunDrift;
        const sun = smoothstep(-0.35, 0.35, Math.sin(across * 1.55 + 0.9) + 0.45);
        const through = (mat === TULIP_M || mat === PETAL_M || mat === LEAF_M) ? Math.max(-nlDot, 0.0) : 0.0;
        const light = (ambient + (1.12 - ambient) * diffuse + TRANSLUCENCY * through) * (1.0 - SUN_SHADOW * (1.0 - sun));

        const sunR = (SHADE_COLOR[0] + (SUN_COLOR[0] - SHADE_COLOR[0]) * sun) * (1 / 255);
        const sunG = (SHADE_COLOR[1] + (SUN_COLOR[1] - SHADE_COLOR[1]) * sun) * (1 / 255);
        const sunB = (SHADE_COLOR[2] + (SUN_COLOR[2] - SHADE_COLOR[2]) * sun) * (1 / 255);

        const m2 = mirror * mirror;
        const m4 = m2 * m2;
        const m8 = m4 * m4;
        const spec = 255.0 * shine * sun * (m8 * m8 * m4);
        const fr = scrFresh[k];

        sumR[cell] += cr * light * sunR + spec + glowR * fr;
        sumG[cell] += cg * light * sunG + spec + glowG * fr;
        sumB[cell] += cb * light * sunB + spec + glowB * fr;
        counts[cell]++;
      }

      // 4. Contact occlusion + depth outline
      const blurA = this.blurA, blurB = this.blurB;
      const maxDepth = CAMERA_DISTANCE + 3.0;
      for (let idx = 0; idx < total; idx++) {
        const d = near[idx];
        const isSolid = Number.isFinite(d) && cellMat[idx] !== PETAL_M;
        blurA[idx] = isSolid ? Math.min(d, maxDepth) : maxDepth;
      }

      const radX = Math.max(2, Math.round((0.16 / VIEW_WIDTH) * cols));
      const radY = Math.max(1, Math.round((radX * this.cellW) / this.cellH));
      this._boxBlurX(blurA, blurB, rows, cols, radX);
      this._boxBlurY(blurB, blurA, rows, cols, radY);

      const introGain = BRIGHTNESS * (0.55 + 0.45 * smoothstep(0.0, 0.7, t));
      const outColor = this.cellColor;

      for (let r = 0; r < rows; r++) {
        const rowOff = r * cols;
        for (let c = 0; c < cols; c++) {
          const idx = rowOff + c;
          const cnt = counts[idx];
          const o3 = idx * 3;
          if (cnt === 0) {
            outColor[o3] = 0; outColor[o3 + 1] = 0; outColor[o3 + 2] = 0;
            continue;
          }
          const isLoose = cellMat[idx] === PETAL_M;
          let contact = 1.0;
          if (!isLoose) {
            const d = near[idx];
            const dUp = r > 0 && cellMat[idx - cols] !== PETAL_M && Number.isFinite(near[idx - cols]) ? near[idx - cols] : 99.0;
            const dDn = r < rows - 1 && cellMat[idx + cols] !== PETAL_M && Number.isFinite(near[idx + cols]) ? near[idx + cols] : 99.0;
            const dLt = c > 0 && cellMat[idx - 1] !== PETAL_M && Number.isFinite(near[idx - 1]) ? near[idx - 1] : 99.0;
            const dRt = c < cols - 1 && cellMat[idx + 1] !== PETAL_M && Number.isFinite(near[idx + 1]) ? near[idx + 1] : 99.0;
            const closest = Math.min(dUp, dDn, dLt, dRt);
            const depthVal = Math.min(d, maxDepth);
            const soft = 1.0 - OCCLUSION * smoothstep(0.02, 0.85, depthVal - blurA[idx]);
            contact = soft * (1.0 - OUTLINE * smoothstep(0.06, 0.35, d - closest));
          }
          const gain = (contact * introGain) / cnt;
          let cr = sumR[idx] * gain;
          let cg = sumG[idx] * gain;
          let cb = sumB[idx] * gain;
          const peak = Math.max(cr, cg, cb, 255.0);
          if (peak > 255.0) {
            const inv = 255.0 / peak;
            cr *= inv; cg *= inv; cb *= inv;
          }
          outColor[o3] = cr < 0 ? 0 : cr > 255 ? 255 : cr;
          outColor[o3 + 1] = cg < 0 ? 0 : cg > 255 ? 255 : cg;
          outColor[o3 + 2] = cb < 0 ? 0 : cb > 255 ? 255 : cb;
        }
      }

      return bloomMean;
    }

    _boxBlurX(src, dst, rows, cols, radius) {
      const span = 2 * radius + 1;
      const inv = 1.0 / span;
      const pref = this.prefix;
      for (let r = 0; r < rows; r++) {
        const off = r * cols;
        pref[0] = 0;
        const leftVal = src[off], rightVal = src[off + cols - 1];
        for (let k = 0; k < radius; k++) pref[k + 1] = pref[k] + leftVal;
        for (let c = 0; c < cols; c++) pref[radius + c + 1] = pref[radius + c] + src[off + c];
        for (let k = 0; k < radius; k++) pref[radius + cols + k + 1] = pref[radius + cols + k] + rightVal;
        for (let c = 0; c < cols; c++) {
          dst[off + c] = (pref[c + span] - pref[c]) * inv;
        }
      }
    }

    _boxBlurY(src, dst, rows, cols, radius) {
      const span = 2 * radius + 1;
      const inv = 1.0 / span;
      const pref = this.prefix;
      for (let c = 0; c < cols; c++) {
        pref[0] = 0;
        const topVal = src[c], botVal = src[(rows - 1) * cols + c];
        for (let k = 0; k < radius; k++) pref[k + 1] = pref[k] + topVal;
        for (let r = 0; r < rows; r++) pref[radius + r + 1] = pref[radius + r] + src[r * cols + c];
        for (let k = 0; k < radius; k++) pref[radius + rows + k + 1] = pref[radius + rows + k] + botVal;
        for (let r = 0; r < rows; r++) {
          dst[r * cols + c] = (pref[r + span] - pref[r]) * inv;
        }
      }
    }
  }

  class Painter {
    constructor(canvas, width, height) {
      this.canvas = canvas;
      this.width = width;
      this.height = height;
      canvas.width = width;
      canvas.height = height;
      this.ctx = canvas.getContext("2d", { alpha: false, willReadFrequently: true });
      this.cellW = 5;
      this.cellH = 5;
      this.scene = new Scene(width, height, this.cellW, this.cellH);
      this._buildAtlas();

      this.imgData = this.ctx.createImageData(width, height);
      this.pixels = this.imgData.data;

      // Low-res ray field matching original 108 x 120 ratio
      this.rayW = 96;
      this.rayH = 108;
      this.rayCanvas = document.createElement("canvas");
      this.rayCanvas.width = this.rayW;
      this.rayCanvas.height = this.rayH;
      this.rayCtx = this.rayCanvas.getContext("2d", { alpha: false });
      this.rayImg = this.rayCtx.createImageData(this.rayW, this.rayH);

      const rng = new RNG(SEED + 1);
      const totalRay = this.rayW * this.rayH;
      this.rayAngle = new Float32Array(totalRay);
      this.rayFade = new Float32Array(totalRay);
      this.rayHalo = new Float32Array(totalRay);
      this.rayGrain = new Float32Array(totalRay);
      this.rayEdge = new Float32Array(totalRay);

      const aspect = height / width;
      for (let ry = 0; ry < this.rayH; ry++) {
        const yFrac = ry / (this.rayH - 1);
        const y = yFrac * aspect;
        const bottomFade = smoothstep(1.0, 0.84, yFrac);
        for (let rx = 0; rx < this.rayW; rx++) {
          const x = rx / (this.rayW - 1);
          const idx = ry * this.rayW + rx;
          this.rayAngle[idx] = Math.atan2(y + 0.20, x + 0.25);
          this.rayFade[idx] = smoothstep(2.0, 0.25, Math.hypot(x + 0.25, y + 0.20));
          this.rayHalo[idx] = Math.exp(-(((x - 0.5) ** 2) / 0.16 + ((y - 0.52 * aspect) ** 2) / 0.26));
          this.rayGrain[idx] = rng.random();
          this.rayEdge[idx] = bottomFade;
        }
      }

      // Dust particles
      this.dust = [];
      const glyphs = [".", "+", "*"];
      for (let i = 0; i < DUST_COUNT; i++) {
        const x = rng.random(), y = rng.random(), off = rng.random(), gl = rng.random();
        const spd = rng.integers(1, 3);
        this.dust.push({ x, y, off, gl, spd, ch: glyphs[Math.min(2, Math.floor(gl * 3))] });
      }
    }

    _buildAtlas() {
      const charSet = new Set();
      for (const group of TOKENS) {
        for (const t of group) {
          for (const ch of t) charSet.add(ch);
        }
      }
      const chars = Array.from(charSet).sort();
      this.blankIdx = chars.indexOf(" ");
      const cw = this.cellW, ch = this.cellH;
      this.atlas = new Uint8Array(chars.length * cw * ch);

      const off = document.createElement("canvas");
      off.width = cw;
      off.height = ch;
      const octx = off.getContext("2d", { willReadFrequently: true });
      octx.font = `bold ${ch + 1}px "JetBrains Mono", Consolas, "Courier New", monospace`;
      octx.textAlign = "center";
      octx.textBaseline = "middle";

      for (let i = 0; i < chars.length; i++) {
        octx.fillStyle = "#000000";
        octx.fillRect(0, 0, cw, ch);
        octx.fillStyle = "#ffffff";
        octx.fillText(chars[i], cw * 0.5, ch * 0.54);
        const data = octx.getImageData(0, 0, cw, ch).data;
        const base = i * cw * ch;
        for (let p = 0; p < cw * ch; p++) {
          const ink = data[p * 4] / 255.0;
          this.atlas[base + p] = Math.round(255 * (CELL_FILL + (1 - CELL_FILL) * ink));
        }
      }

      const flat = [];
      for (const group of TOKENS) for (const t of group) flat.push(t);
      this.tokenLen = new Int32Array(flat.length);
      this.tokens = [];
      for (let i = 0; i < flat.length; i++) {
        this.tokenLen[i] = flat[i].length;
        const arr = new Int32Array(flat[i].length);
        for (let j = 0; j < flat[i].length; j++) arr[j] = chars.indexOf(flat[i][j]);
        this.tokens.push(arr);
      }
    }

    draw(seconds) {
      const phase = (TAU * (seconds - INTRO_SECONDS)) / LOOP_SECONDS;
      const t = Math.min(INTRO_SECONDS > 0 ? seconds / INTRO_SECONDS : 1.0, 1.0);
      this.scene.render(phase, t);

      // 1. Render golden diagonal sunbeams at low res, then smooth-scale onto canvas
      const rayData = this.rayImg.data;
      const rayGain = RAY_LIGHT * smoothstep(0.15, 0.95, t);
      const s1 = 0.9 * Math.sin(phase);
      const s2 = 1.3 * Math.sin(phase + 1.0);
      const totalRay = this.rayW * this.rayH;
      for (let i = 0; i < totalRay; i++) {
        const ang = this.rayAngle[i];
        const shafts = clamp(0.5 + 0.28 * Math.sin(ang * 23 + s1) + 0.22 * Math.sin(ang * 41 - s2), 0, 1);
        const beams = shafts * shafts * this.rayFade[i];
        const glow = rayGain * (0.75 * beams + 0.55 * this.rayHalo[i]) * this.rayEdge[i];
        const gr = this.rayGrain[i] * this.rayEdge[i];
        const bgScale = this.rayEdge[i];
        const o4 = i * 4;
        rayData[o4] = Math.min(255, Math.max(glow * RAY_COLOR[0], BACKGROUND[0] * bgScale) + gr);
        rayData[o4 + 1] = Math.min(255, Math.max(glow * RAY_COLOR[1], BACKGROUND[1] * bgScale) + gr);
        rayData[o4 + 2] = Math.min(255, Math.max(glow * RAY_COLOR[2], BACKGROUND[2] * bgScale) + gr);
        rayData[o4 + 3] = 255;
      }
      this.rayCtx.putImageData(this.rayImg, 0, 0);
      this.ctx.imageSmoothingEnabled = true;
      this.ctx.drawImage(this.rayCanvas, 0, 0, this.width, this.height);

      // 2. Composite ASCII character cells with BLEND_RGB_MAX directly on pixel buffer
      const frame = this.ctx.getImageData(0, 0, this.width, this.height);
      const px = frame.data;
      const cols = this.scene.cols, rows = this.scene.rows;
      const cw = this.cellW, ch = this.cellH;
      const W = this.width, H = this.height;
      const cellCol = this.scene.cellColor;
      const cellMat = this.scene.cellMat;
      const atlas = this.atlas;
      const tokens = this.tokens;
      const tokenLen = this.tokenLen;

      for (let r = 0; r < rows; r++) {
        const py0 = r * ch;
        const maxY = Math.min(ch, H - py0);
        const rowOff = r * cols;
        for (let c = 0; c < cols; c++) {
          const idx = rowOff + c;
          const c3 = idx * 3;
          const cr = cellCol[c3], cg = cellCol[c3 + 1], cb = cellCol[c3 + 2];
          const light = cr * 0.30 + cg * 0.59 + cb * 0.11;
          if (light < 6) continue;

          const tokIdx = cellMat[idx] * 3 + (light > 52 ? 1 : 0) + (light > 118 ? 1 : 0);
          const chIdx = tokens[tokIdx][(c + 5 * r) % tokenLen[tokIdx]];
          if (chIdx === this.blankIdx) continue;

          const glyphBase = chIdx * cw * ch;
          const px0 = c * cw;
          const maxX = Math.min(cw, W - px0);

          for (let gy = 0; gy < maxY; gy++) {
            const dstRow = ((py0 + gy) * W + px0) * 4;
            const gRow = glyphBase + gy * cw;
            for (let gx = 0; gx < maxX; gx++) {
              const g = atlas[gRow + gx];
              const tr = (cr * g) >> 8;
              const tg = (cg * g) >> 8;
              const tb = (cb * g) >> 8;
              const dst = dstRow + gx * 4;
              if (tr > px[dst]) px[dst] = tr;
              if (tg > px[dst + 1]) px[dst + 1] = tg;
              if (tb > px[dst + 2]) px[dst + 2] = tb;
            }
          }
        }
      }
      this.ctx.putImageData(frame, 0, 0);

      // 3. Draw twinkling warm golden ASCII dust in empty cells
      const turn = phase / TAU;
      const dustFade = smoothstep(0.3, 1.0, t);
      if (dustFade > 0.01) {
        this.ctx.font = `12px "JetBrains Mono", Consolas, monospace`;
        this.ctx.textAlign = "center";
        this.ctx.textBaseline = "middle";
        for (let i = 0; i < this.dust.length; i++) {
          const d = this.dust[i];
          let at = (d.y - d.spd * turn) % 1.0;
          if (at < 0) at += 1.0;
          const dx = (d.x + 0.02 * Math.sin(phase + TAU * d.off)) * W;
          const dy = at * H * 0.92;
          const row = Math.floor(dy / ch);
          const col = Math.floor(dx / cw);
          if (row < 0 || row >= rows || col < 0 || col >= cols || cellMat[row * cols + col] !== EMPTY_M) {
            continue;
          }
          const sh = 0.5 + 0.5 * Math.sin(3 * phase + TAU * d.gl);
          const alpha = sh * sh * Math.sin(Math.PI * at) * dustFade;
          if (alpha < 0.04) continue;
          this.ctx.fillStyle = `rgba(${DUST_COLOR[0]},${DUST_COLOR[1]},${DUST_COLOR[2]},${alpha.toFixed(3)})`;
          this.ctx.fillText(d.ch, dx, dy);
        }
      }
    }
  }

  // Boot the bouquet animation
  const canvas = document.getElementById("bouquet-canvas");
  const painter = new Painter(canvas, 500, 700);

  let seconds = 0.0;
  let paused = false;
  let bgPaused = false;
  let lastTime = performance.now();

  window.__storyControl = {
    isPaused: () => paused,
    getSeconds: () => seconds,
    setBackgroundPaused: (flag) => {
      bgPaused = !!flag;
    },
    togglePause: () => {
      paused = !paused;
      return paused;
    },
    restart: (options = {}) => {
      seconds = 0.0;
      bgPaused = false;
      if (window.__codeHudRestart) window.__codeHudRestart();
      if (!options.skipLetter && window.__letterRestart) window.__letterRestart();
    },
    seek: (sec) => {
      seconds = sec;
      painter.draw(seconds);
    },
  };

  window.addEventListener("keydown", (e) => {
    if (e.code === "Space") {
      e.preventDefault();
      paused = !paused;
    } else if (e.key === "r" || e.key === "R") {
      window.__storyControl.restart();
    }
  });

  function tick(now) {
    const dt = Math.min((now - lastTime) / 1000.0, 0.08);
    lastTime = now;
    if (!paused && !bgPaused) {
      seconds += dt;
      painter.draw(seconds);
    }
    requestAnimationFrame(tick);
  }

  painter.draw(0.0);
  requestAnimationFrame(tick);
})();
