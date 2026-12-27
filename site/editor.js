import { createArchive } from "./archive.js";
import { createWatch } from "./watch.js";
import { createBar } from "./bar.js";
import { createWheel } from "./wheel.js";
import { createTerminal } from "./terminal.js";
import { createBlueprint } from "./blueprint.js";
import { createTips } from "./tip.js";
import { createLightbox } from "./lightbox.js";

const $ = (selector) => document.querySelector(selector);
const make = (tag, className, text) => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
};
const key = (value) => String(value).toLowerCase().replace(/[^a-z0-9]/g, "");
const fmt = (value) => Math.round(value).toLocaleString("en-US").replace(/,/g, "'");
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const narrow = matchMedia("(max-width: 700px)");
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const editor = $(".editor");
const wheelHost = $(".wheel");
const buffer = $(".buffer");
const winbar = $(".winbar");
const tabline = $(".tabline");
const tabFile = $(".tab-file");
const tabToggle = $(".tab-toggle");
const barHost = $(".bar");
const cmdNode = $(".bar .cmd");

const load = (url) =>
  fetch(url).then((response) => {
    if (!response.ok) throw new Error(`${url}: ${response.status}`);
    return response.json();
  });
const [content, themeData, snapshot, stack, months] = await Promise.all([load("content.json"), load("/themes.json"), load("/github-snapshot.json"), load("stack.json").catch(() => null), load("months.json").catch(() => null)]);
const themes = themeData.themes;
const palettes = new Map(content.palettes.map((theme) => [key(theme.name), theme]));
const days = snapshot.contributions.days;

const fileLabel = (image, index) => {
  const base = image.source.split("/").pop().split("?")[0];
  if (!/^[0-9a-f-]{24,}(\.[a-z]+)?$/i.test(base)) return base;
  return image.alt && image.alt.length <= 40 ? image.alt : `image ${index + 1}`;
};
const hex = (value) => [1, 3, 5].map((k) => parseInt(value.slice(k, k + 2), 16));
const LINK_SLOTS = [3, 4, 5, 8];
const luminance = (value) => {
  const [r, g, b] = hex(value).map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a, b) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};
