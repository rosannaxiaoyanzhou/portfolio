// Case study interactions (moka-eva.html)
// Loop diagram: highlights each step in turn, like the original GIF.
(function () {
  const flow = document.querySelector(".cs-flow");
  if (!flow) return;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  // Each step lists the parts of the diagram that light up.
  const steps = [
    ["brief"],
    ["show", "a1"],
    ["accept", "a2", "ask"],
    ["sharpen", "a3", "ask"],
    ["loop"],
  ];
  const parts = flow.querySelectorAll("[data-part]");
  let i = 0, timer = null;
  function show(n) {
    parts.forEach((el) => el.classList.toggle("on", steps[n].includes(el.dataset.part)));
  }
  function tick() { show(i); i = i === steps.length - 1 ? 1 : i + 1; }
  if (reduce) { show(3); return; }
  const start = () => { if (!timer) { tick(); timer = setInterval(tick, 1200); } };
  const stop = () => { clearInterval(timer); timer = null; };
  if ("IntersectionObserver" in window) {
    new IntersectionObserver((es) => es.forEach((e) => (e.isIntersecting ? start() : stop())), { threshold: 0.3 }).observe(flow);
  } else start();
})();
