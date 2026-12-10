import { fetchBootstrap, mediaUrl, updateSubjectStatus } from "./api.js";
import { sfx } from "./audio.js";
import {
  esc,
  getFilteredSubjects,
  getSelectedSubject,
  pushIntercept,
  setBootstrapData,
  state,
  statusBadgeClass,
} from "./state.js";
import { openLightbox } from "./ui_shell.js";
import { bindDossierTabEvents, renderDossierTabContent } from "./view_dossier_tabs.js";
import { startDnaCanvas, stopDnaCanvas } from "./visualizers.js";

const TABS = [
  { id: "profile", label: "ПРОФИЛЬ И ГЕНОМ" },
  { id: "video", label: "ВИДЕО-БРИФИНГ" },
  { id: "equipment", label: "СНАРЯЖЕНИЕ И УЛИКИ" },
  { id: "notes", label: "ОПЕРАТИВНЫЙ ЖУРНАЛ" },
];

export function renderDossiersView(mainEl, onRefresh) {
  stopDnaCanvas();
  const list = getFilteredSubjects();
  const active = list.find((s) => s.id === state.selectedSubjectId) || list[0] || getSelectedSubject();
  if (active) state.selectedSubjectId = active.id;

  mainEl.innerHTML = `
    <div class="dossier-layout">
      <section class="roster-list">
        <div class="section-label"><span>РЕЕСТР СУБЪЕКТОВ</span><span class="mono-tag">${list.length} НАЙДЕНО</span></div>
        ${list.length ? list.map((s) => `
          <article class="hud-frame subject-card ${active && active.id === s.id ? "selected" : ""}" data-sid="${esc(s.id)}">
            <img class="subject-thumb" src="${mediaUrl(s.portrait)}" alt="${esc(s.name)}" />
            <div>
              <div style="display:flex;justify-content:space-between;gap:4px;align-items:center;">
                <span class="mono-tag">${esc(s.id)} // ${esc(s.codename)}</span>
              </div>
              <div style="font-weight:700;font-size:15px;">${esc(s.name)}</div>
              <div style="font-size:12px;color:var(--text-muted);margin-bottom:4px;">${esc(s.role)}</div>
              <span class="badge ${statusBadgeClass(s.status)}">${esc(s.status)}</span>
            </div>
          </article>`).join("") : `<div class="hud-frame" style="padding:16px;color:var(--text-muted);">Совпадений по фильтру не найдено.</div>`}
      </section>
      <section id="dossier-inspector">
        ${active ? renderInspector(active) : ""}
      </section>
    </div>`;

  mainEl.querySelectorAll("[data-sid]").forEach((card) => {
    card.onclick = () => {
      sfx.click();
      state.selectedSubjectId = card.dataset.sid;
      state.selectedVideoIdx = 0;
      onRefresh();
    };
  });

  if (active) {
    startDnaCanvas(mainEl.querySelector("#hero-dna-canvas"), active);
    mainEl.querySelector("#hero-portrait-img").onclick = () => openLightbox(active.portrait, active.name);
    mainEl.querySelectorAll("[data-dtab]").forEach((btn) => {
      btn.onclick = () => {
        sfx.click();
        state.dossierTab = btn.dataset.dtab;
        onRefresh();
      };
    });
    mainEl.querySelector("#status-changer").onchange = async (e) => {
      await updateSubjectStatus(active.id, e.target.value);
      const fresh = await fetchBootstrap();
      setBootstrapData(fresh);
      pushIntercept(`${active.id} // Статус изменён на ${e.target.value}`);
      sfx.alert();
      onRefresh();
    };
    bindDossierTabEvents(mainEl.querySelector("#dossier-tab-body"), active, onRefresh);
  }
}

function renderInspector(s) {
  return `
    <div class="hud-frame inspector-hero">
      <img id="hero-portrait-img" class="hero-portrait" src="${mediaUrl(s.portrait)}" alt="${esc(s.name)}" style="cursor:zoom-in;" />
      <div>
        <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-bottom:6px;">
          <span class="mono-tag">${esc(s.id)} // ${esc(s.codename)}</span>
          <span class="badge badge-gold">УГРОЗА: ${esc(s.threat_level)}/5</span>
          <span class="badge badge-cyan">${esc(s.clearance)}</span>
        </div>
        <h2 style="font-family:var(--font-display);font-size:22px;color:#fff;">
          ${esc(s.name)}
          ${s.latin_name ? `<span style="font-size:13px;color:var(--text-muted);font-weight:400;"> // ${esc(s.latin_name)}</span>` : ""}
        </h2>
        <div style="color:var(--gold);font-size:13px;margin-bottom:8px;">${esc(s.species)}</div>
        <div class="grid-2" style="font-size:13px;color:var(--text-muted);gap:6px;">
          <div>Сектор: <strong style="color:var(--text-main);">${esc(s.sector)}</strong></div>
          <div>Возраст / Год: <strong style="color:var(--text-main);">${esc(s.age_label || s.age || "Н/Д")} (${s.birth_year || "—"})</strong></div>
          <div>Должность: <strong style="color:var(--text-main);">${esc(s.role)}${s.secondary_role ? ` · ${esc(s.secondary_role)}` : ""}</strong></div>
          <div>Стабильность ДНК: <strong style="color:var(--emerald);">${esc(s.genome_stability)}%</strong></div>
        </div>
        <div style="margin-top:10px;display:flex;align-items:center;gap:8px;">
          <span class="mono-tag">СТАТУС:</span>
          <select id="status-changer" class="select" style="width:auto;padding:4px 8px;">
            ${["ACTIVE FIELD", "LAB ISOLATION", "SURVEILLANCE", "ANOMALY WATCH"]
              .map((st) => `<option value="${st}" ${s.status === st ? "selected" : ""}>${st}</option>`)
              .join("")}
          </select>
        </div>
      </div>
      <div style="display:flex;flex-direction:column;justify-content:space-between;align-items:center;">
        <div class="mono-tag">ДНК-РЕЗОНАНС</div>
        <canvas id="hero-dna-canvas" width="175" height="125"></canvas>
        <div class="mono-tag" style="color:var(--emerald);">SYNC OK</div>
      </div>
    </div>
    <div class="tab-bar">
      ${TABS.map((t) => `<button class="btn ${state.dossierTab === t.id ? "btn-active" : ""}" data-dtab="${t.id}">${t.label}</button>`).join("")}
    </div>
    <div id="dossier-tab-body">${renderDossierTabContent(s)}</div>`;
}