const lab = (value) => {
  const [r, g, b] = hex(value).map((v) => {
    const c = v / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  const f = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  const x = f((r * 0.4124 + g * 0.3576 + b * 0.1805) / 0.95047);
  const y = f(r * 0.2126 + g * 0.7152 + b * 0.0722);
  const z = f((r * 0.0193 + g * 0.1192 + b * 0.9505) / 1.08883);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
};
const distance = (a, b) => {
  const [p, q] = [lab(a), lab(b)];
  return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
};
const chroma = (value) => Math.hypot(lab(value)[1], lab(value)[2]);
const mix = (a, b, t) => `#${hex(a).map((v, n) => Math.round(v * (1 - t) + hex(b)[n] * t).toString(16).padStart(2, "0")).join("")}`;

const DEFAULT_THEME = "blackmoney";
const THEME_KEY = "abel-portfolio.scheme";
const WORM_KEY = "abel-portfolio.worm";
let currentTheme = DEFAULT_THEME;
let openEntry = null;
let booted = false;
let cleanup = null;
let typingToken = 0;
let clearTimer = 0;
let command = null;
let watch = null;
let wheel = null;
let hero = null;
let nodeMap = null;
let typingBar = false;
let typingTerm = false;

function applyTheme(name, remember = false) {
  const theme = palettes.get(key(name));
  if (!theme) return false;
  const fg = theme.fg || theme.kinds.text;
  const vars = {
    "--bg": theme.bg,
    "--ink": fg,
    "--dim": theme.kinds.comment || mix(fg, theme.bg, 0.55),
    "--accent": theme.accent,
    "--line": theme.cursorline || mix(fg, theme.bg, 0.9),
    "--kw": theme.kinds.keyword,
    "--str": theme.kinds.string,
    "--fn": theme.kinds.function,
    "--ty": theme.kinds.type,
    "--num": theme.kinds.number,
    "--chrome": mix(fg, theme.bg, 0.3),
    "--color1": theme.color1,
  };
  (theme.ansi || []).forEach((value, n) => {
    vars[`--color${n}`] = value;
  });
  const links = LINK_SLOTS.map((n) => theme.ansi?.[n]).filter((value) => value && contrast(value, theme.bg) >= 3 && distance(value, fg) >= 15);
  vars["--link"] = links.sort((a, b) => chroma(b) - chroma(a))[0] || fg;
  for (const [name, value] of Object.entries(vars)) if (value) document.body.style.setProperty(name, value);
  document.documentElement.style.colorScheme = theme.light ? "light" : "dark";
  currentTheme = key(name);
  hero?.recolor?.();
  watch?.recolor();
  wheel?.recolor();
  bar?.recolor();
  nodeMap?.setPalette({ bg: theme.bg, accent: theme.accent, ink: fg });
  if (remember) {
    try {
      localStorage.setItem(THEME_KEY, currentTheme);
    } catch {}
  }
  return true;
}

const about = (() => {
  const lines = content.about.lines;
  const links = lines.map((line) => line.match(/^\[([^\]]+)\]\(([^)\s]+)\)$/)).filter(Boolean).map((m) => ({ name: m[1].toLowerCase(), url: m[2] }));
  const text = lines.filter((line) => line.trim() && !/^#|^\[/.test(line));
  return { name: content.about.repo, bio: text, links };
})();

const MORE = new Set(content.more || []);
const OMARCHY = new Set();
const projectEntries = content.projects.map((project) => ({ id: project.repo, label: project.repo, kind: "project", data: project, parent: MORE.has(project.repo) ? "more" : OMARCHY.has(project.repo) ? "omarchy" : null }));
const children = projectEntries.filter((entry) => entry.parent);
const childrenOf = (id) => children.filter((entry) => entry.parent === id);
const shipped = themes.filter((theme) => theme.included);
const entries = [
  { id: "about", label: "whoami", kind: "about", tile: "about" },
  ...projectEntries.filter((entry) => !entry.parent),
  { id: "work", label: "work/", kind: "work", tile: "work" },
  { id: "talks", label: "talks/", kind: "talks", tile: "talks" },
  ...(childrenOf("more").length ? [{ id: "more", label: "more/", kind: "more" }] : []),
  ...(stack ? [{ id: "stack", label: "stack/", kind: "stack", tile: "stack" }] : []),
  { id: "themes", label: "themes/", kind: "themes", tile: "themes" },
  ...children,
];
const items = entries.filter((entry) => !entry.parent).map((entry) =>
  entry.kind === "project" ? { entry, label: entry.label, src: entry.data.images[0]?.file, pushed: entry.data.pushed } : { entry, label: entry.label, tile: entry.tile },
);

const bar = createBar(barHost);
const isLocal = ["localhost", "127.0.0.1"].includes(location.hostname);
let seenAt = 0;
function loadSeen() {
  if (isLocal || document.hidden || Date.now() - seenAt < 600e3) return;
  seenAt = Date.now();
  load("/api/seen")
    .then((data) => bar.setSeen(data))
    .catch(() => {});
}
function markSeen() {
  if (isLocal) return;
  let timer = 0;
  const arm = () => {
    clearTimeout(timer);
    if (document.hidden) return;
    timer = setTimeout(() => {
      if (document.hidden) return;
      document.removeEventListener("visibilitychange", arm);
      navigator.sendBeacon?.("/api/seen");
    }, 1000);
  };
  document.addEventListener("visibilitychange", arm);
  arm();
}
document.addEventListener("visibilitychange", loadSeen);
loadSeen();
markSeen();
const KEYS = { wide: "↑↓ project · ←→ shot · ↩ enter · : cmd", touch: "swipe the wheel · tap to open", closed: "tap ~/Projects ↓ to browse" };
const paintKeys = () => bar.setKeys(narrow.matches ? (editor.classList.contains("is-tree-open") ? KEYS.touch : KEYS.closed) : matchMedia("(pointer: fine)").matches ? KEYS.wide : KEYS.touch);
paintKeys();

function paintTyping() {
  bar.setTyping(typingBar || typingTerm);
}

const lightbox = createLightbox({ onOpen: () => tips.hide() });
const terminal = createTerminal(buffer, {
  lightbox,
  get watch() {
    return watch;
  },
  onTyping(on) {
    typingTerm = on;
    paintTyping();
  },
});

function clearSoon(ms = 2400) {
  clearTimeout(clearTimer);
  clearTimer = setTimeout(() => {
    if (command === null && !typingBar) cmdNode.textContent = "";
  }, ms);
}

async function typeCmd(text, pace = 11) {
  const token = ++typingToken;
  clearTimeout(clearTimer);
  typingBar = true;
  barHost.classList.add("is-typing");
  paintTyping();
  try {
    if (reduced.matches) cmdNode.textContent = text;
    else {
      cmdNode.textContent = "";
      for (let n = 1; n <= text.length; n++) {
        if (token !== typingToken) return;
        cmdNode.textContent = text.slice(0, n);
        watch?.pressChar(text[n - 1]);
        const rect = cmdNode.getBoundingClientRect();
        if (rect.width) watch?.focus(rect.right + 4, rect.top + rect.height / 2);
        await sleep(pace);
      }
    }
    await sleep(160);
    if (token !== typingToken) return;
    watch?.pressKey("Enter");
  } finally {
    if (token === typingToken) {
      typingBar = false;
      barHost.classList.remove("is-typing");
      paintTyping();
      clearSoon();
    }
  }
}

function say(text) {
  typingToken++;
  typingBar = false;
  barHost.classList.remove("is-typing");
  paintTyping();
  cmdNode.textContent = text;
  clearSoon(text ? 3200 : 0);
}

const GAUGE = 16;

const filledOf = (share, cells) => (share > 0 ? Math.max(1, Math.min(cells, Math.round(share * cells))) : 0);

function gauge(share, used) {
  const cells = room(used);
  const filled = filledOf(share, cells);
  const on = () => {
    const bar = make("span", "t-gauge", "█".repeat(filled));
    bar.dataset.share = share;
    bar.dataset.used = used;
    return bar;
  };
  return [{ node: on }, ["░".repeat(cells - filled), "t-gauge-off"]];
}

function refit() {
  for (const bar of buffer.querySelectorAll(".t-gauge[data-used]")) {
    const off = bar.nextElementSibling;
    const cells = room(Number(bar.dataset.used));
    if (!off || bar.textContent.length + off.textContent.length === cells) continue;
    const filled = filledOf(Number(bar.dataset.share), cells);
    bar.textContent = "█".repeat(filled);
    off.textContent = "░".repeat(cells - filled);
  }
}

const pad = (label) => label.padEnd(9);
const num = (value) => fmt(value ?? 0).padStart(6);
const fact = (label, value, extra = []) => ({ segments: [[pad(label), "t-key"], [num(value), "md-num"], ...extra] });
const month = (iso) => iso.slice(0, 7);

function starShare(stars) {
  const total = snapshot.stars?.total || 0;
  if (!total) return { share: 0, note: "" };
  const share = Math.round((stars / total) * 100);
  return { share: share || (stars ? 0.5 : 0), note: `  ${share || (stars ? "<1" : 0)}% of all stars` };
}

function room(used) {
  const style = getComputedStyle(buffer);
  const cell = parseFloat(style.getPropertyValue("--cell-w")) || 7.2;
  const chars = Math.floor((buffer.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight) - 1) / cell) - 3;
  return Math.max(6, Math.min(GAUGE, chars - used));
}

