// Digital plants in the footer: a monstera, a begonia and an avocado, painted in watercolor.
// Near them the cursor becomes a watering can. Click to water.
// Each plant grows once per visit: taller and new leaves. The monstera grows one leaf and
// its leaves split open; the begonia grows two leaves and blooms; the avocado sprout shoots up
// and grows four leaves along its stem.
// Watering again still pours, but they stay as they are. Grown plants stay grown on every page
// of the site (sessionStorage) until the visitor closes the tab and comes back.
(function () {
  const host = document.getElementById("plants");
  if (!host) return;

  const NS = "http://www.w3.org/2000/svg";
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const GROW = 1.2; // stems get 20% taller

  // ---------- helpers ----------
  const E = (tag, attrs, parent) => {
    const n = document.createElementNS(NS, tag);
    for (const k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  };
  // Scale every number in a unit-sized path by L
  const S = (L, d) => d.replace(/-?\d*\.?\d+/g, (n) => +(n * L).toFixed(2));
  const clamp = (x) => Math.max(0, Math.min(1, x));
  const lerp = (a, b, t) => a + (b - a) * t;
  const outCubic = (x) => 1 - Math.pow(1 - x, 3);
  const outBack = (x) => { const c = 1.9; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
  const pop = reduce ? outCubic : outBack;

  // ---------- leaf shapes (unit size: base at 0,0, tip at 0,-1) ----------
  const LEAF = {
    monstera: {
      fill: "#7fa572", young: "#9cc287", wash: "#c6dcab", vein: "#dcebc9",
      outline: "M0,0 C0.16,0.1 0.44,0.08 0.52,-0.22 C0.6,-0.56 0.36,-0.9 0,-1 C-0.36,-0.9 -0.6,-0.56 -0.52,-0.22 C-0.44,0.08 -0.16,0.1 0,0Z",
      inner: "M0,-0.12 C0.24,-0.08 0.4,-0.3 0.36,-0.52 C0.3,-0.74 0.14,-0.84 0,-0.88 C-0.14,-0.84 -0.3,-0.74 -0.36,-0.52 C-0.4,-0.3 -0.24,-0.08 0,-0.12Z",
      veins: "M0,0.02 Q0.03,-0.5 0,-0.95 M0.01,-0.04 L0.48,-0.14 M0.01,-0.24 L0.52,-0.42 M0.01,-0.46 L0.44,-0.66 M0.01,-0.66 L0.26,-0.86 M-0.01,-0.04 L-0.48,-0.14 M-0.01,-0.24 L-0.52,-0.42 M-0.01,-0.46 L-0.44,-0.66 M-0.01,-0.66 L-0.26,-0.86",
      // splits that open when watered: [edge x, edge y, inner x, inner y, half width]
      cracks: [
        [0.64, -0.33, 0.22, -0.17, 0.055], [0.64, -0.62, 0.22, -0.42, 0.06], [0.48, -0.88, 0.16, -0.66, 0.05],
        [-0.64, -0.28, -0.2, -0.16, 0.055], [-0.64, -0.58, -0.21, -0.4, 0.06], [-0.46, -0.86, -0.15, -0.66, 0.05],
      ],
      holes: [[0.12, -0.29], [-0.13, -0.5]],
    },
    begonia: {
      fill: "#5f8a57", young: "#7aa66a", wash: "#97b783", vein: "#c8dbb4", spot: "#eef3e4", edge: "#b9706b",
      outline: "M0,0 C0.24,0.1 0.38,-0.14 0.34,-0.4 C0.3,-0.64 0.15,-0.86 0.02,-1 C-0.07,-0.84 -0.18,-0.62 -0.18,-0.4 C-0.18,-0.18 -0.11,-0.03 0,0Z",
      inner: "M0.03,-0.14 C0.2,-0.14 0.26,-0.32 0.24,-0.48 C0.2,-0.66 0.1,-0.8 0.03,-0.88 C-0.04,-0.78 -0.1,-0.6 -0.1,-0.44 C-0.1,-0.28 -0.05,-0.16 0.03,-0.14Z",
      veins: "M0,0 Q0.07,-0.5 0.02,-0.97 M0.03,-0.22 Q0.18,-0.24 0.28,-0.36 M0.04,-0.46 Q0.16,-0.5 0.24,-0.62 M0.03,-0.34 Q-0.06,-0.4 -0.13,-0.5",
      spots: [[0.14, -0.3], [0.21, -0.47], [0.1, -0.63], [-0.08, -0.3], [-0.06, -0.57], [0.24, -0.22], [0.05, -0.79], [0.15, -0.14]],
    },
    avocado: {
      fill: "#94b86e", young: "#a9cc82", wash: "#d2e3ad", vein: "#e4eecd",
      outline: "M0,0 C0.2,-0.16 0.23,-0.6 0,-1 C-0.23,-0.6 -0.2,-0.16 0,0Z",
      inner: "M0,-0.14 C0.12,-0.26 0.13,-0.58 0,-0.84 C-0.13,-0.58 -0.12,-0.26 0,-0.14Z",
      veins: "M0,0 Q0.02,-0.5 0,-0.96 M0.01,-0.3 L0.12,-0.42 M0.01,-0.5 L0.12,-0.62 M0.01,-0.7 L0.09,-0.8 M-0.01,-0.3 L-0.12,-0.42 M-0.01,-0.5 L-0.12,-0.62 M-0.01,-0.7 L-0.09,-0.8",
    },
  };

  // ---------- the plants (viewBox units) ----------
  // stems: b = base [dx from cx, y], tip = vector to tip, bend = sideways curve.
  // leaves: t = where on the stem (0 base, 1 tip), a = angle (0 = straight up), L = length.
  // isNew = appears when watered.
  const PLANTS = [
    {
      name: "monstera", cx: 95, leaf: "monstera",
      pot: { kind: "basket", top: 168, wTop: 104, wBot: 88 },
      stemColor: "#7d9a60", stemW: 3.4,
      stems: [
        { b: [-6, 169.5], tip: [-33, -18], bend: 6, leaves: [{ t: 1, a: -84, L: 36 }] },
        { b: [-4, 169.5], tip: [-40, -56], bend: 6, leaves: [{ t: 1, a: -50, L: 46 }] },
        { b: [3, 169.5], tip: [42, -44], bend: -6, leaves: [{ t: 1, a: 62, L: 42 }] },
        { b: [0, 169.5], tip: [7.4, -69], bend: -5, leaves: [{ t: 1, a: 6, L: 46 }] },
        { b: [-2, 169.5], tip: [-22, -96], bend: 5, isNew: true, leaves: [{ t: 1, a: -22, L: 40, isNew: true }] },
      ],
    },
    {
      name: "begonia", cx: 226, leaf: "begonia",
      pot: { kind: "terracotta", top: 172 },
      stemColor: "#86a56a", stemW: 4, node: "#b98477",
      stems: [
        { b: [-1, 173.5], tip: [-28, -58], bend: 6, w: 3.2, leaves: [{ t: 0.62, a: -112, L: 36 }, { t: 1, a: -60, L: 36 }] },
        { b: [-6, 173.5], tip: [-9, -111], bend: 6, leaves: [
          { t: 0.36, a: -104, L: 40 }, { t: 0.6, a: 100, L: 44 }, { t: 0.86, a: -64, L: 44 },
          { t: 1, a: 28, L: 38, isNew: true },
        ] },
        { b: [6, 173.5], tip: [16, -96], bend: -5, leaves: [
          { t: 0.45, a: 108, L: 42 }, { t: 0.78, a: 64, L: 42 },
          { t: 1, a: -34, L: 34, isNew: true },
        ] },
      ],
      // tiny pink flowers that bloom when watered: [stem, t, side]
      flowers: [[1, 0.74, 1], [0, 0.98, -1], [2, 0.62, 1]],
    },
    {
      name: "avocado", cx: 344, leaf: "avocado",
      pot: { kind: "stone", top: 178 },
      pit: true, growTime: 1.6,
      stemColor: "#8f8058", stemW: 3.4,
      stems: [
        // a tiny sprout with two leaves; when watered it shoots up (k: 23% -> full length)
        // and four leaves open one by one along the stem
        { b: [0, 172], tip: [2, -78], bend: -4, k: [0.23, 1], leaves: [
          { t: 1, a: -38, L: 26, grow: 1.35 }, { t: 1, a: 34, L: 24, grow: 1.35 },
          { t: 0.3, a: -60, L: 30, isNew: true, d: 0.45 }, { t: 0.5, a: 56, L: 32, isNew: true, d: 0.65 },
          { t: 0.68, a: -50, L: 32, isNew: true, d: 0.85 }, { t: 0.84, a: 46, L: 30, isNew: true, d: 1.05 },
        ] },
      ],
    },
  ];

  // ---------- svg + watercolor filters ----------
  const svg = E("svg", { viewBox: "38 0 362 250", class: "plants-svg" }, host);
  const defs = E("defs", {}, svg);
  defs.innerHTML = `
    <filter id="pl-wc" x="-20%" y="-20%" width="140%" height="140%" color-interpolation-filters="sRGB">
      <feTurbulence type="fractalNoise" baseFrequency="0.045" numOctaves="2" seed="3" result="warp"/>
      <feDisplacementMap in="SourceGraphic" in2="warp" scale="3.5" xChannelSelector="R" yChannelSelector="G" result="wob"/>
      <feTurbulence type="fractalNoise" baseFrequency="0.55" numOctaves="2" seed="9" result="fine"/>
      <feTurbulence type="fractalNoise" baseFrequency="0.06" numOctaves="2" seed="4" result="blot"/>
      <feComposite in="fine" in2="blot" operator="arithmetic" k2="0.45" k3="0.55" result="mix"/>
      <feColorMatrix in="mix" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -1.5 0 0 0 1.62" result="grain"/>
      <feComposite in="wob" in2="grain" operator="in" result="paint"/>
      <feMorphology in="wob" operator="erode" radius="1.1" result="inner"/>
      <feComposite in="wob" in2="inner" operator="out" result="rim"/>
      <feColorMatrix in="rim" type="matrix" values="0.62 0 0 0 0  0 0.62 0 0 0  0 0 0.62 0 0  0 0 0 0.5 0" result="rimDark"/>
      <feMerge><feMergeNode in="paint"/><feMergeNode in="rimDark"/></feMerge>
    </filter>
    <filter id="pl-wc-soft" x="-20%" y="-20%" width="140%" height="140%" color-interpolation-filters="sRGB">
      <feTurbulence type="fractalNoise" baseFrequency="0.02" numOctaves="1" seed="3" result="warp"/>
      <feDisplacementMap in="SourceGraphic" in2="warp" scale="1.6" xChannelSelector="R" yChannelSelector="G" result="wob"/>
      <feTurbulence type="fractalNoise" baseFrequency="0.55" numOctaves="2" seed="9" result="fine"/>
      <feTurbulence type="fractalNoise" baseFrequency="0.06" numOctaves="2" seed="4" result="blot"/>
      <feComposite in="fine" in2="blot" operator="arithmetic" k2="0.45" k3="0.55" result="mix"/>
      <feColorMatrix in="mix" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -1.2 0 0 0 1.5" result="grain"/>
      <feComposite in="wob" in2="grain" operator="in" result="paint"/>
      <feMorphology in="wob" operator="erode" radius="0.9" result="inner"/>
      <feComposite in="wob" in2="inner" operator="out" result="rim"/>
      <feColorMatrix in="rim" type="matrix" values="0.62 0 0 0 0  0 0.62 0 0 0  0 0 0.62 0 0  0 0 0 0.45 0" result="rimDark"/>
      <feMerge><feMergeNode in="paint"/><feMergeNode in="rimDark"/></feMerge>
    </filter>
    <filter id="pl-wc3" x="-30%" y="-30%" width="160%" height="160%" color-interpolation-filters="sRGB">
      <feTurbulence type="fractalNoise" baseFrequency="0.08" numOctaves="2" seed="7" result="warp"/>
      <feDisplacementMap in="SourceGraphic" in2="warp" scale="2" xChannelSelector="R" yChannelSelector="G" result="wob"/>
      <feTurbulence type="fractalNoise" baseFrequency="0.7" numOctaves="1" seed="2" result="fine"/>
      <feColorMatrix in="fine" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -1 0 0 0 1.45" result="grain"/>
      <feComposite in="wob" in2="grain" operator="in"/>
    </filter>
    <filter id="pl-wc2" filterUnits="userSpaceOnUse" x="-60" y="-80" width="620" height="360" color-interpolation-filters="sRGB">
      <feTurbulence type="fractalNoise" baseFrequency="0.08" numOctaves="2" seed="7" result="warp"/>
      <feDisplacementMap in="SourceGraphic" in2="warp" scale="2" xChannelSelector="R" yChannelSelector="G" result="wob"/>
      <feTurbulence type="fractalNoise" baseFrequency="0.7" numOctaves="1" seed="2" result="fine"/>
      <feColorMatrix in="fine" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -1 0 0 0 1.45" result="grain"/>
      <feComposite in="wob" in2="grain" operator="in"/>
    </filter>`;

  let maskId = 0;
  function makeLeaf(kind, L, parent, young) {
    const sh = LEAF[kind];
    const g = E("g", { filter: `url(#${sh.cracks ? "pl-wc-soft" : "pl-wc"})` }, parent);
    let body = g;
    if (sh.cracks) {
      const id = `pl-m${maskId++}`;
      const m = E("mask", { id, maskUnits: "userSpaceOnUse", x: -L, y: -1.3 * L, width: 2 * L, height: 1.6 * L }, defs);
      E("rect", { x: -L, y: -1.3 * L, width: 2 * L, height: 1.6 * L, fill: "#fff" }, m);
      g._cracks = sh.cracks.map(([ox, oy, ix, iy, hw]) => {
        const c = E("g", { fill: "#000" }, m);
        const len = Math.hypot(ix - ox, iy - oy), ux = (ix - ox) / len, uy = (iy - oy) / len;
        const px = -uy, py = ux, w0 = hw * 0.8, ex = ix - ux * hw, ey = iy - uy * hw; // w0: a little narrower at the edge
        const mx = (ox + ex) / 2, my = (oy + ey) / 2;
        const f = (n) => (n * L).toFixed(2);
        E("path", { d: `M${f(ox + px * w0)},${f(oy + py * w0)} Q${f(mx + px * hw * 1.05)},${f(my + py * hw * 1.05)} ${f(ex + px * hw)},${f(ey + py * hw)} A${f(hw)},${f(hw)} 0 0 0 ${f(ex - px * hw)},${f(ey - py * hw)} Q${f(mx - px * hw * 1.05)},${f(my - py * hw * 1.05)} ${f(ox - px * w0)},${f(oy - py * w0)}Z` }, c);
        return { el: c, x: ox * L, y: oy * L };
      });
      sh.holes.forEach(([x, y]) => {
        const c = E("g", { fill: "#000" }, m);
        E("ellipse", { cx: x * L, cy: y * L, rx: 0.045 * L, ry: 0.07 * L, transform: `rotate(${x > 0 ? -25 : 25} ${x * L} ${y * L})` }, c);
        g._cracks.push({ el: c, x: x * L, y: y * L });
      });
      g._cracks.forEach((c) => c.el.setAttribute("transform", `translate(${c.x} ${c.y}) scale(0) translate(${-c.x} ${-c.y})`));
      body = E("g", { mask: `url(#${id})` }, g);
    }
    E("path", { d: S(L, sh.outline), fill: young ? sh.young : sh.fill, "fill-opacity": 0.92 }, body);
    E("path", { d: S(L, sh.inner), fill: sh.wash, "fill-opacity": 0.42 }, body);
    if (sh.edge) E("path", { d: S(L, sh.outline), fill: "none", stroke: sh.edge, "stroke-width": 0.03 * L, "stroke-opacity": 0.35 }, body);
    E("path", { d: S(L, sh.veins), fill: "none", stroke: sh.vein, "stroke-width": Math.max(0.8, 0.02 * L), "stroke-linecap": "round", opacity: 0.75 }, body);
    if (sh.spots) sh.spots.forEach(([x, y], i) =>
      E("circle", { cx: x * L, cy: y * L, r: (i % 3 ? 0.02 : 0.026) * L, fill: sh.spot, opacity: 0.7 }, body));
    return g;
  }

  function drawPot(P, g) {
    const c = P.cx, top = P.pot.top, bot = 246;
    const pot = E("g", { filter: "url(#pl-wc)" }, g);
    if (P.pot.kind === "basket") {
      const { wTop, wBot } = P.pot;
      const w = (y) => lerp(wTop, wBot, (y - top) / (bot - top));
      E("path", { d: `M${c - wTop / 2},${top} L${c + wTop / 2},${top} L${c + wBot / 2 - 2},${bot - 3} Q${c + wBot / 2 - 3},${bot} ${c + wBot / 2 - 7},${bot} L${c - wBot / 2 + 7},${bot} Q${c - wBot / 2 + 3},${bot} ${c - wBot / 2 + 2},${bot - 3}Z`, fill: "#a47e5b" }, pot);
      E("path", { d: `M${c - wTop / 2 - 1},${top} L${c + wTop / 2 + 1},${top} L${c + w(top + 9) / 2},${top + 9} L${c - w(top + 9) / 2},${top + 9}Z`, fill: "#8b6646" }, pot);
      for (let y = top + 15, row = 0; y < bot - 4; y += 9, row++) {
        const half = w(y) / 2 - 5;
        E("line", { x1: c - half, y1: y, x2: c + half, y2: y, stroke: "#e6c99b", "stroke-width": 2.2, "stroke-dasharray": "6 6", "stroke-dashoffset": row % 2 ? 6 : 0, "stroke-linecap": "round", opacity: 0.85 }, pot);
        E("line", { x1: c - half - 2, y1: y + 4.5, x2: c + half + 2, y2: y + 4.5, stroke: "#75533a", "stroke-width": 1, opacity: 0.45 }, pot);
      }
    } else {
      const stone = P.pot.kind === "stone";
      const rimW = stone ? 80 : 94, rimH = stone ? 14 : 17, wTop = stone ? 72 : 84, wBot = stone ? 58 : 66;
      const col = stone ? ["#d5d0c9", "#c9c2ba", "#a69f97"] : ["#efd7ae", "#e6c693", "#c9a676"];
      E("path", { d: `M${c - wTop / 2},${top + rimH} L${c + wTop / 2},${top + rimH} L${c + wBot / 2},${bot - 3} Q${c + wBot / 2 - 1},${bot} ${c + wBot / 2 - 5},${bot} L${c - wBot / 2 + 5},${bot} Q${c - wBot / 2 + 1},${bot} ${c - wBot / 2},${bot - 3}Z`, fill: col[0] }, pot);
      E("rect", { x: c - rimW / 2, y: top, width: rimW, height: rimH, rx: 3, fill: col[1] }, pot);
      E("line", { x1: c - wTop / 2 + 2, y1: top + rimH + 1.5, x2: c + wTop / 2 - 2, y2: top + rimH + 1.5, stroke: col[2], "stroke-width": 2, opacity: 0.55 }, pot);
    }
    // soil
    const soilW = P.pot.kind === "basket" ? P.pot.wTop - 10 : P.pot.kind === "stone" ? 70 : 84;
    E("ellipse", { cx: c, cy: top + 1.5, rx: soilW / 2, ry: 3.4, fill: "#6b5242" }, E("g", { filter: "url(#pl-wc2)" }, g));
    if (P.pit) {
      const pit = E("g", { filter: "url(#pl-wc)" }, g);
      E("path", { d: `M${c - 11},${top + 3} C${c - 12},${top - 14} ${c + 12},${top - 14} ${c + 11},${top + 3}Z`, fill: "#8d5f3e" }, pit);
      E("path", { d: `M${c - 3},${top - 8} Q${c + 1},${top - 3} ${c - 1},${top + 2}`, fill: "none", stroke: "#5f3e28", "stroke-width": 1.1 }, pit);
    }
  }

  // ---------- flower cluster (hangs toward +x; side -1 mirrors it) ----------
  const PEDICELS = [[12, 2, 9, 11], [15, 3, 19, 12], [18, 9, 14, 19], [19, 14, 23, 21], [19, 15, 17, 26]];
  function makeCluster(parent) {
    const g = E("g", { filter: "url(#pl-wc3)" }, parent);
    const stalk = E("path", { d: "M0,0 Q9,-5 15,3 Q19,9 19,15", pathLength: 1, "stroke-dasharray": 1, fill: "none", stroke: "#cf9093", "stroke-width": 1.3, "stroke-linecap": "round" }, g);
    const blooms = PEDICELS.map(([x1, y1, x2, y2]) => {
      E("line", { x1, y1, x2, y2, stroke: "#d39a9c", "stroke-width": 0.9 }, g);
      const fg = E("g", {}, g);
      E("path", { d: "M0,0 C2.8,1.6 3.8,5.8 0,8.4 C-3.8,5.8 -2.8,1.6 0,0Z", fill: "#f2a2ae" }, fg);
      E("path", { d: "M0,2.6 C1.3,3.6 1.5,5.8 0,7 C-1.5,5.8 -1.3,3.6 0,2.6Z", fill: "#e07c8d", opacity: 0.7 }, fg);
      return { el: fg, x: x2, y: y2 };
    });
    return { el: g, stalk, blooms };
  }

  // ---------- build ----------
  PLANTS.forEach((P) => {
    P.g = 0; P.growAt = Infinity; P.wateredAt = -Infinity; P.busyUntil = 0; P.grown = false;
    const g = E("g", { class: "pl-plant", tabindex: 0, role: "button", "aria-label": `Water the ${P.name}` }, svg);
    P.el = g;
    E("ellipse", { class: "pl-ring", cx: P.cx, cy: 249, rx: 58, ry: 4 }, g);
    drawPot(P, g);
    const stemLayer = E("g", { filter: "url(#pl-wc2)" }, g);
    const leafLayer = E("g", {}, g);
    const newLayer = E("g", {}, g);
    const extras = E("g", {}, g);
    let order = 0;
    P.stems.forEach((st) => {
      st.b = [P.cx + st.b[0], st.b[1]];
      st.p = st.isNew ? 0 : 1;
      const old = st.leaves.filter((l) => !l.isNew).map((l) => l.t);
      st.tOld = !st.isNew && old.length < st.leaves.length ? Math.max(...old) : 1;
      st.el = E("path", { fill: "none", stroke: P.stemColor, "stroke-width": st.w || P.stemW, "stroke-linecap": "round" }, stemLayer);
      st.leaves.forEach((lf) => {
        if (P.node && !lf.isNew) lf.node = E("circle", { r: 2.3, fill: P.node }, stemLayer);
        lf.el = makeLeaf(P.leaf, lf.L, lf.isNew ? newLayer : leafLayer, lf.isNew);
        lf.phase = order * 1.7;
        if (lf.isNew) {
          lf.order = order++;
          lf.sparks = Array.from({ length: 7 }, (_, i) =>
            E("circle", { r: 1.5, fill: i % 2 ? "#a9cf8a" : "#cfe6b6", opacity: 0 }, extras));
        } else order++;
      });
    });
    if (P.flowers) P.clusters = P.flowers.map(([si, t, side]) => Object.assign(makeCluster(extras), { si, t, side }));
  });

  // ---------- render ----------
  function stemQ(st, g) {
    const k = st.isNew ? st.p : st.k ? lerp(st.k[0], st.k[1], g) : lerp(1, GROW, g);
    const tx = st.tip[0] * k, ty = st.tip[1] * k;
    const len = Math.hypot(tx, ty) || 1;
    const b = st.bend * k;
    return [st.b[0], st.b[1], st.b[0] + tx / 2 - (ty / len) * b, st.b[1] + ty / 2 + (tx / len) * b, st.b[0] + tx, st.b[1] + ty];
  }
  const at = (q, t) => {
    const u = 1 - t;
    return [u * u * q[0] + 2 * u * t * q[2] + t * t * q[4], u * u * q[1] + 2 * u * t * q[3] + t * t * q[5]];
  };
  const hide = (el, off) => el.setAttribute("visibility", off ? "hidden" : "visible");

  function render(P, now) {
    const tg = (now - P.growAt) / 1000; // seconds since growth began (negative before)
    const tw = (now - P.wateredAt) / 1000; // seconds since the water landed
    P.g = outCubic(clamp(tg / (P.growTime || 1.2)));
    const wig = (i) => (reduce || tw < 0 || tw > 2) ? 0 : 6 * Math.sin(tw * 12 + i) * Math.exp(-tw * 2.4);

    P.stems.forEach((st) => {
      if (st.isNew) st.p = outCubic(clamp(tg / 0.8));
      const q = stemQ(st, P.g);
      hide(st.el, st.p < 0.01);
      // visible part of the stem: up to its last leaf, reaching the tip as it grows
      const v = st.tOld < 1 ? lerp(st.tOld, 1, outCubic(clamp(tg / 0.9))) : 1;
      const end = at(q, v);
      const c1 = [q[0] + (q[2] - q[0]) * v, q[1] + (q[3] - q[1]) * v];
      st.el.setAttribute("d", `M${q[0].toFixed(2)},${q[1].toFixed(2)} Q${c1[0].toFixed(2)},${c1[1].toFixed(2)} ${end[0].toFixed(2)},${end[1].toFixed(2)}`);
      st.q = q;
      st.leaves.forEach((lf) => {
        const [x, y] = at(q, lf.isNew ? Math.min(lf.t, v) : lf.t);
        if (lf.node) { lf.node.setAttribute("cx", x.toFixed(2)); lf.node.setAttribute("cy", y.toFixed(2)); }
        const gs = lf.grow ? lerp(1, lf.grow, P.g) : 1;
        let sx = gs, sy = gs, rot = lf.a + wig(lf.phase);
        if (lf.isNew) {
          const d = lf.d ?? 0.3 + (lf.order % 2) * 0.22;
          const p = clamp((tg - d) / 0.9);
          const side = Math.sign(lf.a) || 1;
          sy = pop(p);
          sx = pop(clamp((p - 0.15) / 0.85));
          rot = lf.a - side * 55 * (1 - pop(p)) + wig(lf.phase);
          hide(lf.el, p <= 0);
          // a little burst of green specks as the leaf pops out
          const sp = clamp((tg - d) / 0.7);
          lf.sparks.forEach((c, i) => {
            const ang = (i / lf.sparks.length) * Math.PI * 2 + lf.a * 0.02;
            const d = 3 + 20 * outCubic(sp);
            c.setAttribute("cx", (x + Math.sin(ang) * d).toFixed(2));
            c.setAttribute("cy", (y - Math.cos(ang) * d - 6).toFixed(2));
            c.setAttribute("opacity", sp > 0 && sp < 1 && !reduce ? (0.9 * (1 - sp)).toFixed(2) : 0);
          });
        }
        // monstera: splits open from the leaf edge, one leaf after another
        if (lf.el._cracks) {
          lf.el._cracks.forEach((c, j) => {
            const kj = outCubic(clamp((tg - 0.55 - lf.phase / 1.7 * 0.12 - j * 0.04) / 0.7));
            c.el.setAttribute("transform", `translate(${c.x} ${c.y}) scale(${kj.toFixed(3)}) translate(${-c.x} ${-c.y})`);
          });
        }
        lf.el.setAttribute("transform", `translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${rot.toFixed(2)}) scale(${Math.max(sx, 0.001).toFixed(3)} ${Math.max(sy, 0.001).toFixed(3)})`);
      });
    });

    (P.clusters || []).forEach((c, ci) => {
      const [x, y] = at(P.stems[c.si].q, c.t);
      const base = 0.75 + ci * 0.18;
      const ps = outCubic(clamp((tg - base) / 0.5));
      hide(c.el, ps <= 0);
      c.el.setAttribute("transform", `translate(${x.toFixed(2)} ${y.toFixed(2)}) scale(${c.side} 1) rotate(${(wig(ci * 2) * 0.6).toFixed(2)})`);
      c.stalk.setAttribute("stroke-dashoffset", (1 - ps).toFixed(3));
      c.blooms.forEach((b, j) => {
        const pb = pop(clamp((tg - base - 0.25 - j * 0.08) / 0.55));
        hide(b.el, pb <= 0);
        b.el.setAttribute("transform", `translate(${b.x} ${b.y}) scale(${Math.max(pb, 0.001).toFixed(3)}) rotate(${(wig(j + ci) * 1.5).toFixed(2)})`);
      });
    });
  }

  let raf = 0;
  function loop(now) {
    let busy = false;
    PLANTS.forEach((P) => {
      if (now < P.busyUntil + 100) { render(P, now); busy = busy || now < P.busyUntil; }
    });
    raf = busy ? requestAnimationFrame(loop) : 0;
  }
  const kick = () => { if (!raf) raf = requestAnimationFrame(loop); };

  // Plants already watered on another page of this visit start fully grown
  const KEY = "rz-plants-grown";
  const store = {
    get() { try { return JSON.parse(sessionStorage.getItem(KEY)) || []; } catch { return []; } },
    add(name) { try { sessionStorage.setItem(KEY, JSON.stringify([...new Set([...this.get(), name])])); } catch {} },
  };
  const grownBefore = store.get();
  PLANTS.forEach((P) => {
    if (grownBefore.includes(P.name)) { P.grown = true; P.growAt = -Infinity; }
    render(P, performance.now());
  });

  // Water a plant; the water reaches it after `delay` ms.
  function water(P, delay) {
    const now = performance.now();
    P.wateredAt = now + delay;
    if (!P.grown) { P.grown = true; P.growAt = now + delay + 120; store.add(P.name); }
    P.busyUntil = Math.max(P.busyUntil, now + delay + 2600);
    kick();
  }

  // ---------- watering can ----------
  // Painted like the plants: wobbly edges, paper grain, darker pooled rims
  const KETTLE = `<svg viewBox="0 0 120 84" width="81" height="57" aria-hidden="true">
    <defs>
      <filter id="pl-kwc" x="-10%" y="-15%" width="120%" height="130%" color-interpolation-filters="sRGB">
        <feTurbulence type="fractalNoise" baseFrequency="0.05" numOctaves="2" seed="11" result="warp"/>
        <feDisplacementMap in="SourceGraphic" in2="warp" scale="3.2" xChannelSelector="R" yChannelSelector="G" result="wob"/>
        <feTurbulence type="fractalNoise" baseFrequency="0.5" numOctaves="2" seed="6" result="fine"/>
        <feTurbulence type="fractalNoise" baseFrequency="0.07" numOctaves="2" seed="2" result="blot"/>
        <feComposite in="fine" in2="blot" operator="arithmetic" k2="0.45" k3="0.55" result="mix"/>
        <feColorMatrix in="mix" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -1.5 0 0 0 1.62" result="grain"/>
        <feComposite in="wob" in2="grain" operator="in" result="paint"/>
        <feMorphology in="wob" operator="erode" radius="1.4" result="inner"/>
        <feComposite in="wob" in2="inner" operator="out" result="rim"/>
        <feColorMatrix in="rim" type="matrix" values="0.62 0 0 0 0  0 0.62 0 0 0  0 0 0.62 0 0  0 0 0 0.55 0" result="rimDark"/>
        <feMerge><feMergeNode in="paint"/><feMergeNode in="rimDark"/></feMerge>
      </filter>
    </defs>
    <g filter="url(#pl-kwc)">
      <path d="M47 63 L20 31 L27 24 L50 47 Z" fill="#9d9d99" fill-opacity=".92"/>
      <path d="M90 29 C114 22 118 57 94 63" fill="none" stroke="#9d9d99" stroke-opacity=".92" stroke-width="7" stroke-linecap="round"/>
    </g>
    <g filter="url(#pl-kwc)">
      <ellipse cx="17" cy="24" rx="6.5" ry="10.5" transform="rotate(-42 17 24)" fill="#8b8b87" fill-opacity=".92"/>
    </g>
    <g filter="url(#pl-kwc)">
      <path d="M44 72 L49 24 Q50 19 55 19 L85 19 Q90 19 91 24 L98 72 Q98 79 91 79 L51 79 Q44 79 44 72Z" fill="#acaca8" fill-opacity=".92"/>
      <path d="M58 30 Q72 26 84 32 L87 62 Q70 70 55 62Z" fill="#c9c9c5" fill-opacity=".45"/>
      <path d="M48 70 Q70 77 95 70 L96 74 Q96 78 91 78 L51 78 Q46 78 46 74Z" fill="#8f8f8b" fill-opacity=".35"/>
      <path d="M89 30 L94 72" stroke="#8f8f8b" stroke-opacity=".35" stroke-width="5" stroke-linecap="round"/>
      <path d="M55 31 L52 66" stroke="#f4f4f2" stroke-opacity=".6" stroke-width="3" stroke-linecap="round"/>
    </g>
    <g filter="url(#pl-kwc)">
      <ellipse cx="70" cy="20" rx="20" ry="3.2" fill="#82827e" fill-opacity=".9"/>
    </g>
    <path d="M25 29 L43 50" stroke="#f4f4f2" stroke-opacity=".5" stroke-width="1.8" stroke-linecap="round"/>
  </svg>`;
  const HX = 11.4, HY = 16.2; // the spout's rose, in px: this point sits on the pointer

  const overlay = document.createElement("div");
  overlay.className = "pl-overlay";
  overlay.setAttribute("aria-hidden", "true");
  overlay.innerHTML = `<div class="pl-kettle">${KETTLE}</div>`;
  document.body.appendChild(overlay);
  const kettle = overlay.firstElementChild;

  let mx = -1e4, my = -1e4, hovering = false, pouring = false;
  const place = (x, y) => { kettle.style.transform = `translate(${x - HX}px, ${y - HY}px)`; };
  function inZone(x, y) {
    const r = host.getBoundingClientRect();
    return x > r.left - 24 && x < r.right + 40 && y > r.top - 40 && y < r.bottom + 40;
  }
  function setHover(on) {
    if (on === hovering) return;
    hovering = on;
    document.documentElement.classList.toggle("pl-watering", on);
    kettle.classList.toggle("on", on || pouring);
  }
  function toClient(x, y) {
    const pt = svg.createSVGPoint();
    pt.x = x; pt.y = y;
    return pt.matrixTransform(svg.getScreenCTM());
  }
  function nearestPlant(clientX) {
    const pt = svg.createSVGPoint();
    pt.x = clientX; pt.y = 0;
    const x = pt.matrixTransform(svg.getScreenCTM().inverse()).x;
    return PLANTS.reduce((a, b) => (Math.abs(b.cx - x) < Math.abs(a.cx - x) ? b : a));
  }

  document.addEventListener("pointermove", (e) => {
    if (e.pointerType === "touch") return;
    mx = e.clientX; my = e.clientY;
    place(mx, my);
    setHover(inZone(mx, my));
  }, { passive: true });
  document.documentElement.addEventListener("mouseleave", () => setHover(false));
  addEventListener("scroll", () => { if (mx > -1e3) setHover(inZone(mx, my)); }, { passive: true });

  document.addEventListener("pointerdown", (e) => {
    if (e.button !== 0) return;
    if (e.pointerType === "touch") {
      const r = svg.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) return;
      mx = e.clientX; my = e.clientY;
      return pour(true);
    }
    if (inZone(e.clientX, e.clientY)) pour(false);
  });

  PLANTS.forEach((P) => P.el.addEventListener("keydown", (e) => {
    if (e.key !== "Enter" && e.key !== " ") return;
    e.preventDefault();
    const p = toClient(P.cx + 8, P.pot.top - 70);
    mx = p.x; my = p.y;
    pour(true);
  }));

  // Tilt the can, rain a few drops onto the nearest plant
  function pour(temporary) {
    if (pouring) return;
    pouring = true;
    place(mx, my);
    kettle.classList.add("on");
    requestAnimationFrame(() => kettle.classList.add("pour"));

    const P = nearestPlant(mx);
    const landY = Math.max(toClient(P.cx, P.pot.top).y, my + 40);
    const fall = Math.sqrt((2 * (landY - my)) / 1400) * 1000;
    water(P, 200 + fall);

    const drops = [];
    const t0 = performance.now();
    let last = t0, nextDrop = t0 + 170;
    function step(now) {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (now < t0 + 900) {
        while (nextDrop < now) {
          nextDrop += 38;
          const el = document.createElement("span");
          el.className = "pl-drop";
          overlay.appendChild(el);
          drops.push({ el, x: mx - 4 + Math.random() * 5, y: my + 2, vx: -35 + Math.random() * 40, vy: 30 + Math.random() * 50 });
        }
      }
      for (let i = drops.length - 1; i >= 0; i--) {
        const d = drops[i];
        d.vy += 1400 * dt;
        d.x += d.vx * dt; d.y += d.vy * dt;
        if (d.y >= landY) {
          d.el.remove(); drops.splice(i, 1);
          if (Math.random() < 0.5) {
            const s = document.createElement("span");
            s.className = "pl-splash";
            s.style.transform = `translate(${d.x - 5}px, ${landY - 2}px)`;
            overlay.appendChild(s);
            setTimeout(() => s.remove(), 400);
          }
        } else d.el.style.transform = `translate(${d.x}px, ${d.y}px)`;
      }
      if (drops.length || now < t0 + 900) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);

    setTimeout(() => {
      kettle.classList.remove("pour");
      setTimeout(() => {
        pouring = false;
        if (temporary || !hovering) kettle.classList.remove("on");
      }, 280);
    }, 950);
  }
})();
