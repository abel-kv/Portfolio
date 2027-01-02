import { createWheel } from "./wheel.js";

const VIEW_KEY = "abel-portfolio.view";
const stdRoot = document.getElementById("standard-view");
const stageEl = document.querySelector(".stage");
const overlayEl = document.querySelector(".overlay");
const buttons = [...document.querySelectorAll(".vs-btn")];

let loaded = false;

function esc(str = "") {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function projectParagraphs(project) {
  const lines = (project.lines || []).filter((l) => {
    const t = l.trim();
    if (!t) return false;
    if (t.startsWith("# ") || t.startsWith("### ")) return false;
    if (t.includes("\u0001IMG")) return false;
    if (t.startsWith("Built with ") || t.startsWith("[Visit](")) return false;
    return true;
  });
  return lines.join(" ");
}

const PROJECT_LAYERS = {
  orcus: ["ui", "api", "aiml", "sec", "data", "docker"],
  trustmed: ["ui", "api", "aiml", "sec", "bi", "data"],
  "trace-fund": ["ui", "api", "aiml", "sec", "bi", "data"],
  rans: ["ui", "api", "bi", "data", "docker"],
  blankspace: ["ui", "api", "aiml", "sec"],
};

const LAYER_LABELS_MAP = {
  ui: "UI",
  api: "API",
  aiml: "AI/ML",
  sec: "Security",
  bi: "Analytics & BI",
  data: "Data",
  docker: "Docker",
};

function initExplodedStack() {
  const track = document.getElementById("stdStackTrack");
  const readout = document.getElementById("stdStackReadout");
  const summary = document.getElementById("stdActiveSummary");
  const layerBtns = [...stdRoot.querySelectorAll(".std-layer-btn")];
  const planes = [...stdRoot.querySelectorAll(".std-plane")];
  const projectCards = [...stdRoot.querySelectorAll(".std-project-card")];
  if (!track) return;

  const LAYER_COLORS = {
    ui: "#38bdf8",
    api: "#a78bfa",
    aiml: "#f472b6",
    sec: "#fb7185",
    bi: "#fb923c",
    data: "#34d399",
    docker: "#fbbf24",
  };

  const LAYER_SUMMARIES = {
    all: "Showing all 7 layers",
    ui: "Lit: UI (React, TypeScript, Monaco)",
    api: "Lit: API (FastAPI, Node.js, REST / WS)",
    aiml: "Lit: AI/ML (Groq, Gemini, AI Triage, Fraud Graph)",
    sec: "Lit: Security (JWT, RBAC, SHA-256, Smart Contracts)",
    bi: "Lit: Analytics & BI (Power BI, Tableau, Dashboards)",
    data: "Lit: Data (SQLite, SQL, Blockchain Ledger)",
    docker: "Lit: Docker (Containers, Compose, Linux)",
  };

  let activeLayer = "all";
  document.body.dataset.stackActive = "all";

  function setActiveLayer(layer) {
    activeLayer = activeLayer === layer && layer !== "all" ? "all" : layer;
    document.body.dataset.stackActive = activeLayer;
    document.documentElement.style.setProperty(
      "--active-glow",
      LAYER_COLORS[activeLayer] || "#f3f1ec",
    );
    if (summary) summary.textContent = LAYER_SUMMARIES[activeLayer] || LAYER_SUMMARIES.all;

    layerBtns.forEach((btn) => {
      btn.setAttribute("aria-pressed", String(btn.dataset.filter === activeLayer));
    });

    planes.forEach((plane) => {
      plane.classList.toggle(
        "is-active",
        activeLayer !== "all" && plane.dataset.layer === activeLayer,
      );
    });

    projectCards.forEach((proj) => {
      const layers = (proj.dataset.layers || "").split(",");
      const lit = activeLayer !== "all" && layers.includes(activeLayer);
      proj.classList.toggle("is-lit", lit);
      proj.style.setProperty("--lit-color", LAYER_COLORS[activeLayer] || "#f3f1ec");

      proj.querySelectorAll(".std-layer-tag").forEach((tag) => {
        tag.classList.toggle("is-match", lit && tag.dataset.tag === activeLayer);
      });
    });
  }

  layerBtns.forEach((btn) => btn.addEventListener("click", () => setActiveLayer(btn.dataset.filter)));
  planes.forEach((plane) => {
    const select = () => setActiveLayer(plane.dataset.layer);
    plane.addEventListener("click", select);
    plane.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        select();
      }
    });
  });

  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let targetScroll = 0;
  let currentScroll = 0;
  let targetTiltX = 0;
  let targetTiltY = 0;
  let currentTiltX = 0;
  let currentTiltY = 0;

  function computeScroll() {
    const rect = track.getBoundingClientRect();
    const total = Math.max(1, rect.height - window.innerHeight);
    return Math.min(1, Math.max(0, -rect.top / total));
  }

  window.addEventListener(
    "scroll",
    () => {
      targetScroll = computeScroll();
    },
    { passive: true },
  );
  targetScroll = computeScroll();
  currentScroll = targetScroll;

  const stage = track.querySelector(".std-stack-stage");
  if (stage && !reduced) {
    stage.addEventListener(
      "pointermove",
      (e) => {
        const rect = stage.getBoundingClientRect();
        targetTiltX = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
        targetTiltY = ((e.clientY - rect.top) / rect.height - 0.5) * -2;
      },
      { passive: true },
    );
    stage.addEventListener("pointerleave", () => {
      targetTiltX = 0;
      targetTiltY = 0;
    });
  }

  function animateStack() {
    if (document.body.classList.contains("is-standard")) {
      const ease = reduced ? 1 : 0.11;
      currentScroll += (targetScroll - currentScroll) * ease;
      currentTiltX += (targetTiltX - currentTiltX) * 0.08;
      currentTiltY += (targetTiltY - currentTiltY) * 0.08;

      document.documentElement.style.setProperty("--stack-scroll", currentScroll.toFixed(4));
      document.documentElement.style.setProperty("--tilt-x", currentTiltX.toFixed(4));
      document.documentElement.style.setProperty("--tilt-y", currentTiltY.toFixed(4));
      if (readout) readout.textContent = `Explode: ${Math.round(currentScroll * 100)}%`;
    }
    requestAnimationFrame(animateStack);
  }
  requestAnimationFrame(animateStack);
}

