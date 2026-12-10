import { mediaUrl } from "./api.js";
import { sfx } from "./audio.js";
import { esc, state } from "./state.js";
import { drawSectorMap, stopDnaCanvas } from "./visualizers.js";

export function renderSurveillanceView(mainEl, onRefresh) {
  stopDnaCanvas();
  const sectors = state.organization?.sectors || [];
  const activeSector = sectors.find((s) => s.id === state.activeSectorId) || sectors[0];
  const sectorIncidents = state.incidents.filter((i) => !activeSector || i.sector === activeSector.id);
  const feeds = state.mediaIndex.filter((m) => m.kind === "video");

  mainEl.innerHTML = `
    <div class="grid-2" style="margin-bottom:16px;">
      <div class="hud-frame" style="padding:14px;">
        <div class="section-label"><span>ТАКТИЧЕСКАЯ КАРТА СЕКТОРОВ</span><span class="mono-tag">CLICK NODE</span></div>
        <canvas id="sector-map-canvas" width="520" height="230" style="width:100%;height:auto;border:1px solid var(--border-dim);cursor:pointer;"></canvas>
      </div>
      <div class="hud-frame" style="padding:14px;">
        <div class="section-label"><span>АКТИВНЫЙ СЕКТОР</span><span class="badge ${activeSector?.status === "ALERT" ? "badge-danger" : "badge-ok"}">${esc(activeSector?.status || "ONLINE")}</span></div>
        <h3 style="font-family:var(--font-display);color:var(--gold);margin-bottom:6px;">${esc(activeSector?.name || "NEXUS")}</h3>
        <div style="color:var(--text-muted);font-size:13px;margin-bottom:10px;">
          Регион: <strong style="color:var(--text-main);">${esc(activeSector?.region)}</strong><br/>
          Куратор: <strong style="color:var(--cyan);">${esc(activeSector?.lead)}</strong>
        </div>
        <div class="section-label"><span>СВЯЗАННЫЕ ИНЦИДЕНТЫ СЕКТОРА</span></div>
        <div style="display:flex;flex-direction:column;gap:8px;">
          ${(sectorIncidents.length ? sectorIncidents : state.incidents.slice(0, 2)).map((inc) => `
            <div style="padding:8px;background:rgba(4,9,17,0.8);border-left:2px solid var(--amber);">
              <div class="mono-tag">${esc(inc.id)} // ${esc(inc.timestamp)}</div>
              <div style="font-weight:600;">${esc(inc.title)}</div>
              <button class="btn" style="margin-top:6px;" data-jump-subj="${esc(inc.lead_id)}">ОТКРЫТЬ ДОСЬЕ ${esc(inc.lead_id)}</button>
            </div>`).join("")}
        </div>
      </div>
    </div>
    <div class="hud-frame" style="padding:14px;">
      <div class="section-label"><span>СТЕНА ВИДЕОПЕРЕХВАТА (./data/*.mp4)</span><span class="mono-tag">${feeds.length} КАНАЛОВ</span></div>
      <div class="grid-3">
        ${feeds.map((f, idx) => `
          <div class="hud-frame" style="padding:10px;">
            <div class="mono-tag" style="margin-bottom:6px;">CAM-0${idx + 1} // ${esc((f.linked_to || []).join(", ") || "NEXUS")}</div>
            <video controls preload="metadata" src="${mediaUrl(f.name)}" style="width:100%;height:175px;background:#000;object-fit:cover;"></video>
            <div style="font-size:11px;color:var(--text-muted);margin-top:6px;word-break:break-word;">${esc(f.name)}</div>
          </div>`).join("")}
      </div>
    </div>`;

  const mapCanvas = mainEl.querySelector("#sector-map-canvas");
  drawSectorMap(mapCanvas, sectors, state.activeSectorId, (sid) => {
    sfx.click();
    state.activeSectorId = sid;
    onRefresh();
  });

  mainEl.querySelectorAll("[data-jump-subj]").forEach((btn) => {
    btn.onclick = () => {
      sfx.click();
      state.selectedSubjectId = btn.dataset.jumpSubj;
      state.activeView = "dossiers";
      onRefresh("all");
    };
  });
}