function projectSpec(project) {
  const { share, note } = starShare(project.stars || 0);
  const detailLines = (project.lines || [])
    .filter((line) => {
      const t = line.trim();
      if (!t) return true;
      if (t.startsWith("# ") || t.startsWith("### ")) return false;
      if (t.includes("\u0001IMG")) return false;
      if (t.startsWith("[Visit](")) return false;
      return true;
    });
  while (detailLines.length && !detailLines[0].trim()) detailLines.shift();
  while (detailLines.length && !detailLines[detailLines.length - 1].trim()) detailLines.pop();

  const readmeOut = detailLines.map((line) => {
    const t = line.trim();
    if (!t) return { segments: [" "] };
    if (t.startsWith("Built with ")) {
      return { segments: [[pad("stack"), "t-key"], [t.replace(/^Built with\s+/, ""), "md-code"]] };
    }
    return { segments: [line] };
  });

  const out = [
    { segments: [[project.repo, "md-h md-h1"]] },
    ...(project.description ? [{ segments: [project.description], className: "t-dim" }] : []),
    ...(readmeOut.length ? [{ segments: [" "] }, ...readmeOut] : []),
    { segments: [" "] },
    fact("stars", project.stars, ["  ", ...gauge(share / 100, 17 + note.length), ...(note ? [[note, "t-dim"]] : [])]),
    fact("forks", project.forks),
    fact("watch", project.watchers),
    fact("commits", project.commits),
    ...Object.entries(project.counts || {}).map(([name, value]) => fact(name, value)),
    fact("files", project.files),
    { segments: [[pad("lang"), "t-key"], [project.language || "—", "md-code"], ...(project.license ? [["  " + project.license, "t-dim"]] : [])] },
    { segments: [[pad("since"), "t-key"], project.created || "—", ["  pushed ", "t-dim"], project.pushed || "—"] },
  ];

  const url = project.url;
  return {
    cwd: `~/P/${project.repo}`,
    branch: project.branch || "main",
    shots: project.images.map((image, index) => ({ ...image, repo: project.repo, file: image.file, name: image.label || fileLabel(image, index) })),
    blocks: [
      { cmd: `fetch ${project.repo}`, out },
      { cmd: "ls shots/", viewer: true },
      { cmd: `open ${url.replace(/^https:\/\//, "")}`, link: { text: url.replace(/^https:\/\//, ""), href: url } },
    ],
  };
}

function calendarBlock() {
  return { cmd: `node calendar.mjs ${snapshot.contributions.from.slice(0, 4)}`, calendar: { days, months: months && months.from === snapshot.contributions.from && months.to === snapshot.contributions.to ? months.months : [], done: `// done · ${new Set(days.map((day) => day.date.slice(0, 7))).size} months · ${fmt(snapshot.contributions.total)} contributions` } };
}

function aboutSpec() {
  return {
    cwd: "~",
    branch: null,
    hero: (host) =>
      createBlueprint(host, {
        points: snapshot.contributions.total,
        from: snapshot.contributions.from,
        to: snapshot.contributions.to,
        owner: about.name,
        family: false,
        portrait: "assets/avatar.png",
      }),
    blocks: [
      {
        cmd: "whoami",
        out: [
          ...about.bio.map((line) => ({ segments: [line], className: "t-dim" })),
        ],
      },
      {
        cmd: `fetch ${about.name}`,
        out: [
          fact("followers", snapshot.followers),
          fact("stars", snapshot.stars.total, [[`  own ${fmt(snapshot.stars.own)} · marketplace ${fmt(snapshot.stars.marketplace)}`, "t-dim"]]),
          fact("repos", snapshot.stars.repositoryCount),
          fact("contribs", snapshot.contributions.total, [[`  ${snapshot.contributions.from} → ${snapshot.contributions.to}`, "t-dim"]]),
        ],
      },
      { cmd: "ls links/", out: [{ segments: about.links.flatMap((link, k) => [...(k ? ["   "] : []), [link.name, "", link.url]]) }] },
      ...(stack ? [] : [calendarBlock()]),
    ],
  };
}

function stackSpec() {
  const cols = narrow.matches ? 2 : 3;
  const unit = (l) => ` repo${l.repos === 1 ? "" : "s"}`;
  const used = Math.max(0, ...stack.languages.map((l) => 3 + Math.max(11, l.name.length) + 4 + unit(l).length));
  const lang = stack.languages.map((l) => ({ segments: [{ icon: l.icon, letter: l.name }, " ", [l.name.padEnd(11), "md-code"], ...gauge(l.repos / stack.repos, used), [String(l.repos).padStart(4), "md-num"], [unit(l), "t-dim"]] }));
  const grid = (list, width) => {
    const rows = [];
    for (let k = 0; k < list.length; k += cols) {
      rows.push({
        segments: list.slice(k, k + cols).flatMap((tool, j) => [...(j ? ["  "] : []), { icon: tool.icon, letter: tool.name }, " ", [tool.name.padEnd(width)], [String(tool.repos ?? "").padStart(3), "md-num"]]),
      });
    }
    return rows;
  };
  return {
    cwd: "~",
    branch: null,
    blocks: [
      { cmd: "stack --languages", out: lang },
      {
        cmd: "stack --tools",
        out: [...grid(stack.tools, 12), { segments: ["numbers: repos with evidence (files, topics, names)"], className: "t-dim" }],
      },
      ...(stack.ai?.length ? [{ cmd: "stack --ai-tools", out: [...grid(stack.ai, 12), { segments: ["listed by the owner"], className: "t-dim" }] }] : []),
      { cmd: "stack --site", out: stack.site.map((tool) => ({ segments: [{ icon: tool.icon, letter: tool.name }, " ", [tool.name.padEnd(20)], [tool.via, "t-dim"]] })) },
      calendarBlock(),
    ],
  };
}


function themesSpec() {
  const out = [{ segments: [[pad("palettes"), "t-key"], [String(themes.length), "md-num"], ["  click one to recolor the editor", "t-dim"]] }];
  return {
    cwd: "~/themes",
    branch: null,
    blocks: [
      { cmd: "fetch themes/", out },
      {
        cmd: "git log --graph themes/",
        mount(host) {
          const archive = createArchive(host, themes, {
            stats: content.themeStats || {},
            thumbs: content.themeThumbs || {},
            current: themes.find((theme) => key(theme.slug) === currentTheme)?.slug,
            viewport: buffer,
            lightbox,
            onPick(theme) {
              if (applyTheme(theme.slug, true)) typeCmd(`:colorscheme ${key(theme.slug)}`);
            },
          });
          return archive.destroy;
        },
      },
    ],
  };
}

function triptych(files) {
  const loaded = files.map(
    (file) =>
      new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = reject;
        img.src = file;
      }),
  );
  return Promise.all(loaded).then((images) => {
    const canvas = document.createElement("canvas");
    canvas.width = 300;
    canvas.height = 188;
    const g = canvas.getContext("2d");
    const gap = 4;
    const w = (canvas.width - gap * (images.length - 1)) / images.length;
    images.forEach((img, k) => {
      const scale = Math.max(w / img.naturalWidth, canvas.height / img.naturalHeight);
      const sw = w / scale;
      const sh = canvas.height / scale;
      g.drawImage(img, (img.naturalWidth - sw) / 2, (img.naturalHeight - sh) / 2, sw, sh, k * (w + gap), 0, w, canvas.height);
    });
    return canvas.toDataURL("image/png");
  });
}

const WHEN_W = 24;
function workSpec() {
  const list = content.work || [];
  const jobs = list.filter((item) => item.kind !== "talk");
  const out = list.filter((item) => item.kind !== "talk").flatMap((item) => [
    { segments: [[item.when.padEnd(WHEN_W), "t-dim"], item.url ? [item.title, "", item.url] : [item.title, "t-key"], ...(item.org ? [["  @ " + item.org, "t-dim"]] : []), ...(item.where ? [["  · " + item.where, "t-dim"]] : [])] },
    { segments: [[" ".repeat(WHEN_W)], [item.desc || ""]], className: "t-hang" },
  ]);
  return {
    cwd: "~/work",
    branch: null,
    blocks: [
      { cmd: "fetch work/", out: [fact("entries", jobs.length), fact("programs", jobs.filter((item) => /summer of|google summer/i.test(item.title)).length)] },
      { cmd: "git log --format='%ad  %s' work/", out },
    ],
  };
}

function talksSpec() {
  const list = content.talks || [];
  const out = list.flatMap((talk) => [
    { segments: [[talk.when.padEnd(10), "t-dim"], talk.url ? [talk.name, "", talk.url] : [talk.name, "t-key"], ["  · " + talk.place, "t-dim"]] },
    { segments: [[" ".repeat(10)], [talk.desc || ""]], className: "t-hang" },
  ]);
  return {
    cwd: "~/talks",
    branch: null,
    blocks: [
      { cmd: "fetch talks/", out: [fact("talks", list.length), { segments: [[pad("places"), "t-key"], [[...new Set(list.map((talk) => talk.place.split(", ").pop()))].join(", ")]] }] },
      { cmd: "git log --format='%ad  %s' talks/", out },
      {
        cmd: "ls photos/",
        mount(host) {
          const cards = list.map((talk) => ({ repo: talk.name, slug: talk.name, name: talk.name, description: talk.place, included: false, palette: [], note: talk.when }));
          const archive = createArchive(host, cards, {
            stats: {},
            thumbs: Object.fromEntries(list.map((talk) => [talk.name, talk.photo || talk.photos?.[0] || ""])),
            current: "",
            viewport: buffer,
            lightbox,
            onPick(card) {
              const talk = list.find((item) => item.name === card.slug);
              if (talk?.url) window.open(talk.url, "_blank", "noopener");
            },
          });
          return archive.destroy;
        },
      },
    ],
  };
}

function moreSpec() {
  const list = childrenOf("more").map((entry) => entry.data);
  const stars = list.reduce((sum, project) => sum + (project.stars || 0), 0);
  const { share, note } = starShare(stars);
  const out = [
    fact("stars", stars, ["  ", ...gauge(share / 100, 17 + note.length), ...(note ? [[note, "t-dim"]] : [])]),
    fact("forks", list.reduce((sum, project) => sum + (project.forks || 0), 0)),
    { segments: [[pad("since"), "t-key"], month(list.map((project) => project.created).sort()[0]), ["  pushed ", "t-dim"], month(list.map((project) => project.pushed).sort().at(-1))] },
  ];
  return {
    cwd: "~/P",
    branch: null,
    blocks: [
      { cmd: "fetch more/", out },
      {
        cmd: "git log --graph more/",
        mount(host) {
          const cards = list.map((project) => ({ repo: project.repo, slug: project.repo, name: project.repo, description: project.description || "", included: false, palette: [], note: [project.language, project.license].filter(Boolean).join(" · ") }));
          const archive = createArchive(host, cards, {
            stats: Object.fromEntries(list.map((project) => [project.repo, { stars: project.stars || 0, forks: project.forks || 0, created: project.created, pushed: project.pushed }])),
            thumbs: Object.fromEntries(list.map((project) => [project.repo, project.images[0]?.file])),
            current: lastChild,
            viewport: buffer,
            onPick(card) {
              goTo(entries.find((entry) => entry.id === card.slug));
            },
          });
          if (document.activeElement === buffer) archive.focus();
          return archive.destroy;
        },
      },
    ],
  };
}

function textOf(entry) {
  if (entry.kind === "work") return (content.work || []).map((item) => `${item.title} ${item.org || ""} ${item.desc || ""}`).join(" ");
  if (entry.kind === "talks") return (content.talks || []).map((item) => `${item.name} ${item.place} ${item.desc || ""}`).join(" ");
  if (entry.kind === "more") return childrenOf("more").map((child) => `${child.data.repo} ${child.data.description || ""}`).join(" ");
  if (entry.kind === "project") return [entry.data.repo, entry.data.description, entry.data.language, entry.data.lines.join(" ")].join(" ");
  if (entry.kind === "about") return content.about.lines.join(" ");
  if (entry.kind === "themes") return themes.map((theme) => `${theme.name} ${theme.description}`).join(" ");
  return [...stack.languages, ...stack.tools, ...(stack.ai || []), ...stack.site].map((item) => item.name).join(" ");
}

function barView(entry) {
  if (entry.kind === "project") {
    const p = entry.data;
    return [["STARS", fmt(p.stars)], ["FORKS", fmt(p.forks ?? 0)], ["WATCH", fmt(p.watchers ?? 0)]];
  }
  if (entry.kind === "themes") return [["THEMES", String(themes.length)], ["BUILT-IN", String(themes.filter((theme) => theme.included).length)]];
  if (entry.kind === "work") return [["ROLES", String((content.work || []).filter((item) => item.kind !== "talk").length)], ["SINCE", "2021"], ["NOW", "ALBY"]];
  if (entry.kind === "talks") return [["TALKS", String((content.talks || []).length)], ["COUNTRIES", "4"], ["SINCE", "2022"]];
  if (entry.kind === "more") return [["PROJECTS", String(childrenOf("more").length)]];
  if (entry.kind === "stack") return [["LANGS", String(stack.languages.length)], ["TOOLS", String(stack.tools.length)], ["AI", String(stack.ai?.length ?? 0)]];
  return [["REPOS", fmt(snapshot.stars.repositoryCount)], ["STARS", fmt(snapshot.stars.total)], ["FOLLOWERS", fmt(snapshot.followers)]];
}

function open(entry) {
  if (entry === openEntry) return;
  if (cleanup) cleanup();
  cleanup = null;
  hero = null;
  openEntry = entry;
  if (entry.parent) lastChild = entry.id;
  history.replaceState(null, "", `#${entry.id}`);
  buffer.scrollTop = 0;
  buffer.dataset.kind = entry.kind;
  watch?.setText(textOf(entry));
  bar.setView(barView(entry));
  if (entry.kind === "project") {
    const project = entry.data;
    winbar.textContent = `fish — ~/Projects/${project.repo}`;
    tabFile.textContent = `/${project.repo}`;
    terminal.show(projectSpec(project));
    cleanup = () => terminal.destroy();
  } else if (entry.kind === "about") {
    winbar.textContent = `fish — ~ · ${about.name}`;
    tabFile.textContent = "/";
    hero = terminal.show(aboutSpec());
    cleanup = () => {
      terminal.destroy();
      hero = null;
    };
  } else if (entry.kind === "stack") {
    winbar.textContent = `fish — ~ · stack`;
    tabFile.textContent = "/stack/";
    terminal.show(stackSpec());
    cleanup = () => terminal.destroy();
  } else if (entry.kind === "work") {
    const orgs = (content.work || []).map((w) => w.org).filter(Boolean).filter((v, i, a) => a.indexOf(v) === i).slice(0, 4);
    winbar.textContent = orgs.length ? `work/ — ${orgs.join(" · ")}` : "work/";
    tabFile.textContent = "/work/";
    terminal.show(workSpec());
    cleanup = () => terminal.destroy();
  } else if (entry.kind === "talks") {
    winbar.textContent = `talks/ — ${(content.talks || []).length} talks`;
    tabFile.textContent = "/talks/";
    terminal.show(talksSpec());
    cleanup = () => terminal.destroy();
  } else if (entry.kind === "more") {
    winbar.textContent = `more/ — ${childrenOf("more").length} projects`;
    tabFile.textContent = "/more/";
    terminal.show(moreSpec());
    cleanup = () => terminal.destroy();
  } else if (entry.kind === "themes") {
    const included = themes.filter((theme) => theme.included).length;
    winbar.textContent = `themes/ — ${themes.length} themes · ${included} built-in`;
    tabFile.textContent = "/themes/";
    terminal.show(themesSpec());
    cleanup = () => terminal.destroy();
    typeCmd(":e themes/");
  }
}

function openDrawer() {
  editor.classList.add("is-tree-open");
  tabline.setAttribute("aria-expanded", "true");
  tabToggle.textContent = "↑";
  paintKeys();
  requestAnimationFrame(() => wheel?.layout());
}

function closeDrawer() {
  editor.classList.remove("is-tree-open");
  tabline.setAttribute("aria-expanded", "false");
  tabToggle.textContent = "↓";
  paintKeys();
}

function paintFade() {
  const rest = narrow.matches ? buffer.scrollHeight - buffer.clientHeight - buffer.scrollTop - parseFloat(getComputedStyle(buffer).paddingBottom) : 0;
  buffer.classList.toggle("is-cut", rest > 1);
  buffer.style.setProperty("--fade", `${Math.round(Math.min(40, Math.max(0, rest)))}px`);
}

let fadeFrame = 0;
const queueFade = () => {
  if (fadeFrame) return;
  fadeFrame = requestAnimationFrame(() => {
    fadeFrame = 0;
    paintFade();
  });
};
new MutationObserver(queueFade).observe(buffer, { childList: true });
buffer.addEventListener("scroll", queueFade, { passive: true });
window.addEventListener("resize", queueFade);

let fitFrame = 0;
const queueFit = () => {
  if (fitFrame) return;
  fitFrame = requestAnimationFrame(() => {
    fitFrame = 0;
    refit();
  });
};
window.addEventListener("resize", queueFit);

tabline.addEventListener("click", () => (editor.classList.contains("is-tree-open") ? closeDrawer() : openDrawer()));

function findEntry(name) {
  const wanted = key(name.replace(/\/README\.md$/i, "").replace(/^~\/Projects\/?/, ""));
  if (!wanted || ["readmemd", "about", "whoami", "home"].includes(wanted)) return entries.find((entry) => entry.kind === "about");
  if (["git", "gitlog", "log"].includes(wanted)) return entries.find((entry) => entry.kind === "stack") || entries.find((entry) => entry.kind === "about");
  return entries.find((entry) => key(entry.id) === wanted || key(entry.label) === wanted);
}

let child = null;
let lastChild = "";
function goTo(entry) {
  const parent = entries.find((candidate) => candidate.id === entry.parent);
  const k = items.findIndex((item) => item.entry === (parent || entry));
  if (k < 0) return;
  child = parent ? entry : null;
  wheel.select(k);
  wheel.commitNow();
  child = null;
  open(entry);
}

function schemes(name) {
  const wanted = key(name);
  if (!wanted) return [];
  if (palettes.has(wanted)) return [wanted];
  return [...palettes.keys()].filter((candidate) => candidate.startsWith(wanted));
}

function scheme(name) {
  const found = schemes(name);
  if (found.length === 1 && applyTheme(found[0], true)) return say(`:colorscheme ${found[0]}`);
  if (found.length > 1) return say(`E185: ${found.slice(0, 4).join(" · ")}${found.length > 4 ? " …" : ""}`);
  return say(`E185: Cannot find color scheme '${name}'`);
}

function run(text) {
  const [name, ...rest] = text.trim().split(/\s+/);
  const arg = rest.join(" ");
  if (!name) return say("");
  if (/^q(a|all)?!?$/.test(name) || name === "wq" || name === "x") {
    location.href = "/";
    return;
  }
  if (name === "colorscheme" || name === "colo" || name === "theme") {
    if (!arg) {
      if (name === "theme") return goTo(entries.find((entry) => entry.kind === "themes"));
      return say(currentTheme);
    }
    return scheme(arg);
  }
  if (name === "e" || name === "edit" || name === "cd") {
    if (arg === ".." && openEntry?.parent) return goTo(entries.find((entry) => entry.id === openEntry.parent));
    const entry = findEntry(arg);
    if (entry) {
      say("");
      return goTo(entry);
    }
    return say(`E484: Can't open file ${arg}`);
  }
  if (name === "Git" || name === "git") return goTo(entries.find((entry) => entry.kind === "stack") || entries.find((entry) => entry.kind === "about"));
  const entry = !arg && key(name) && findEntry(name);
  if (entry) {
    say("");
    return goTo(entry);
  }
  if (!arg && schemes(name).length) return scheme(name);
  return say(`E492: Not an editor command: ${text.trim()}`);
}

function startCommand() {
  typingToken++;
  clearTimeout(clearTimer);
  command = "";
  typingBar = false;
  barHost.classList.add("is-typing");
  cmdNode.textContent = ":";
}

function commandKey(event) {
  event.preventDefault();
  if (event.key === "Escape") {
    command = null;
    barHost.classList.remove("is-typing");
    say("");
  } else if (event.key === "Enter") {
    const text = command;
    command = null;
    barHost.classList.remove("is-typing");
    run(text);
  } else if (event.key === "Backspace") {
    if (!command) {
      command = null;
      barHost.classList.remove("is-typing");
      say("");
      return;
    }
    command = command.slice(0, -1);
    cmdNode.textContent = `:${command}`;
  } else if (event.key.length === 1) {
    command += event.key;
    cmdNode.textContent = `:${command}`;
  }
}

document.addEventListener("keydown", (event) => {
  if (!event.repeat) watch?.pressKey(event.code, event.shiftKey);
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k" && booted && !document.body.classList.contains("is-standard")) {
    event.preventDefault();
    toggleTelescope();
    return;
  }
  if (teleEl && !teleEl.hidden) return;
  if (event.ctrlKey || event.metaKey || event.altKey || !booted) return;
  if (command !== null) {
    commandKey(event);
    return;
  }
  const target = event.target instanceof Element ? event.target : null;
  if (target?.closest(".rack") || (target?.closest(".frame.is-xray") && ["Escape", "Enter", " "].includes(event.key))) return;
  if (event.key === ":") {
    event.preventDefault();
    startCommand();
    return;
  }
  const inBuffer = target && (target === buffer || buffer.contains(target));
  if (event.key === "Tab" && !event.shiftKey) {
    event.preventDefault();
    if (inBuffer) wheel.focus();
    else buffer.focus({ preventScroll: true });
    return;
  }
  if (inBuffer) {
    const scroller = buffer.querySelector(".arc") || buffer;
    const lines = { j: 13, ArrowDown: 13, k: -13, ArrowUp: -13, d: scroller.clientHeight / 2, u: -scroller.clientHeight / 2 };
    if (event.key in lines) {
      event.preventDefault();
      scroller.scrollBy({ top: lines[event.key] });
    } else if (event.key === "g") scroller.scrollTo({ top: 0 });
    else if (event.key === "G") scroller.scrollTo({ top: scroller.scrollHeight });
    else if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      terminal.step(event.key === "ArrowRight" ? 1 : -1);
    } else if (event.key === " " && !target.closest("button, a") && terminal.toggle()) event.preventDefault();
    else if (event.key === "Enter" && !target.closest("button, a") && terminal.zoom()) event.preventDefault();
    else if (event.key === "h" || event.key === "Escape") wheel.focus();
    return;
  }
  if (target?.closest("a, button:not(.wheel-item)") && event.key === "Enter") return;
  if (event.key === "j" || event.key === "ArrowDown") {
    event.preventDefault();
    wheel.step(1);
  } else if (event.key === "k" || event.key === "ArrowUp") {
    event.preventDefault();
    wheel.step(-1);
  } else if (event.key === "l" || event.key === "ArrowRight") {
    event.preventDefault();
    terminal.step(1);
  } else if (event.key === "h" || event.key === "ArrowLeft") {
    event.preventDefault();
    terminal.step(-1);
  } else if (event.key === "Enter") {
    event.preventDefault();
    wheel.commitNow();
    const { item } = wheel.current();
    if (openEntry?.parent === item.entry.id) open(item.entry);
    if (openEntry?.kind === "more" || openEntry?.kind === "talks") (buffer.querySelector(".arc-card") || buffer).focus({ preventScroll: true });
    else if (openEntry?.kind !== "themes") buffer.focus({ preventScroll: true });
    closeDrawer();
  } else if (event.key === "Escape") closeDrawer();
});

