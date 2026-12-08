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
  const head = el("div", { class: "card-head" }, [
    el("h2", { class: "card-title", text: p.title }),
    el("span", { class: "badge", text: p.badge }),
  ]);
  const children = [frame, head, el("p", { class: "card-desc", text: p.description })];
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

if (!items.length) {
  grid.replaceWith(el("p", { class: "empty", text: grid.dataset.empty || "Nothing here yet." }));
} else {
  items.forEach((p, i) => {
    const card = renderCard(p);
    card.style.animationDelay = `${i * 80}ms`;
    grid.append(card);
  });
  videos.forEach((v) => (watcher ? watcher.observe(v) : tryPlay(v)));
}
