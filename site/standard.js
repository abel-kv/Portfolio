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

function initSculptureStage() {
  const track = document.getElementById("stdSculptTrack");
  const canvas = document.getElementById("stdHeroCanvas");
  if (!track || !canvas) return;

  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let targetProgress = 0;
  let currentProgress = 0;

  function computeProgress() {
    const rect = track.getBoundingClientRect();
    const total = Math.max(1, rect.height - window.innerHeight);
    return Math.min(1, Math.max(0, -rect.top / total));
  }

  window.addEventListener(
    "scroll",
    () => {
      targetProgress = computeProgress();
    },
    { passive: true },
  );
  targetProgress = computeProgress();
  currentProgress = targetProgress;

  import("https://unpkg.com/three@0.170.0/build/three.module.js")
    .then((THREE) => {
      const renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
      });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.2;

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
      const BASE_Z = 6.6;
      const PUSH_Z = 3.1;
      camera.position.set(0, 0.15, BASE_Z);

      scene.add(new THREE.AmbientLight(0xffffff, 0.42));

      const keyLight = new THREE.DirectionalLight(0xf6f3ea, 2.5);
      keyLight.position.set(4, 5.5, 4.5);
      scene.add(keyLight);

      const rimLight = new THREE.DirectionalLight(0x7dd3fc, 1.15);
      rimLight.position.set(-4.5, -2.5, -3.5);
      scene.add(rimLight);

      const sculpture = new THREE.Group();

      const alloyMat = new THREE.MeshStandardMaterial({
        color: 0xe6e2d8,
        metalness: 0.72,
        roughness: 0.28,
      });

      const darkSteelMat = new THREE.MeshStandardMaterial({
        color: 0x2b303a,
        metalness: 0.85,
        roughness: 0.35,
      });

      const ringInner = new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.045, 16, 96), alloyMat);
      ringInner.rotation.x = Math.PI * 0.25;
      sculpture.add(ringInner);

      const ringOuter = new THREE.Mesh(new THREE.TorusGeometry(1.62, 0.025, 12, 120), darkSteelMat);
      ringOuter.rotation.y = Math.PI * 0.35;
      sculpture.add(ringOuter);

      const coreWire = new THREE.Mesh(
        new THREE.IcosahedronGeometry(0.76, 1),
        new THREE.MeshBasicMaterial({ color: 0xf3f1ec, wireframe: true, transparent: true, opacity: 0.28 })
      );
      sculpture.add(coreWire);

      const coreSolid = new THREE.Mesh(new THREE.OctahedronGeometry(0.46, 0), alloyMat);
      sculpture.add(coreSolid);

      const nodeGroup = new THREE.Group();
      const nodeCoords = [
        [0, 1.25, 0],
        [1.05, 0.45, 0.55],
        [-1.05, 0.35, -0.45],
        [0.65, -0.95, -0.65],
        [-0.7, -0.85, 0.7],
        [0, 0.1, 1.25],
        [0.15, -0.15, -1.2],
      ];

      const nodeGeo = new THREE.SphereGeometry(0.085, 16, 16);
      const nodeVectors = nodeCoords.map(([x, y, z], idx) => {
        const mesh = new THREE.Mesh(nodeGeo, idx === 0 ? alloyMat : darkSteelMat);
        mesh.position.set(x, y, z);
        nodeGroup.add(mesh);
        return new THREE.Vector3(x, y, z);
      });

      const edgePairs = [
        [0, 1], [0, 2], [0, 5], [1, 3], [1, 5],
        [2, 4], [2, 6], [3, 4], [3, 6], [4, 5], [5, 6],
      ];
      const edgePositions = [];
      for (const [a, b] of edgePairs) {
        edgePositions.push(...nodeVectors[a].toArray(), ...nodeVectors[b].toArray());
      }
      const edgeGeo = new THREE.BufferGeometry();
      edgeGeo.setAttribute("position", new THREE.Float32BufferAttribute(edgePositions, 3));
      const edges = new THREE.LineSegments(
        edgeGeo,
        new THREE.LineBasicMaterial({ color: 0xf3f1ec, transparent: true, opacity: 0.45 })
      );
      nodeGroup.add(edges);
      sculpture.add(nodeGroup);

      const texCanvas = document.createElement("canvas");
      texCanvas.width = 2048;
      texCanvas.height = 160;
      const ctx = texCanvas.getContext("2d");
      ctx.clearRect(0, 0, texCanvas.width, texCanvas.height);
      ctx.fillStyle = "rgba(243, 241, 236, 0.85)";
      ctx.font = "600 44px ui-monospace, SFMono-Regular, Menlo, monospace";
      ctx.textBaseline = "middle";
      const tokens = ["{ AST }", "  //  ", "fn main()", "  ·  ", "0x7F", "  ·  ", "</>", "  ·  ", "λx.x", "  ·  "];
      let x = 24;
      while (x < texCanvas.width) {
        const tok = tokens[Math.floor(x / 180) % tokens.length];
        ctx.fillText(tok, x, texCanvas.height / 2);
        x += ctx.measureText(tok).width + 36;
      }
      const syntaxTex = new THREE.CanvasTexture(texCanvas);
      syntaxTex.wrapS = THREE.RepeatWrapping;
      syntaxTex.wrapT = THREE.ClampToEdgeWrapping;
      syntaxTex.repeat.set(2, 1);

      const syntaxBand = new THREE.Mesh(
        new THREE.CylinderGeometry(1.92, 1.92, 0.24, 96, 1, true),
        new THREE.MeshBasicMaterial({
          map: syntaxTex,
          transparent: true,
          opacity: 0.72,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      );
      syntaxBand.rotation.z = 0.22;
      sculpture.add(syntaxBand);

      scene.add(sculpture);

      function resize() {
        const rect = canvas.getBoundingClientRect();
        const w = Math.max(1, rect.width);
        const h = Math.max(1, rect.height);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h, false);
      }
      resize();
      window.addEventListener("resize", resize, { passive: true });

      const pointer = { x: 0, y: 0 };
      if (!reduced) {
        window.addEventListener(
          "pointermove",
          (e) => {
            pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
            pointer.y = (e.clientY / window.innerHeight) * 2 - 1;
          },
          { passive: true },
        );
      }

      function render() {
        if (document.body.classList.contains("is-standard")) {
          currentProgress = reduced
            ? targetProgress
            : currentProgress + (targetProgress - currentProgress) * 0.12;

          document.documentElement.style.setProperty("--sculpt-scroll", currentProgress.toFixed(4));

          camera.position.z = BASE_Z - currentProgress * PUSH_Z;
          camera.position.y = 0.15 + (currentProgress - 0.5) * -0.4;

          sculpture.rotation.y = currentProgress * Math.PI * 1.1 + pointer.x * 0.28;
          sculpture.rotation.x = (currentProgress - 0.5) * 0.32 - pointer.y * 0.16;

          ringInner.rotation.z = currentProgress * Math.PI * 1.5;
          ringOuter.rotation.x = currentProgress * Math.PI * 0.9;
          coreSolid.rotation.y = -currentProgress * Math.PI * 2;
          syntaxBand.rotation.y = currentProgress * Math.PI * 1.35;

          const spread = 1 + currentProgress * 0.22;
          nodeGroup.scale.setScalar(spread);

          renderer.render(scene, camera);
        }
        requestAnimationFrame(render);
      }
      requestAnimationFrame(render);
    })
    .catch(() => {});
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
    const [contentRes, stackRes] = await Promise.all([
      fetch("content.json"),
      fetch("stack.json").catch(() => null),
    ]);
    const content = await contentRes.json();
    const stack = stackRes && stackRes.ok ? await stackRes.json() : null;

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

        <section class="std-hero">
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

        <div id="stdSculptTrack" class="std-sculpt-track">
          <section class="std-sculpt-stage" aria-label="Sculptural showcase">
            <canvas class="std-webgl-bg" id="stdHeroCanvas" aria-hidden="true"></canvas>

            <header class="std-sculpt-topbar">
              <span class="std-sculpt-mono">About the craft</span>
              <div class="std-sculpt-emblem" aria-hidden="true">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                  <circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="1.4" />
                  <path d="M12 3a9 9 0 0 1 0 18V3Z" fill="currentColor" opacity="0.7" />
                </svg>
              </div>
              <span class="std-sculpt-mono" style="justify-self: end;">Index 2026</span>
            </header>

            <p class="std-sculpt-note">
              Systems conceived as quiet instruments—where latency, intelligence, and
              full-stack discipline hold the frame without ornament.
            </p>

            <div class="std-sculpt-spacer" aria-hidden="true"></div>

            <div class="std-sculpt-title">
              <div class="std-sculpt-mono" style="margin-bottom: 0.6rem;">Selected Works</div>
              <h2 class="std-sculpt-serif">Monolith<br />Systems</h2>
            </div>

            <a class="std-ripple-cta" href="#std-projects">Inspect builds</a>
          </section>
        </div>

        <section id="std-projects" class="std-section">
          <div class="std-sec-head">
            <span class="std-eyebrow">01 / Selected Work</span>
            <h2>Projects</h2>
          </div>
          <div class="std-grid-2">
            ${projects
              .map((p, idx) => {
                const shot = p.images?.[0]?.file || "";
                const longDesc = projectParagraphs(p) || p.description;
                return `
                  <article class="std-card std-reveal" style="transition-delay:${idx * 70}ms">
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
                      <div class="std-card-foot">
                        <a href="${esc(p.url)}" target="_blank" rel="noopener">View Repository →</a>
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
    `;

    document.getElementById("stdToDev")?.addEventListener("click", () => setView("developer"));
    initScrollAnimations();
    initSculptureStage();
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