function initStandardWheel(content, stack, snapshot) {
  const host = document.getElementById("stdWheel");
  if (!host) return;

  const projects = content.projects || [];
  const wheelItems = [
    { label: "whoami", tile: "about", target: "#stdHeroSection" },
    { label: "stack/", tile: "stack", target: "#stdStackTrack" },
    ...projects.map((p) => ({
      label: p.repo,
      src: p.images?.[0]?.file || "",
      pushed: p.pushed,
      target: `#std-proj-${p.repo}`,
    })),
    { label: "work/", tile: "work", target: "#std-experience" },
    { label: "talks/", tile: "talks", target: "#std-certs" },
    { label: "skills/", tile: "themes", target: "#std-skills" },
  ];

  let scrollingByClick = false;
  let scrollUnlockTimer = 0;

  const stdWheel = createWheel(host, {
    items: wheelItems,
    days: snapshot?.contributions?.days || [],
    palettes: content.palettes || [],
    stack,
    initial: 0,
    onPick(item) {
      const el = document.querySelector(item.target);
      if (!el) return;
      scrollingByClick = true;
      clearTimeout(scrollUnlockTimer);
      el.scrollIntoView({ behavior: "smooth", block: "start" });
      scrollUnlockTimer = setTimeout(() => {
        scrollingByClick = false;
      }, 750);
    },
  });

  host.classList.add("is-in");
  stdWheel.form();

  let lastIdx = 0;
  let ticking = false;
  function syncWheelToScroll() {
    ticking = false;
    if (!document.body.classList.contains("is-standard") || scrollingByClick) return;
    const focusY = window.innerHeight * 0.38;
    let bestIdx = 0;
    let bestDist = Infinity;

    wheelItems.forEach((item, idx) => {
      const el = document.querySelector(item.target);
      if (!el) return;
      const rect = el.getBoundingClientRect();
      // Distance from section/card to viewport focus line (0 if focusY is inside rect)
      const dist =
        focusY >= rect.top && focusY <= rect.bottom
          ? Math.abs(focusY - (rect.top + Math.min(rect.height, window.innerHeight) * 0.35)) * 0.25
          : Math.min(Math.abs(rect.top - focusY), Math.abs(rect.bottom - focusY));
      if (dist < bestDist) {
        bestDist = dist;
        bestIdx = idx;
      }
    });

    if (bestIdx !== lastIdx) {
      lastIdx = bestIdx;
      stdWheel.select(bestIdx);
    }
  }

  window.addEventListener(
    "scroll",
    () => {
      if (!ticking) {
        requestAnimationFrame(syncWheelToScroll);
        ticking = true;
      }
    },
    { passive: true },
  );
}

