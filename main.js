// Renders project cards into #grid.
// index.html uses window.PROJECTS (projects.js); playground.html uses window.PLAYGROUND (playground.js).
// The lists are plain scripts, not fetched JSON, so the site also works when index.html is opened directly.

const grid = document.getElementById("grid");
const items = window[grid.dataset.source || "PROJECTS"] || [];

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

function renderVideo(p) {
  const video = el("video", {
    src: p.video,
    poster: p.cover,
    "aria-label": `${p.title} preview`,
    muted: "",
    loop: "",
    playsinline: "",
    preload: "metadata",
  });
  video.muted = true; // needed for autoplay in every browser
  if (!reduceMotion) {
    video.autoplay = true;
    video.setAttribute("autoplay", "");
  }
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
}

const nowDate = document.getElementById("now-date");
if (nowDate) nowDate.textContent = new Date().toLocaleDateString("en-US", { month: "short", year: "numeric" });
