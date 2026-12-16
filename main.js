// Renders project cards into #grid.
// index.html uses window.PROJECTS (projects.js); playground.html uses window.PLAYGROUND (playground.js).
// The lists are plain scripts, not fetched JSON, so the site also works when index.html is opened directly.

const grid = document.getElementById("grid");
const items = (window[grid.dataset.source || "PROJECTS"] || []).filter((p) => !p.hidden);

function el(tag, attrs = {}, children = []) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === "text") node.textContent = v;
    else node.setAttribute(k, v);
  }
  node.append(...children);
  return node;
}

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// Phones (iOS Safari especially) only autoplay a video that is muted and inline
// before its source loads, and may still refuse (Low Power Mode, Data Saver).
// So: set those first, start each video with play() when it scrolls into view,
// pause it when it leaves, and retry blocked ones on the visitor's first tap.
const videos = [];
const blocked = new Set();

function tryPlay(video) {
  const p = video.play();
  if (p && p.catch) p.then(() => blocked.delete(video), () => blocked.add(video));
}

const watcher = "IntersectionObserver" in window && new IntersectionObserver((entries) => {
  for (const e of entries) {
    if (e.isIntersecting) tryPlay(e.target);
    else e.target.pause();
  }
}, { rootMargin: "100px 0px" });

function retryBlocked() {
  blocked.forEach((v) => tryPlay(v));
}
["touchend", "click", "keydown"].forEach((ev) =>
  document.addEventListener(ev, retryBlocked, { passive: true })
);

function renderVideo(p) {
  const video = document.createElement("video");
  video.muted = true;
  video.defaultMuted = true;
  video.playsInline = true;
  video.loop = true;
  video.setAttribute("muted", "");
  video.setAttribute("playsinline", "");
  video.setAttribute("webkit-playsinline", "");
  video.setAttribute("loop", "");
  video.setAttribute("aria-label", `${p.title} preview`);
  video.poster = p.cover;
  video.preload = "metadata";
  if (!reduceMotion) {
    video.autoplay = true;
    video.setAttribute("autoplay", "");
    videos.push(video);
  }
  video.src = p.video;
  return video;
}

function renderCard(p) {
  // A project can have a "video" (silent loop) with "cover" as its still image
  const media = p.video ? renderVideo(p) : el("img", { src: p.cover, alt: `${p.title} preview`, loading: "lazy" });
  const frame = el("div", { class: "frame" }, [media]);
  const headKids = [el("h2", { class: "card-title", text: p.title })];
  if (p.badge) headKids.push(el("span", { class: "badge", text: p.badge }));
  const children = [frame, el("div", { class: "card-head" }, headKids)];
  if (p.description) children.push(el("p", { class: "card-desc", text: p.description }));
  if (p.meta && p.meta.length) {
    children.push(
      el("div", { class: "meta" }, p.meta.map((m) =>
        el("div", {}, [el("strong", { text: m.value }), el("span", { text: m.label })])
      ))
    );
  }
  // No url yet: show the card without a link
  if (!p.url) return el("div", { class: "card reveal no-link" }, children);
  const attrs = { class: "card reveal", href: p.url };
  if (/^https?:/.test(p.url)) Object.assign(attrs, { target: "_blank", rel: "noopener" });
  return el("a", attrs, children);
}

// Garden: masonry of videos at their own shape, with a small caption
function renderGardenItem(p) {
  const media = p.video ? renderVideo(p) : el("img", { src: p.cover, alt: p.title, loading: "lazy" });
  // "size": [width, height] reserves the right space before the video loads
  if (p.size) media.style.aspectRatio = `${p.size[0]} / ${p.size[1]}`;
  const kids = [el("div", { class: "garden-media" + (p.outline ? " outline" : "") }, [media])];
  if (p.kicker) kids.push(el("p", { class: "garden-kicker", text: p.kicker }));
  if (p.title) kids.push(el("p", { class: "garden-title", text: p.title + (p.url ? " ↗" : "") }));
  // Optional "url": the whole item links out (new tab for outside sites)
  const inner = p.url
    ? [el("a", Object.assign({ class: "garden-link", href: p.url },
        /^https?:/.test(p.url) ? { target: "_blank", rel: "noopener" } : {}), kids)]
    : kids;
  const fig = el("figure", { class: "garden-item reveal" }, inner);
  if (p.crop && p.size) Object.assign(fig.dataset, { crop: "1", ratio: `${p.size[0]} / ${p.size[1]}` });
  return fig;
}
const isGarden = grid && grid.dataset.layout === "masonry";

if (!items.length) {
  grid.replaceWith(el("p", { class: "empty", text: grid.dataset.empty || "Nothing here yet." }));
} else {
  items.forEach((p, i) => {
    const card = isGarden ? renderGardenItem(p) : renderCard(p);
    card.style.animationDelay = `${i * 80}ms`;
    grid.append(card);
  });
  videos.forEach((v) => (watcher ? watcher.observe(v) : tryPlay(v)));
  if (isGarden) layoutGarden();
}

// Garden masonry: three even columns, each item spans as many 1px rows as it
// is tall (+ gap below). Items marked "crop": true (tall videos) are trimmed so
// their bottom lines up with the tallest neighbouring column.
function layoutGarden() {
  const GAP = 28;
  const all = () => [...grid.querySelectorAll(".garden-item")];
  const span = (it) => {
    it.style.gridRowEnd = "span 1";
    it.style.gridRowEnd = `span ${Math.ceil(it.getBoundingClientRect().height + GAP)}`;
  };
  const fit = () => {
    const items = all();
    const crops = items.filter((it) => it.dataset.crop);
    crops.forEach((it) => (it.querySelector("video, img").style.aspectRatio = it.dataset.ratio));
    items.forEach(span);
    const cols = getComputedStyle(grid).gridTemplateColumns.split(" ").length;
    if (cols < 2 || !crops.length) return;
    const others = items.filter((it) => !it.dataset.crop);
    const target = Math.max(...others.map((it) => it.getBoundingClientRect().bottom));
    crops.forEach((it) => {
      const m = it.querySelector("video, img");
      const r = m.getBoundingClientRect();
      const h = r.height + target - it.getBoundingClientRect().bottom;
      // keep the crop gentle: between square and the original tall shape
      const [w0, h0] = it.dataset.ratio.split(" / ").map(Number);
      const clamped = Math.min(Math.max(h, r.width), (r.width * h0) / w0);
      m.style.aspectRatio = `${r.width} / ${clamped}`;
      span(it);
    });
  };
  fit();
  window.addEventListener("resize", fit);
  if (document.fonts) document.fonts.ready.then(fit);
  grid.querySelectorAll("video, img").forEach((m) => m.addEventListener(m.tagName === "VIDEO" ? "loadedmetadata" : "load", fit));
}