window.addEventListener("hashchange", () => {
  const entry = entries.find((item) => item.id === decodeURIComponent(location.hash.slice(1)));
  if (entry && entry !== openEntry) goTo(entry);
});

narrow.addEventListener("change", () => {
  closeDrawer();
  paintKeys();
});

const tips = createTips();
const family = { box: () => (openEntry?.kind === "about" && hero?.family?.()) || null, fire: (ms) => hero?.fire?.(ms) };
const den = $(".den");
let wormOn = false;
try {
  wormOn = localStorage.getItem(WORM_KEY) === "on";
} catch {}
const paintDen = () => {
  den.setAttribute("aria-pressed", String(wormOn));
  den.dataset.tip = wormOn ? "switch the worm off" : "wake the worm";
};
paintDen();
den.addEventListener("click", () => {
  wormOn = !wormOn;
  paintDen();
  watch?.setWorm(wormOn);
  try {
    if (wormOn) localStorage.setItem(WORM_KEY, "on");
    else localStorage.removeItem(WORM_KEY);
  } catch {}
});
watch = createWatch({ layer: $(".overlay"), deskHost: $(".desk"), eyeHost: $(".eye-host"), buffer, status: barHost, onState: (state) => bar.setState(state), family, den, wormOn });
let saved = null;
try {
  saved = localStorage.getItem(THEME_KEY);
} catch {}
applyTheme(saved && palettes.has(saved) ? saved : DEFAULT_THEME);

