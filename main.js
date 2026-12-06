// Renders project cards from a JSON file into #grid.
// index.html uses projects.json; playground.html uses playground.json.

const grid = document.getElementById("grid");
const source = grid.dataset.source || "projects.json";

function el(tag, attrs = {}, children = []) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === "text") node.textContent = v;
    else node.setAttribute(k, v);
  }
  node.append(...children);
  return node;
}

function renderCard(p) {
  const frame = el("div", { class: "frame" }, [
    el("img", { src: p.cover, alt: `${p.title} preview`, loading: "lazy" }),
  ]);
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

fetch(source)
  .then((r) => r.json())
  .then((items) => {
    if (!items.length) {
      grid.replaceWith(el("p", { class: "empty", text: grid.dataset.empty || "Nothing here yet." }));
      return;
    }
    items.forEach((p, i) => {
      const card = renderCard(p);
      card.style.animationDelay = `${i * 80}ms`;
      grid.append(card);
    });
  })
  .catch(() => {
    grid.textContent = "Projects could not load. If you opened this file directly, run it from a local server.";
  });

const nowDate = document.getElementById("now-date");
if (nowDate) nowDate.textContent = new Date().toLocaleDateString("en-US", { month: "short", year: "numeric" });
