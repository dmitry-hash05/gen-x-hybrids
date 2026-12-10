import { mediaUrl } from "./api.js";
import { sfx } from "./audio.js";
import { esc, state } from "./state.js";

const NAV_VIEWS = [
  { id: "dossiers", label: "ДОСЬЕ И СУБЪЕКТЫ", code: "01" },
  { id: "surveillance", label: "ПОЛЕВОЙ МОНИТОРИНГ", code: "02" },
  { id: "lab", label: "ДНК И КРИМИНАЛИСТИКА", code: "03" },
  { id: "datacore", label: "ЯДРО ДАННЫХ ./data", code: "04" },
];

export function openLightbox(file, caption) {
  const root = document.getElementById("lightbox-root");
  root.classList.remove("hidden");
  root.innerHTML = `
    <div class="hud-frame modal-panel" style="width:min(980px,95vw);text-align:center;">
      <div class="section-label">
        <span>ФОТОГРАФИЧЕСКАЯ ФИКСАЦИЯ // ${esc(file)}</span>
        <button id="lb-close" class="btn">ЗАКРЫТЬ [ESC]</button>
      </div>
      <img src="${mediaUrl(file)}" alt="${esc(caption)}" style="max-width:100%;max-height:74vh;border:1px solid var(--border-gold);" />
      <p style="margin-top:10px;color:var(--text-muted);font-size:13px;">${esc(caption || file)}</p>
    </div>`;
  document.getElementById("lb-close").onclick = () => root.classList.add("hidden");
  root.onclick = (e) => {
    if (e.target === root) root.classList.add("hidden");
  };
}