function initScrollAnimations() {
  const bar = document.getElementById("stdProgress");
  const targets = [...stdRoot.querySelectorAll(".std-reveal")];

  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-in");
          observer.unobserve(entry.target);
        }
      }
    },
    { threshold: 0.1, rootMargin: "0px 0px -30px 0px" },
  );
  targets.forEach((el) => observer.observe(el));

  const onScroll = () => {
    if (!document.body.classList.contains("is-standard") || !bar) return;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const pct = max > 0 ? Math.min(100, Math.max(0, (window.scrollY / max) * 100)) : 0;
    bar.style.width = `${pct.toFixed(1)}%`;
  };
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });
}

async function renderStandard() {
  if (loaded || !stdRoot) return;
  loaded = true;
  try {
    const [contentRes, stackRes, snapRes] = await Promise.all([
      fetch("content.json"),
      fetch("stack.json").catch(() => null),
      fetch("/github-snapshot.json").catch(() => null),
    ]);
    const content = await contentRes.json();
    const stack = stackRes && stackRes.ok ? await stackRes.json() : null;
    const snapshot = snapRes && snapRes.ok ? await snapRes.json() : null;

    const bioLines = (content.about?.lines || []).filter(
      (l) => l.trim() && !l.startsWith("# ") && !l.startsWith("["),
    );
    const links = (content.about?.lines || [])
      .map((l) => l.match(/^\[([^\]]+)\]\(([^)]+)\)$/))
      .filter(Boolean)
      .map((m) => ({ label: m[1], url: m[2] }));

    const projects = content.projects || [];
    const work = content.work || [];
    const certs = content.talks || [];
    const langs = stack?.languages || [];

    stdRoot.innerHTML = `
      <div class="std-progress-track" aria-hidden="true"><div id="stdProgress" class="std-progress-bar"></div></div>
      <div class="std-shell">
        <header class="std-topbar">
          <a class="std-brand" href="/">abelkv.dev</a>
          <nav class="std-nav">
            <a href="#std-projects">Projects</a>
            <a href="#std-experience">Experience</a>
            <a href="#std-certs">Certifications</a>
            <a href="#std-skills">Skills</a>
          </nav>
        </header>

        <section id="stdHeroSection" class="std-hero">
          <div class="std-hero-text">
            <p class="std-eyebrow">AI/ML Engineer &amp; Full-Stack Developer</p>
            <h1 class="std-title">Abel K Varughese</h1>
            <p class="std-bio">${esc(bioLines[0] || "")}</p>
            <p class="std-meta">${esc(bioLines[1] || "")}</p>
            <div class="std-actions">
              <a class="std-btn-primary" href="/site/assets/resume.pdf" target="_blank" rel="noopener">Resume PDF</a>
              <a class="std-btn-outline" href="mailto:abelkvarughese100@gmail.com">Email Me</a>
              ${links
                .filter((l) => l.label !== "Resume PDF")
                .map(
                  (l) =>
                    `<a class="std-btn-outline" href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.label)}</a>`,
                )
                .join("")}
            </div>
          </div>
          <div class="std-hero-avatar">
            <img src="assets/avatar.png" alt="Abel K Varughese" />
          </div>
        </section>

        <div id="stdStackTrack" class="std-stack-track">
          <section class="std-stack-stage" aria-label="Exploded system stack">
            <div class="std-stack-topbar">
              <span class="std-stack-mono">System Architecture</span>
              <span class="std-stack-mono" id="stdStackReadout">Explode: 0%</span>
            </div>

            <div class="std-stack-intro">
              <div class="std-stack-mono">Scroll to separate · Move cursor to orbit</div>
              <h2>Exploded<br />Stack</h2>
              <p>
                Seven translucent tiers pull apart along a live data bus as you scroll.
                Select any layer to highlight the projects wired into it.
              </p>
              <div class="std-stack-metrics">
                <span class="std-stack-pill">7 Tiers</span>
                <span class="std-stack-pill">4 Live Builds</span>
                <span class="std-stack-pill">Interactive 3D</span>
              </div>
            </div>

            <div class="std-viewport-3d">
              <div class="std-assembly-3d">
                <div class="std-stack-base" aria-hidden="true"></div>
                <div class="std-core-spine" aria-hidden="true"></div>
                <div class="std-bus-rails" aria-hidden="true">
                  <div class="std-bus-rail r1"><span class="std-bus-pulse"></span></div>
                  <div class="std-bus-rail r2"><span class="std-bus-pulse"></span></div>
                  <div class="std-bus-rail r3"><span class="std-bus-pulse"></span></div>
                  <div class="std-bus-rail r4"><span class="std-bus-pulse"></span></div>
                </div>

                <div class="std-plane" data-layer="ui" tabindex="0" role="button" aria-label="UI layer">
                  <div class="std-plane-corners" aria-hidden="true"></div>
                  <div class="std-plane-pins" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div>
                  <div class="std-plane-top">
                    <span class="std-plane-badge"><i class="std-plane-pulse-dot"></i>01 / UI</span>
                    <span>Edge · 60fps</span>
                  </div>
                  <div class="std-plane-mid">
                    <span>IDE &amp; Client Surface</span>
                    <span class="std-plane-bars"><i></i><i></i><i></i><i></i></span>
                  </div>
                  <div class="std-plane-tools">
                    <span class="std-plane-chip">React</span><span class="std-plane-chip">TypeScript</span><span class="std-plane-chip">Monaco</span>
                  </div>
                </div>

                <div class="std-plane" data-layer="api" tabindex="0" role="button" aria-label="API layer">
                  <div class="std-plane-corners" aria-hidden="true"></div>
                  <div class="std-plane-pins" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div>
                  <div class="std-plane-top">
                    <span class="std-plane-badge"><i class="std-plane-pulse-dot"></i>02 / API</span>
                    <span>Gateway · 14ms</span>
                  </div>
                  <div class="std-plane-mid">
                    <span>Auth &amp; Service Routing</span>
                    <span class="std-plane-bars"><i></i><i></i><i></i><i></i></span>
                  </div>
                  <div class="std-plane-tools">
                    <span class="std-plane-chip">FastAPI</span><span class="std-plane-chip">Node.js</span><span class="std-plane-chip">JWT / RBAC</span>
                  </div>
                </div>

                <div class="std-plane" data-layer="aiml" tabindex="0" role="button" aria-label="AI/ML layer">
                  <div class="std-plane-corners" aria-hidden="true"></div>
                  <div class="std-plane-pins" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div>
                  <div class="std-plane-top">
                    <span class="std-plane-badge"><i class="std-plane-pulse-dot"></i>03 / AI·ML</span>
                    <span>Inference</span>
                  </div>
                  <div class="std-plane-mid">
                    <span>LLM Gateway &amp; Graph AI</span>
                    <span class="std-plane-bars"><i></i><i></i><i></i><i></i></span>
                  </div>
                  <div class="std-plane-tools">
                    <span class="std-plane-chip">Groq · Gemini</span><span class="std-plane-chip">AI Triage</span><span class="std-plane-chip">Fraud Graph</span>
                  </div>
                </div>

                <div class="std-plane" data-layer="sec" tabindex="0" role="button" aria-label="Security layer">
                  <div class="std-plane-corners" aria-hidden="true"></div>
                  <div class="std-plane-pins" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div>
                  <div class="std-plane-top">
                    <span class="std-plane-badge"><i class="std-plane-pulse-dot"></i>04 / SEC</span>
                    <span>Trust · Audit</span>
                  </div>
                  <div class="std-plane-mid">
                    <span>RBAC, Hashing &amp; Contracts</span>
                    <span class="std-plane-bars"><i></i><i></i><i></i><i></i></span>
                  </div>
                  <div class="std-plane-tools">
                    <span class="std-plane-chip">JWT</span><span class="std-plane-chip">RBAC</span><span class="std-plane-chip">SHA-256</span>
                  </div>
                </div>

                <div class="std-plane" data-layer="bi" tabindex="0" role="button" aria-label="Analytics and BI layer">
                  <div class="std-plane-corners" aria-hidden="true"></div>
                  <div class="std-plane-pins" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div>
                  <div class="std-plane-top">
                    <span class="std-plane-badge"><i class="std-plane-pulse-dot"></i>05 / BI</span>
                    <span>Insights</span>
                  </div>
                  <div class="std-plane-mid">
                    <span>Telemetry &amp; Dashboards</span>
                    <span class="std-plane-bars"><i></i><i></i><i></i><i></i></span>
                  </div>
                  <div class="std-plane-tools">
                    <span class="std-plane-chip">Power BI</span><span class="std-plane-chip">Tableau</span><span class="std-plane-chip">Pandas</span>
                  </div>
                </div>

                <div class="std-plane" data-layer="data" tabindex="0" role="button" aria-label="Data layer">
                  <div class="std-plane-corners" aria-hidden="true"></div>
                  <div class="std-plane-pins" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div>
                  <div class="std-plane-top">
                    <span class="std-plane-badge"><i class="std-plane-pulse-dot"></i>06 / DATA</span>
                    <span>Storage</span>
                  </div>
                  <div class="std-plane-mid">
                    <span>Relational &amp; Hash Ledger</span>
                    <span class="std-plane-bars"><i></i><i></i><i></i><i></i></span>
                  </div>
                  <div class="std-plane-tools">
                    <span class="std-plane-chip">SQLite</span><span class="std-plane-chip">SQL</span><span class="std-plane-chip">Ledger</span>
                  </div>
                </div>

                <div class="std-plane" data-layer="docker" tabindex="0" role="button" aria-label="Docker layer">
                  <div class="std-plane-corners" aria-hidden="true"></div>
                  <div class="std-plane-pins" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div>
                  <div class="std-plane-top">
                    <span class="std-plane-badge"><i class="std-plane-pulse-dot"></i>07 / DOCKER</span>
                    <span>Runtime · UP</span>
                  </div>
                  <div class="std-plane-mid">
                    <span>Isolated Workspaces</span>
                    <span class="std-plane-bars"><i></i><i></i><i></i><i></i></span>
                  </div>
                  <div class="std-plane-tools">
                    <span class="std-plane-chip">Docker</span><span class="std-plane-chip">Compose</span><span class="std-plane-chip">Linux</span>
                  </div>
                </div>
              </div>
            </div>

            <nav class="std-layer-index" aria-label="Filter projects by stack layer">
              <button class="std-layer-btn" style="--layer-color:#f3f1ec" data-filter="all" aria-pressed="true">
                <span>All Layers</span><span class="std-stack-mono">7/7</span>
              </button>
              <button class="std-layer-btn" style="--layer-color:#38bdf8" data-filter="ui" aria-pressed="false">
                <span>UI</span><span class="std-dot"></span>
              </button>
              <button class="std-layer-btn" style="--layer-color:#a78bfa" data-filter="api" aria-pressed="false">
                <span>API</span><span class="std-dot"></span>
              </button>
              <button class="std-layer-btn" style="--layer-color:#f472b6" data-filter="aiml" aria-pressed="false">
                <span>AI / ML</span><span class="std-dot"></span>
              </button>
              <button class="std-layer-btn" style="--layer-color:#fb7185" data-filter="sec" aria-pressed="false">
                <span>Security</span><span class="std-dot"></span>
              </button>
              <button class="std-layer-btn" style="--layer-color:#fb923c" data-filter="bi" aria-pressed="false">
                <span>Analytics &amp; BI</span><span class="std-dot"></span>
              </button>
              <button class="std-layer-btn" style="--layer-color:#34d399" data-filter="data" aria-pressed="false">
                <span>Data</span><span class="std-dot"></span>
              </button>
              <button class="std-layer-btn" style="--layer-color:#fbbf24" data-filter="docker" aria-pressed="false">
                <span>Docker</span><span class="std-dot"></span>
              </button>
            </nav>
          </section>
        </div>

        <section id="std-projects" class="std-section">
          <div class="std-sec-head-row">
            <div class="std-sec-head">
              <span class="std-eyebrow">01 / Selected Work</span>
              <h2>Projects &amp; Layer Coverage</h2>
            </div>
            <span class="std-stack-mono" id="stdActiveSummary">Showing all layers</span>
          </div>
          <div class="std-grid-2">
            ${projects
              .map((p, idx) => {
                const shot = p.images?.[0]?.file || "";
                const longDesc = projectParagraphs(p) || p.description;
                const layers = PROJECT_LAYERS[p.repo] || ["ui", "api"];
                return `
                  <article id="std-proj-${esc(p.repo)}" class="std-card std-project-card std-reveal" data-layers="${layers.join(",")}" style="transition-delay:${idx * 70}ms">
                    ${shot ? `<div class="std-shot"><img src="${esc(shot)}" alt="${esc(p.repo)}" loading="lazy" /></div>` : ""}
                    <div class="std-card-body">
                      <div class="std-card-top">
                        <h3>${esc(p.repo)}</h3>
                        <span class="std-tag">${esc(p.tag || p.language || "")}</span>
                      </div>
                      <p class="std-card-sub">${esc(p.description || "")}</p>
                      <p class="std-card-desc">${esc(longDesc)}</p>
                      <div class="std-chips">
                        ${(p.stack || []).map((s) => `<span>${esc(s)}</span>`).join("")}
                      </div>
                      <div class="std-layer-tags">
                        ${layers.map((l) => `<span class="std-layer-tag" data-tag="${l}">${LAYER_LABELS_MAP[l] || l}</span>`).join("")}
                      </div>
                      <div class="std-card-foot">
                        <a href="${esc(p.url)}" target="_blank" rel="noopener">View Repository →</a>
                        ${p.liveUrl ? `<a href="${esc(p.liveUrl)}" target="_blank" rel="noopener" style="margin-left:14px">Live Site ↗</a>` : ""}
                      </div>
                    </div>
                  </article>
                `;
              })
              .join("")}
          </div>
        </section>

        <section id="std-experience" class="std-section">
          <div class="std-sec-head">
            <span class="std-eyebrow">02 / Career &amp; Education</span>
            <h2>Experience &amp; Education</h2>
          </div>
          <div class="std-list">
            ${work
              .map(
                (w, idx) => `
                <article class="std-row-card std-reveal" style="transition-delay:${idx * 70}ms">
                  <div class="std-row-head">
                    <div>
                      <h3>${esc(w.title)}</h3>
                      <p class="std-org">${esc(w.org)}${w.where ? ` · ${esc(w.where)}` : ""}</p>
                    </div>
                    <span class="std-when">${esc(w.when)}</span>
                  </div>
                  <p class="std-card-desc">${esc(w.desc)}</p>
                  ${
                    w.url
                      ? `<div class="std-card-foot"><a href="${esc(w.url)}" target="_blank" rel="noopener">View Certificate →</a></div>`
                      : ""
                  }
                </article>
              `,
              )
              .join("")}
          </div>
        </section>

        <section id="std-certs" class="std-section">
          <div class="std-sec-head">
            <span class="std-eyebrow">03 / Credentials</span>
            <h2>Certifications &amp; Training</h2>
          </div>
          <div class="std-grid-2">
            ${certs
              .map((c, idx) => {
                const thumb = c.photo || c.photos?.[0] || "";
                return `
                  <article class="std-card std-reveal" style="transition-delay:${idx * 70}ms">
                    ${thumb ? `<div class="std-shot"><img src="${esc(thumb)}" alt="${esc(c.name)}" loading="lazy" /></div>` : ""}
                    <div class="std-card-body">
                      <div class="std-card-top">
                        <h3>${esc(c.name)}</h3>
                        <span class="std-tag">${esc(c.when)}</span>
                      </div>
                      <p class="std-org">${esc(c.place)}</p>
                      <p class="std-card-desc">${esc(c.desc)}</p>
                      ${
                        c.url
                          ? `<div class="std-card-foot"><a href="${esc(c.url)}" target="_blank" rel="noopener">Open Certificate PDF →</a></div>`
                          : ""
                      }
                    </div>
                  </article>
                `;
              })
              .join("")}
          </div>
        </section>

        ${
          langs.length
            ? `
          <section id="std-skills" class="std-section">
            <div class="std-sec-head">
              <span class="std-eyebrow">04 / Technical Profile</span>
              <h2>Languages &amp; Stack</h2>
            </div>
            <div class="std-chips std-chips-lg">
              ${langs.map((l) => `<span>${esc(l.name)}</span>`).join("")}
              <span>FastAPI</span>
              <span>React</span>
              <span>TypeScript</span>
              <span>Python</span>
              <span>SQL / PostgreSQL</span>
              <span>Power BI &amp; Tableau</span>
              <span>Docker &amp; Linux</span>
            </div>
          </section>
        `
            : ""
        }

        <footer class="std-footer">
          <span>© ${new Date().getFullYear()} Abel K Varughese</span>
          <button type="button" class="std-switch-dev" id="stdToDev">Switch to Developer View →</button>
        </footer>
      </div>
      <aside id="stdWheel" class="std-wheel wheel" aria-label="Section navigator wheel"></aside>
    `;

    document.getElementById("stdToDev")?.addEventListener("click", () => setView("developer"));
    initScrollAnimations();
    initExplodedStack();
    initStandardWheel(content, stack, snapshot);
  } catch (err) {
    stdRoot.innerHTML = `<div class="std-shell"><p>Could not load portfolio data.</p></div>`;
  }
}

function setView(mode) {
  const isStd = mode === "standard";
  document.body.classList.toggle("is-standard", isStd);
  if (stageEl) stageEl.hidden = isStd;
  if (overlayEl) overlayEl.hidden = isStd;
  if (stdRoot) stdRoot.hidden = !isStd;

  buttons.forEach((btn) => {
    btn.classList.toggle("is-active", btn.dataset.view === mode);
  });

  try {
    localStorage.setItem(VIEW_KEY, mode);
  } catch {}

  if (isStd) {
    renderStandard();
    window.scrollTo(0, 0);
  }
}

buttons.forEach((btn) => {
  btn.addEventListener("click", () => {
    setView(btn.dataset.view === "standard" ? "standard" : "developer");
  });
});

const paramView = new URLSearchParams(window.location.search).get("view");
let initial = "developer";
try {
  initial = paramView === "standard" || paramView === "developer"
    ? paramView
    : localStorage.getItem(VIEW_KEY) || "developer";
} catch {}

setView(initial === "standard" ? "standard" : "developer");
