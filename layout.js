// Shared sidebar + footer for every page.
// Edit your name, bio, menu and links here once; all pages update.

const SITE = {
  name: "Rosanna Zhou",
  kicker: "Product designer · Vibe coder",
  bio: `I design products that align user value with business impact, and lately I build them too.
        Previously designed web &amp; brand at <a href="https://www.loft.design/" target="_blank" rel="noopener">Loft&nbsp;Design</a>.`,
  pages: [
    { href: "index.html", label: "01. My Work" },
    { href: "about.html", label: "02. About Me" },
    { href: "playground.html", label: "03. Playground" },
  ],
  links: [
    { href: "mailto:xz3226@nyu.edu", label: "Email" },
    { href: "https://www.linkedin.com/", label: "LinkedIn" },
    { href: "https://github.com/rosannaxiaoyanzhou", label: "GitHub" },
    { href: "https://rosannazhou.com/", label: "Old portfolio" },
  ],
};

(function () {
  const here = location.pathname.split("/").pop() || "index.html";
  const ext = (href) => (/^https?:/.test(href) ? ' target="_blank" rel="noopener"' : "");

  const nav = SITE.pages
    .map((p) => {
      const active = p.href === here ? ' class="active" aria-current="page"' : "";
      return `<li><a href="${p.href}"${active}><span>${p.label}</span><span aria-hidden="true">→</span></a></li>`;
    })
    .join("");

  const outbound = SITE.links.map((l) => `<a href="${l.href}"${ext(l.href)}>${l.label}</a>`).join(", ");

  const sidebar = document.getElementById("sidebar");
  if (sidebar) {
    sidebar.innerHTML = `
      <div class="sidebar-top">
        <a href="index.html" class="mark" aria-label="Rosanna Zhou, home"><img src="assets/logo.png" alt="" width="52" height="52" /></a>
        <p class="name">${SITE.name}</p>
        <p class="kicker">${SITE.kicker}</p>
        <p class="bio">${SITE.bio}</p>
        <nav class="explore" aria-label="Main">
          <p class="label">Explore</p>
          <ul>${nav}</ul>
        </nav>
        <div class="outbound">
          <p class="label">Outbound</p>
          <p>${outbound}</p>
        </div>
      </div>
      <p class="clock"><span id="clock">--:--:--</span> <span class="tz">NYC</span></p>`;
  }

  const footer = document.getElementById("footer");
  if (footer) {
    footer.innerHTML = `
      <p class="tagline">Good ideas deserve to be clicked on.<br /><em>Let's build one together.</em></p>
      <ul class="links">${SITE.links.map((l) => `<li><a href="${l.href}"${ext(l.href)}>${l.label}</a></li>`).join("")}</ul>
      <ul class="links">
        ${SITE.pages.map((p) => `<li><a href="${p.href}">${p.label.replace(/^\d+\.\s*/, "")}</a></li>`).join("")}
        <li><a href="#">↑ Back to top</a></li>
      </ul>
      <p class="copy">© ${new Date().getFullYear()} Xiaoyan (Rosanna) Zhou</p>`;
  }

  // Live New York clock
  const clock = document.getElementById("clock");
  if (clock) {
    const fmt = new Intl.DateTimeFormat("en-US", {
      hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true, timeZone: "America/New_York",
    });
    const tick = () => (clock.textContent = fmt.format(new Date()));
    tick();
    setInterval(tick, 1000);
  }

})();