const initialEntry = entries.find((entry) => entry.id === decodeURIComponent(location.hash.slice(1))) || entries[0];
const initialItem = entries.find((entry) => entry.id === initialEntry.parent) || initialEntry;
wheel = createWheel(wheelHost, {
  items,
  days,
  palettes: content.palettes,
  stack,
  initial: Math.max(0, items.findIndex((item) => item.entry === initialItem)),
  onChange(item) {
    tabFile.textContent = `/${item.entry.kind === "project" ? item.entry.id : item.label}`;
  },
  onCommit(item) {
    if (!booted) return;
    open(child?.parent === item.entry.id ? child : item.entry);
    const center = wheel.centerOf();
    if (center) watch?.focus(center.x, center.y);
  },
  onPick(item) {
    if (openEntry?.parent === item.entry.id) open(item.entry);
    if (!narrow.matches) return;
    setTimeout(() => {
      wheel.commitNow();
      closeDrawer();
    }, reduced.matches ? 0 : 170);
  },
});
const moreAt = items.findIndex((item) => item.entry.kind === "more");
if (moreAt >= 0)
  triptych(childrenOf("more").map((entry) => entry.data.images[0]?.file).filter(Boolean))
    .then((src) => wheel.setSrc(moreAt, src))
    .catch(() => {});