export function renderShell(onUpdate) {
  const org = state.organization || {};
  const banner = org.heraldry?.banner_image || "Геральдическое знамя Gen-X Hybrids.png";
  const header = document.getElementById("hud-header");
  header.innerHTML = `
    <div class="hud-brand">
      <img src="${mediaUrl(banner)}" alt="Gen-X Hybrids" class="hud-crest-thumb" />
      <div>
        <div class="brand-title">GEN-X HYBRIDS</div>
        <div class="brand-sub">${esc(org.clearance_level || "OMEGA-7")}</div>
      </div>
    </div>
    <div class="hud-search-wrap">
      <input id="global-search" class="input" type="search" placeholder="Поиск по коду, имени, геному, уликам, навыкам... [/]" value="${esc(state.searchQuery)}" />
    </div>
    <div class="hud-controls">
      <button id="btn-synth" class="btn btn-gold">+ СИНТЕЗ ДОСЬЕ</button>
      <button id="btn-crt" class="btn ${state.scanlines ? "btn-active" : ""}">CRT</button>
      <button id="btn-audio" class="btn ${sfx.enabled ? "btn-active" : ""}">${sfx.enabled ? "SFX ON" : "SFX OFF"}</button>
    </div>`;

  const nav = document.getElementById("hud-nav");
  const classes = org.classes || [];
  nav.innerHTML = `
    <div>
      <div class="section-label"><span>МОДУЛИ СИСТЕМЫ</span><span class="beacon-dot"></span></div>
      <div style="display:flex;flex-direction:column;gap:6px;">
        ${NAV_VIEWS.map((v) => `
          <button class="nav-item ${state.activeView === v.id ? "active" : ""}" data-view="${v.id}">
            <span>${v.label}</span>
            <span class="mono-tag">${v.code}</span>
          </button>`).join("")}
      </div>
    </div>
    <div>
      <div class="section-label"><span>ГЕНОТИП / КЛАСС</span></div>
      <select id="filter-class" class="select">
        <option value="ALL">Все классы (${state.subjects.length})</option>
        ${classes.map((c) => `<option value="${esc(c.id)}" ${state.classFilter === c.id ? "selected" : ""}>${esc(c.label)}</option>`).join("")}
      </select>
    </div>
    <div>
      <div class="section-label"><span>ОПЕРАТИВНЫЙ СТАТУС</span></div>
      <select id="filter-status" class="select">
        ${["ALL", "ACTIVE FIELD", "LAB ISOLATION", "SURVEILLANCE", "ANOMALY WATCH"]
          .map((st) => `<option value="${st}" ${state.statusFilter === st ? "selected" : ""}>${st === "ALL" ? "Все статусы" : st}</option>`)
          .join("")}
      </select>
    </div>
    <div class="hud-frame hud-nav-heraldry" style="padding:10px;">
      <div class="section-label"><span>ГЕРАЛЬДИКА // 2014</span></div>
      <img src="${mediaUrl(banner)}" alt="Знамя" style="width:100%;border:1px solid var(--border-gold);margin-bottom:6px;cursor:zoom-in;" id="nav-crest-img" />
      <div style="font-size:11px;color:var(--text-muted);">${esc(org.motto || "")}</div>
    </div>`;

  const tel = document.getElementById("hud-telemetry");
  tel.innerHTML = `
    <div class="hud-frame" style="padding:10px;">
      <div class="section-label"><span>ТЕЛЕМЕТРИЯ УЗЛА</span><span class="badge badge-ok">ONLINE</span></div>
      <div class="grid-2" style="gap:8px;font-family:var(--font-mono);font-size:11px;">
        <div>СУБЪЕКТОВ<br><strong style="font-size:18px;color:var(--cyan);">${state.stats.total_subjects || 0}</strong></div>
        <div>ПОЛЕВЫЕ<br><strong style="font-size:18px;color:var(--emerald);">${state.stats.active_field || 0}</strong></div>
        <div>ИНЦИДЕНТЫ<br><strong style="font-size:18px;color:var(--amber);">${state.stats.incidents_count || 0}</strong></div>
        <div>МЕДИА ./data<br><strong style="font-size:18px;color:var(--gold);">${state.stats.media_files || 0}</strong></div>
      </div>
    </div>
    <div class="hud-frame" style="padding:10px;flex:1;min-height:0;overflow:hidden;">
      <div class="section-label"><span>ПОТОК ПЕРЕХВАТА</span><span class="mono-tag">LIVE</span></div>
      <div style="display:flex;flex-direction:column;gap:7px;font-family:var(--font-mono);font-size:11px;color:var(--text-muted);">
        ${state.interceptLogs.map((l) => `<div style="border-left:2px solid var(--cyan);padding-left:7px;">${esc(l)}</div>`).join("")}
      </div>
    </div>`;

  document.getElementById("hud-footer").innerHTML = `
    <span>GEN-X HYBRIDS // ЗАКРЫТЫЙ КОНТУР СВЯЗИ</span>
    <span>ИСТОЧНИК ДАННЫХ: ./data/ (${state.stats.data_files || 0} ФАЙЛОВ) // ПРОТОКОЛ NEXUS-IX</span>`;

  header.querySelector("#global-search").oninput = (e) => {
    state.searchQuery = e.target.value;
    onUpdate("content");
  };
  header.querySelector("#btn-crt").onclick = () => {
    sfx.click();
    state.scanlines = !state.scanlines;
    document.body.classList.toggle("scanlines-on", state.scanlines);
    onUpdate("shell");
  };
  header.querySelector("#btn-audio").onclick = () => {
    sfx.toggle();
    onUpdate("shell");
  };
  header.querySelector("#btn-synth").onclick = () => {
    sfx.scan();
    onUpdate("open-synth");
  };
  nav.querySelectorAll("[data-view]").forEach((btn) => {
    btn.onclick = () => {
      sfx.click();
      state.activeView = btn.dataset.view;
      onUpdate("all");
    };
  });
  nav.querySelector("#filter-class").onchange = (e) => {
    state.classFilter = e.target.value;
    onUpdate("content");
  };
  nav.querySelector("#filter-status").onchange = (e) => {
    state.statusFilter = e.target.value;
    onUpdate("content");
  };
  nav.querySelector("#nav-crest-img").onclick = () => openLightbox(banner, org.motto);
}
