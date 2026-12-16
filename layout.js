// Shared sidebar + footer for every page.
// Edit your name, bio, menu and links here once; all pages update.

const SITE = {
  name: "Rosanna Zhou",
  kicker: "Product Designer who ships the code",
  bio: `I'm a product designer with a deep care for visual aesthetics. Recently I've been building + crafting...`,
  // Local time shown under the status line. Set city to "" to hide it.
  city: "Providence",
  timeZone: "America/New_York",
  // Status line at the bottom of the sidebar. Set to "" to hide it.
  now: `Listening to <a href="https://www.youtube.com/watch?v=zLlfsQcp6BU" target="_blank" rel="noopener">Paiwei Back Alley</a> by <em>Vinida</em>`,
  pages: [
    { href: "index.html", label: "Projects" },
    { href: "about.html", label: "About" },
    { href: "playground.html", label: "Garden" },
  ],
  links: [
    { href: "mailto:xz3226@nyu.edu", label: "Email" },
    { href: "https://www.linkedin.com/in/xiaoyanzhou20011231", label: "LinkedIn" },
    { href: "https://github.com/rosannaxiaoyanzhou", label: "GitHub" },
  ],
};

(function () {
  let here = location.pathname.split("/").pop() || "index.html";
  if (document.querySelector(".case")) here = "index.html";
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
          <p class="label">Find me at...</p>
          <p>${outbound}</p>
        </div>
      </div>
      ${SITE.now || SITE.city ? `<div class="sidebar-now">
        ${SITE.now ? `<p><span class="dot" aria-hidden="true"></span>${SITE.now}</p>` : ""}
        ${SITE.city ? `<p class="local-time">${SITE.city}, <time id="local-time"></time></p>` : ""}
      </div>` : ""}`;

    const clock = document.getElementById("local-time");
    if (clock) {
      const fmt = new Intl.DateTimeFormat("en-US", {
        timeZone: SITE.timeZone, hour: "numeric", minute: "2-digit", second: "2-digit",
      });
      const tick = () => { clock.textContent = fmt.format(new Date()); };
      tick();
      setInterval(tick, 1000);
    }
  }

  const footer = document.getElementById("footer");
  if (footer) {
    footer.innerHTML = `
      <p class="tagline">Hi neighbor, mind watering my plants?<br /><em>Let's grow something together :)</em></p>
      <div class="plants" id="plants"></div>
      <p class="copy">© ${new Date().getFullYear()} Xiaoyan (Rosanna) Zhou</p>`;
  }

})();