if (!reduced.matches) await typeCmd(":e ~/Projects", 18);
wheelHost.classList.add("is-in");
wheel.form();
booted = true;
child = initialEntry.parent ? initialEntry : null;
wheel.commitNow();
child = null;
if (!openEntry) {
  const { item } = wheel.current();
  open(item.entry);
}

/* ---- Neovim Telescope Fuzzy Finder & Tactile 3D Preview Depth ---- */
const teleEl = $("#telescope");
const teleInput = $("#teleInput");
const teleList = $("#teleList");
const teleTrigger = $("#teleTrigger");
let teleIndex = 0;
let teleMatches = [];

function buildTeleItems() {
  const list = [];
  for (const entry of entries) {
    if (entry.kind === "project") {
      list.push({
        title: entry.id,
        sub: entry.data?.description || "Project",
        kind: "project",
        run: () => goTo(entry),
      });
    } else if (!entry.parent) {
      list.push({
        title: entry.label || entry.id,
        sub: entry.kind === "about" ? "Bio, education & links" : `Open ${entry.label || entry.id}`,
        kind: entry.kind,
        run: () => goTo(entry),
      });
    }
  }
  for (const palette of content.palettes) {
    list.push({
      title: `theme: ${palette.name}`,
      sub: palette.description || "Color scheme",
      kind: "theme",
      run: () => applyTheme(key(palette.name)),
    });
  }
  list.push(
    {
      title: "Switch to Standard View",
      sub: "Interactive 3D Exploded Stack & Portfolio",
      kind: "view",
      run: () => document.querySelector('.vs-btn[data-view="standard"]')?.click(),
    },
    {
      title: "Open Resume PDF",
      sub: "/site/assets/resume.pdf",
      kind: "file",
      run: () => window.open("/site/assets/resume.pdf", "_blank", "noopener"),
    },
    {
      title: "Toggle Worm",
      sub: "Wake or rest the terminal worm",
      kind: "action",
      run: () => den?.click(),
    },
  );
  return list;
}

