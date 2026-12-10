import { mediaUrl } from "./api.js";
import { sfx } from "./audio.js";
import { esc, state } from "./state.js";
import { openLightbox } from "./ui_shell.js";
import { drawRadarChart, stopDnaCanvas } from "./visualizers.js";

const FILTERS = [
  { id: "normal", label: "ОПТИКА" },
  { id: "nv", label: "НОЧНОЕ ЗРЕНИЕ" },
  { id: "thermal", label: "ТЕРМОГРАММА" },
  { id: "uv", label: "УФ-СПЕКТР" },
];

export function renderLabView(mainEl, onRefresh) {
  stopDnaCanvas();
  const subjects = state.subjects;
  const subA = subjects.find((s) => s.id === state.labCompareA) || subjects[0];
  const subB = subjects.find((s) => s.id === state.labCompareB) || subjects[1] || subjects[0];
  const activeCase = state.incidents.find((i) => i.id === state.labCaseId) || state.incidents[0];

  mainEl.innerHTML = `
    <div class="grid-2" style="margin-bottom:16px;">
      <div class="hud-frame" style="padding:14px;">
        <div class="section-label"><span>КОМПАРАТОР ГЕНОМОВ</span><span class="mono-tag">OVERLAY</span></div>
        <div class="grid-2" style="margin-bottom:10px;">
          <div>
            <div class="mono-tag" style="color:var(--cyan);">ОБРАЗЕЦ А (CYAN)</div>
            <select id="cmp-a" class="select">
              ${subjects.map((s) => `<option value="${esc(s.id)}" ${subA?.id === s.id ? "selected" : ""}>${esc(s.id)} — ${esc(s.name)}</option>`).join("")}
            </select>
          </div>
          <div>
            <div class="mono-tag" style="color:var(--gold);">ОБРАЗЕЦ Б (GOLD)</div>
            <select id="cmp-b" class="select">
              ${subjects.map((s) => `<option value="${esc(s.id)}" ${subB?.id === s.id ? "selected" : ""}>${esc(s.id)} — ${esc(s.name)}</option>`).join("")}
            </select>
          </div>
        </div>
        <div style="display:flex;justify-content:center;">
          <canvas id="lab-radar-cmp" width="340" height="255"></canvas>
        </div>
        <div style="font-family:var(--font-mono);font-size:11px;color:var(--text-muted);text-align:center;">
          Совместимость тандема: <strong style="color:var(--emerald);">${calcSynergy(subA, subB)}%</strong> // Δ Стабильности: ${Math.abs((subA?.genome_stability || 0) - (subB?.genome_stability || 0)).toFixed(1)}%
        </div>
      </div>

      <div class="hud-frame" style="padding:14px;">
        <div class="section-label"><span>КРИМИНАЛИСТИЧЕСКИЙ АНАЛИЗАТОР УЛИК</span><span class="badge badge-warn">${esc(activeCase?.severity || "LAB")}</span></div>
        <select id="case-select" class="select" style="margin-bottom:10px;">
          ${state.incidents.map((inc) => `<option value="${esc(inc.id)}" ${activeCase?.id === inc.id ? "selected" : ""}>${esc(inc.id)} — ${esc(inc.title)}</option>`).join("")}
        </select>
        <div class="tab-bar" style="margin-bottom:10px;">
          ${FILTERS.map((f) => `<button class="btn ${state.labFilter === f.id ? "btn-active" : ""}" data-lfilt="${f.id}">${f.label}</button>`).join("")}
        </div>
        <div class="lab-stage hud-frame" style="padding:8px;">
          <img id="lab-case-img" class="${state.labFilter !== "normal" ? "filter-" + state.labFilter : ""}" src="${mediaUrl(activeCase?.image || "")}" alt="${esc(activeCase?.title)}" style="cursor:zoom-in;" />
        </div>
        <p style="margin-top:8px;font-size:13px;color:var(--text-muted);">${esc(activeCase?.summary)}</p>
        <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:8px;">
          ${(activeCase?.forensic_tags || []).map((t) => `<span class="badge badge-cyan">${esc(t)}</span>`).join("")}
        </div>
      </div>
    </div>`;

  if (subA) drawRadarChart(mainEl.querySelector("#lab-radar-cmp"), subA.metrics, subB?.metrics);

  mainEl.querySelector("#cmp-a").onchange = (e) => {
    state.labCompareA = e.target.value;
    onRefresh();
  };
  mainEl.querySelector("#cmp-b").onchange = (e) => {
    state.labCompareB = e.target.value;
    onRefresh();
  };
  mainEl.querySelector("#case-select").onchange = (e) => {
    sfx.scan();
    state.labCaseId = e.target.value;
    onRefresh();
  };
  mainEl.querySelectorAll("[data-lfilt]").forEach((btn) => {
    btn.onclick = () => {
      sfx.click();
      state.labFilter = btn.dataset.lfilt;
      onRefresh();
    };
  });
  mainEl.querySelector("#lab-case-img").onclick = () => {
    if (activeCase?.image) openLightbox(activeCase.image, activeCase.title);
  };
}

function calcSynergy(a, b) {
  if (!a || !b) return 85;
  const keys = Object.keys(a.metrics || {});
  const total = keys.reduce((acc, k) => acc + Math.max(a.metrics[k] || 0, b.metrics[k] || 0), 0);
  return Math.min(99, Math.round(total / Math.max(1, keys.length)));
}
