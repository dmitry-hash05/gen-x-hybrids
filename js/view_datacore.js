import { createSubject, fetchBootstrap } from "./api.js";
import { sfx } from "./audio.js";
import { esc, pushIntercept, setBootstrapData, state } from "./state.js";
import { openLightbox } from "./ui_shell.js";
import { stopDnaCanvas } from "./visualizers.js";

function formatSize(bytes) {
  if (bytes > 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

export function renderDataCoreView(mainEl, onRefresh) {
  stopDnaCanvas();
  const files = state.mediaIndex || [];
  const images = files.filter((f) => f.kind === "image");
  const videos = files.filter((f) => f.kind === "video");
  const registries = files.filter((f) => f.kind === "registry");

  mainEl.innerHTML = `
    <div class="hud-frame" style="padding:14px;margin-bottom:14px;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px;">
      <div>
        <div class="mono-tag">ИСТОЧНИК ДАННЫХ: ./data/</div>
        <h2 style="font-family:var(--font-display);color:var(--gold);">ИНДЕКС И ГЕНЕРАЦИЯ ИЗ ПАПКИ DATA</h2>
        <div style="font-size:13px;color:var(--text-muted);">
          Всего объектов: ${files.length} (Изображения: ${images.length}, Видео: ${videos.length}, JSON-реестры: ${registries.length})
        </div>
      </div>
      <div style="display:flex;gap:8px;">
        <button id="btn-rescan-data" class="btn">ПЕРЕСКАНИРОВАТЬ ./data</button>
        <button id="btn-gen-from-data" class="btn btn-gold">СИНТЕЗИРОВАТЬ ДОСЬЕ ИЗ ./data</button>
      </div>
    </div>

    <div class="hud-frame" style="padding:14px;">
      <div class="section-label"><span>АКТУАЛЬНЫЙ РЕЕСТР ФАЙЛОВ ./data/</span><span class="badge badge-ok">SYNC ACTIVE</span></div>
      <div style="display:flex;flex-direction:column;gap:8px;">
        ${files.map((f) => `
          <div style="display:grid;grid-template-columns:84px 1fr 90px 180px;gap:10px;align-items:center;padding:8px 10px;border:1px solid var(--border-dim);background:rgba(4,9,17,0.75);font-size:12px;">
            <span class="badge ${f.kind === "video" ? "badge-warn" : f.kind === "image" ? "badge-cyan" : "badge-gold"}">${esc(f.kind)}</span>
            <span style="word-break:break-word;font-family:var(--font-mono);">${esc(f.name)}</span>
            <span style="font-family:var(--font-mono);color:var(--text-muted);">${formatSize(f.size_bytes)}</span>
            <span style="text-align:right;">
              ${f.kind === "image" ? `<button class="btn" data-preview="${esc(f.name)}">ПРОСМОТР</button>` : ""}
              <span class="mono-tag">${esc((f.linked_to || []).join(", ") || "READY")}</span>
            </span>
          </div>`).join("")}
      </div>
    </div>`;

  mainEl.querySelector("#btn-rescan-data").onclick = async () => {
    sfx.scan();
    const fresh = await fetchBootstrap();
    setBootstrapData(fresh);
    pushIntercept(`Пересканирована папка ./data/: ${fresh.stats.data_files} файлов`);
    onRefresh("all");
  };

  mainEl.querySelector("#btn-gen-from-data").onclick = async () => {
    sfx.alert();
    const res = await createSubject({});
    const fresh = await fetchBootstrap();
    setBootstrapData(fresh);
    state.selectedSubjectId = res.subject.id;
    state.activeView = "dossiers";
    pushIntercept(`Автосинтез из ./data/: ${res.subject.id} (${res.subject.codename})`);
    onRefresh("all");
  };

  mainEl.querySelectorAll("[data-preview]").forEach((btn) => {
    btn.onclick = () => openLightbox(btn.dataset.preview, btn.dataset.preview);
  });
}