const TELE_ITEMS = buildTeleItems();

function renderTeleList(query = "") {
  if (!teleList) return;
  const q = query.trim().toLowerCase();
  teleMatches = q
    ? TELE_ITEMS.filter(
        (it) =>
          it.title.toLowerCase().includes(q) ||
          it.sub.toLowerCase().includes(q) ||
          it.kind.toLowerCase().includes(q),
      )
    : TELE_ITEMS;
  if (teleIndex >= teleMatches.length) teleIndex = Math.max(0, teleMatches.length - 1);

  if (!teleMatches.length) {
    teleList.innerHTML = `<div class="tele-empty">No matches for "${query.replace(/[<>&"]/g, "")}"</div>`;
    return;
  }

  teleList.innerHTML = "";
  teleMatches.forEach((item, idx) => {
    const btn = make("button", `tele-item${idx === teleIndex ? " is-selected" : ""}`);
    btn.type = "button";
    btn.setAttribute("role", "option");
    btn.setAttribute("aria-selected", String(idx === teleIndex));

    const main = make("span", "tele-item-main");
    main.append(make("span", "tele-item-title", item.title));
    main.append(make("span", "tele-item-sub", item.sub));
    btn.append(main, make("span", "tele-kind", item.kind));

    btn.addEventListener("click", () => {
      closeTelescope();
      item.run();
      if (item.kind !== "theme" && item.kind !== "view" && item.kind !== "file" && item.kind !== "action") {
        editor?.classList.add("is-open");
        document.body.classList.add("is-page-open");
        syncWorksTabs(item.kind === "project" ? item.title : null);
      }
    });
    teleList.append(btn);
  });

  teleList.querySelector(".is-selected")?.scrollIntoView({ block: "nearest" });
}

function openTelescope() {
  if (!teleEl) return;
  teleEl.hidden = false;
  teleIndex = 0;
  if (teleInput) {
    teleInput.value = "";
    renderTeleList("");
    requestAnimationFrame(() => teleInput.focus());
  }
}

function closeTelescope() {
  if (!teleEl) return;
  teleEl.hidden = true;
}

function toggleTelescope() {
  if (!teleEl) return;
  if (teleEl.hidden) openTelescope();
  else closeTelescope();
}

teleTrigger?.addEventListener("click", openTelescope);
teleEl?.querySelector("[data-tele-close]")?.addEventListener("click", closeTelescope);

teleInput?.addEventListener("input", () => {
  teleIndex = 0;
  renderTeleList(teleInput.value);
});

teleInput?.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    event.preventDefault();
    closeTelescope();
    return;
  }
  if (event.key === "ArrowDown" || (event.ctrlKey && event.key === "n")) {
    event.preventDefault();
    if (teleMatches.length) {
      teleIndex = (teleIndex + 1) % teleMatches.length;
      renderTeleList(teleInput.value);
    }
    return;
  }
  if (event.key === "ArrowUp" || (event.ctrlKey && event.key === "p")) {
    event.preventDefault();
    if (teleMatches.length) {
      teleIndex = (teleIndex - 1 + teleMatches.length) % teleMatches.length;
      renderTeleList(teleInput.value);
    }
    return;
  }
  if (event.key === "Enter") {
    event.preventDefault();
    const chosen = teleMatches[teleIndex];
    if (chosen) {
      closeTelescope();
      chosen.run();
      if (chosen.kind !== "theme" && chosen.kind !== "view" && chosen.kind !== "file" && chosen.kind !== "action") {
        editor?.classList.add("is-open");
        document.body.classList.add("is-page-open");
        syncWorksTabs(chosen.kind === "project" ? chosen.title : null);
      }
    }
  }
});

/* ---- Three.js 3D Portfolio Node Map ---- */
const nodeMapWrap = $("#nodeMapWrap");
const drawerClose = $("#drawerClose");
const worksTabs = $("#worksTabs");
let openPageTimer = 0;

function syncWorksTabs(activeProjId) {
  if (!worksTabs) return;
  const isProj = Boolean(activeProjId);
  worksTabs.hidden = !isProj;
  if (isProj) {
    worksTabs.querySelectorAll("button[data-proj]").forEach((btn) => {
      btn.classList.toggle("is-active", btn.dataset.proj === activeProjId);
    });
  }
}

worksTabs?.querySelectorAll("button[data-proj]").forEach((btn) => {
  btn.addEventListener("click", () => {
    const entry = entries.find((e) => e.id === btn.dataset.proj);
    if (entry) {
      goTo(entry);
      syncWorksTabs(entry.id);
    }
  });
});

function closeInspector() {
  clearTimeout(openPageTimer);
  editor?.classList.remove("is-open");
  document.body.classList.remove("is-page-open");
  nodeMap?.setActive(null);
}

function openInspectorFor(nodeId, immediate = false) {
  clearTimeout(openPageTimer);
  if (nodeId === "resume") {
    window.open("/site/assets/resume.pdf", "_blank", "noopener");
    nodeMap?.setActive(null);
    return;
  }
  const showPage = () => {
    editor?.classList.add("is-open");
    document.body.classList.add("is-page-open");
  };
  if (nodeId === "contact") {
    tabFile.textContent = "/contact";
    winbar.textContent = "contact.md — Abel K Varughese";
    buffer.innerHTML = `
      <div class="contact-card" style="padding:20px 24px;font:400 13px/1.7 'Plex Mono',ui-monospace,monospace;color:var(--ink)">
        <div style="color:var(--accent);letter-spacing:0.14em;text-transform:uppercase;font-size:11px;margin-bottom:8px">// DIRECT UPLINK · CONTACT</div>
        <h2 style="margin:0 0 12px;font-size:20px;font-weight:600;color:var(--ink)">Abel K Varughese</h2>
        <p style="margin:0 0 18px;color:var(--chrome)">AI/ML Engineer &amp; Full-Stack Developer · Kottayam, Kerala · Available for immediate joining</p>
        <div style="display:grid;gap:10px;max-width:460px">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 12px;border:1px solid color-mix(in srgb,var(--accent) 35%,transparent);border-radius:6px;background:color-mix(in srgb,var(--line) 55%,transparent)">
            <a href="mailto:abelkvarughese100@gmail.com" style="color:var(--ink);text-decoration:none">abelkvarughese100@gmail.com</a>
            <button type="button" id="copyEmailBtn" style="border:1px solid color-mix(in srgb,var(--accent) 45%,transparent);background:transparent;color:var(--accent);padding:4px 9px;border-radius:4px;font:inherit;font-size:11px;cursor:pointer">copy</button>
          </div>
          <a href="https://github.com/abel-kv" target="_blank" rel="noopener" style="display:flex;justify-content:space-between;padding:10px 12px;border:1px solid color-mix(in srgb,var(--dim) 32%,transparent);border-radius:6px;color:var(--ink);text-decoration:none">
            <span>GitHub · github.com/abel-kv</span><span style="color:var(--accent)">↗</span>
          </a>
          <a href="https://www.linkedin.com/in/abel-k-varughese" target="_blank" rel="noopener" style="display:flex;justify-content:space-between;padding:10px 12px;border:1px solid color-mix(in srgb,var(--dim) 32%,transparent);border-radius:6px;color:var(--ink);text-decoration:none">
            <span>LinkedIn · abel-k-varughese</span><span style="color:var(--accent)">↗</span>
          </a>
          <a href="/site/assets/resume.pdf" target="_blank" rel="noopener" style="display:flex;justify-content:space-between;padding:10px 12px;border:1px solid color-mix(in srgb,var(--dim) 32%,transparent);border-radius:6px;color:var(--ink);text-decoration:none">
            <span>Resume PDF</span><span style="color:var(--accent)">↗</span>
          </a>
        </div>
      </div>
    `;
    const copyBtn = document.getElementById("copyEmailBtn");
    copyBtn?.addEventListener("click", () => {
      navigator.clipboard?.writeText("abelkvarughese100@gmail.com");
      copyBtn.textContent = "copied!";
      setTimeout(() => {
        copyBtn.textContent = "copy";
      }, 1800);
    });
    syncWorksTabs(null);
    nodeMap?.setActive("contact");
    if (immediate || reduced.matches) showPage();
    else openPageTimer = setTimeout(showPage, 360);
    return;
  }
  const targetEntry =
    nodeId === "works"
      ? entries.find((e) => e.kind === "project")
      : entries.find((e) => e.id === nodeId) || entries.find((e) => e.kind === nodeId);
  if (targetEntry) {
    goTo(targetEntry);
    syncWorksTabs(targetEntry.kind === "project" ? targetEntry.id : null);
    nodeMap?.setActive(nodeId);
    if (immediate || reduced.matches) showPage();
    else openPageTimer = setTimeout(showPage, 360);
  }
}

drawerClose?.addEventListener("click", closeInspector);

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && editor?.classList.contains("is-open") && (!teleEl || teleEl.hidden) && command === null) {
    closeInspector();
  }
});

if (nodeMapWrap) {
  import("./nodemap.js")
    .then(({ createNodeMap }) => {
      nodeMap = createNodeMap({
        container: nodeMapWrap,
        onSelect: openInspectorFor,
      });
    })
    .catch(() => {});
}

/* ---- Bottom Control Dock Wiring ---- */
const dockToggle = $("#dockToggle");
const dockPanel = $("#dockPanel");
const dockTeleBtn = $("#dockTeleBtn");
const dockOrbitBtn = $("#dockOrbitBtn");
const dockBloomBtn = $("#dockBloomBtn");
const dockResetBtn = $("#dockResetBtn");
let dockAutoRotate = false;
let dockBloom = true;

dockToggle?.addEventListener("click", () => {
  if (!dockPanel) return;
  const expanded = dockToggle.getAttribute("aria-expanded") === "true";
  const next = !expanded;
  dockToggle.setAttribute("aria-expanded", String(next));
  dockPanel.hidden = !next;
  const label = dockToggle.querySelector("span");
  if (label) label.textContent = next ? "HIDE CONTROLS" : "SHOW CONTROLS";
});

dockTeleBtn?.addEventListener("click", openTelescope);

document.querySelectorAll(".dock-swatch").forEach((btn) => {
  btn.addEventListener("click", () => {
    const id = btn.dataset.palette;
    nodeMap?.setPaletteId(id);
    document.querySelectorAll(".dock-swatch").forEach((b) => {
      const on = b === btn;
      b.classList.toggle("is-active", on);
      b.setAttribute("aria-pressed", String(on));
    });
  });
});

dockOrbitBtn?.addEventListener("click", () => {
  dockAutoRotate = !dockAutoRotate;
  dockOrbitBtn.classList.toggle("is-active", dockAutoRotate);
  dockOrbitBtn.setAttribute("aria-pressed", String(dockAutoRotate));
  nodeMap?.setAutoRotate(dockAutoRotate);
});

dockBloomBtn?.addEventListener("click", () => {
  dockBloom = !dockBloom;
  dockBloomBtn.classList.toggle("is-active", dockBloom);
  dockBloomBtn.setAttribute("aria-pressed", String(dockBloom));
  nodeMap?.setBloomEnabled(dockBloom);
});

dockResetBtn?.addEventListener("click", () => {
  dockAutoRotate = false;
  dockOrbitBtn?.classList.remove("is-active");
  dockOrbitBtn?.setAttribute("aria-pressed", "false");
  nodeMap?.setAutoRotate(false);
  nodeMap?.resetView();
});

if (!reduced.matches && buffer) {
  let activeTiltCard = null;
  buffer.addEventListener(
    "pointermove",
    (event) => {
      const card = event.target instanceof Element ? event.target.closest(".term-shot .frame, .arc-card") : null;
      if (activeTiltCard && activeTiltCard !== card) {
        activeTiltCard.style.setProperty("--rx", "0deg");
        activeTiltCard.style.setProperty("--ry", "0deg");
      }
      activeTiltCard = card;
      if (!card) return;
      const rect = card.getBoundingClientRect();
      const px = (event.clientX - rect.left) / Math.max(1, rect.width);
      const py = (event.clientY - rect.top) / Math.max(1, rect.height);
      card.style.setProperty("--rx", `${((0.5 - py) * 5.5).toFixed(2)}deg`);
      card.style.setProperty("--ry", `${((px - 0.5) * 6.5).toFixed(2)}deg`);
      card.style.setProperty("--mx", `${(px * 100).toFixed(1)}%`);
      card.style.setProperty("--my", `${(py * 100).toFixed(1)}%`);
    },
    { passive: true },
  );

  buffer.addEventListener(
    "pointerleave",
    () => {
      if (activeTiltCard) {
        activeTiltCard.style.setProperty("--rx", "0deg");
        activeTiltCard.style.setProperty("--ry", "0deg");
        activeTiltCard = null;
      }
    },
    { passive: true },
  );
}
