import { appendNote, fetchBootstrap, mediaUrl } from "./api.js";
import { sfx } from "./audio.js";
import { esc, pushIntercept, setBootstrapData, state } from "./state.js";
import { openLightbox } from "./ui_shell.js";
import { drawRadarChart } from "./visualizers.js";

function renderExtendedProfile(subject) {
  const metaRows = [
    ["Полное имя", subject.latin_name],
    ["Пол", subject.gender],
    ["Национальность", subject.nationality],
    ["Подразделение", subject.department],
    ["Доп. специализация", subject.secondary_role],
    ["Место рождения", subject.geography?.birthplace],
    ["Регион", subject.geography?.region],
    ["Город детства", subject.geography?.childhood_city],
  ].filter(([, val]) => Boolean(val));

  const sections = subject.biography_sections || [];
  if (!metaRows.length && !sections.length) return "";

  return `
    <div class="hud-frame" style="padding:14px;margin-top:14px;">
      ${metaRows.length ? `
        <div class="section-label"><span>АНКЕТНЫЕ И ГЕОГРАФИЧЕСКИЕ СВЕДЕНИЯ</span><span class="mono-tag">ARCHIVE RECORD</span></div>
        <div class="profile-meta-grid">
          ${metaRows.map(([k, v]) => `
            <div class="profile-meta-item">
              <div class="mono-tag">${esc(k)}</div>
              <div style="color:var(--text-main);margin-top:2px;">${esc(v)}</div>
            </div>`).join("")}
        </div>` : ""}
      ${sections.map((sec) => `
        <div class="bio-section">
          <div class="section-label"><span>${esc(sec.title)}</span><span class="mono-tag">DOSSIER</span></div>
          ${(sec.paragraphs || []).map((p) => `<p class="bio-paragraph">${esc(p)}</p>`).join("")}
        </div>`).join("")}
    </div>`;
}

export function renderDossierTabContent(subject, onRefresh) {
  const tab = state.dossierTab;
  if (tab === "profile") {
    return `
      <div class="grid-2">
        <div class="hud-frame" style="padding:14px;">
          <div class="section-label"><span>БИОГРАФИЯ И ПРОИСХОЖДЕНИЕ</span><span class="mono-tag">${esc(subject.origin)}</span></div>
          <p style="margin-bottom:12px;color:var(--text-main);">${esc(subject.bio)}</p>
          ${subject.provenance ? `<div class="badge badge-cyan" style="margin-bottom:10px;">${esc(subject.provenance)}</div>` : ""}
          <div class="section-label" style="margin-top:8px;"><span>МУТАЦИИ И СПОСОБНОСТИ</span></div>
          <ul style="padding-left:18px;display:flex;flex-direction:column;gap:6px;color:var(--text-muted);">
            ${(subject.abilities || []).map((a) => `<li>${esc(a)}</li>`).join("")}
          </ul>
        </div>
        <div class="hud-frame" style="padding:14px;display:flex;flex-direction:column;align-items:center;">
          <div class="section-label" style="width:100%;"><span>БИОМЕТРИЧЕСКИЙ ПРОФИЛЬ</span><span class="mono-tag">6-AXIS</span></div>
          <canvas id="subject-radar" width="320" height="250"></canvas>
        </div>
      </div>
      ${renderExtendedProfile(subject)}`;
  }

  if (tab === "video") {
    const videos = subject.videos || [];
    if (!videos.length) {
      return `<div class="hud-frame" style="padding:18px;color:var(--text-muted);">Для данного субъекта нет закреплённых видеопотоков в ./data/.</div>`;
    }
    const idx = Math.min(state.selectedVideoIdx, videos.length - 1);
    const active = videos[idx];
    return `
      <div class="hud-frame video-hud-box" style="padding:14px;">
        <div class="section-label"><span>ВИДЕОКАНАЛ // ${esc(active.title)}</span><span class="badge badge-ok">STREAM ./data</span></div>
        <div class="tab-bar" style="margin-bottom:10px;">
          ${videos.map((v, i) => `<button class="btn ${i === idx ? "btn-active" : ""}" data-vidx="${i}">КАНАЛ 0${i + 1}: ${esc(v.title)}</button>`).join("")}
        </div>
        <video controls preload="metadata" src="${mediaUrl(active.file)}"></video>
        <div style="margin-top:10px;padding:10px;background:rgba(4,9,17,0.85);border:1px solid var(--border-dim);font-family:var(--font-mono);font-size:12px;color:var(--emerald);">
          [СТЕНОГРАММА]: ${esc(active.transcript)}
        </div>
      </div>`;
  }

  if (tab === "equipment") {
    const gallery = [
      ...(subject.sheets || []).map((f) => ({ file: f, caption: `Лист персонажа: ${f}` })),
      ...(subject.gallery || []),
    ];
    return `
      <div class="hud-frame" style="padding:14px;margin-bottom:14px;">
        <div class="section-label"><span>ТАКТИЧЕСКОЕ СНАРЯЖЕНИЕ И РАЗРАБОТКИ</span></div>
        <div class="grid-2">
          ${(subject.equipment || []).map((eq) => `<div style="padding:8px 10px;border:1px solid var(--border-dim);background:rgba(4,9,17,0.65);">${esc(eq)}</div>`).join("")}
        </div>
      </div>
      <div class="hud-frame" style="padding:14px;">
        <div class="section-label"><span>АРХИВ ЛИСТОВ И УЛИК (./data)</span><span class="mono-tag">CLICK TO ZOOM</span></div>
        <div class="grid-3">
          ${gallery.map((g) => `
            <div class="hud-frame" style="padding:8px;">
              <img class="media-gallery-img" src="${mediaUrl(g.file)}" alt="${esc(g.caption)}" data-zoom="${esc(g.file)}" data-cap="${esc(g.caption)}" />
              <div style="font-size:12px;color:var(--text-muted);margin-top:6px;">${esc(g.caption)}</div>
            </div>`).join("")}
        </div>
      </div>`;
  }

  return `
    <div class="hud-frame" style="padding:14px;">
      <div class="section-label"><span>ОПЕРАТИВНЫЙ ЖУРНАЛ И ЗАКЛЮЧЕНИЯ</span><span class="mono-tag">${(subject.notes || []).length} ЗАП.</span></div>
      <div style="display:flex;flex-direction:column;gap:8px;margin-bottom:14px;">
        ${(subject.notes || []).map((n) => `
          <div style="padding:10px;border-left:2px solid var(--gold);background:rgba(4,9,17,0.75);">
            <div class="mono-tag">${esc(n.date)} // ${esc(n.author)}</div>
            <div style="margin-top:4px;">${esc(n.text)}</div>
          </div>`).join("")}
      </div>
      <form id="note-form" style="display:flex;gap:8px;">
        <input id="note-input" class="input" placeholder="Добавить оперативную заметку в архив ./data..." required />
        <button class="btn btn-gold" type="submit">ЗАПИСАТЬ</button>
      </form>
    </div>`;
}

export function bindDossierTabEvents(container, subject, onRefresh) {
  const radar = container.querySelector("#subject-radar");
  if (radar) drawRadarChart(radar, subject.metrics);

  container.querySelectorAll("[data-vidx]").forEach((btn) => {
    btn.onclick = () => {
      sfx.click();
      state.selectedVideoIdx = Number(btn.dataset.vidx);
      onRefresh();
    };
  });

  container.querySelectorAll("[data-zoom]").forEach((img) => {
    img.onclick = () => openLightbox(img.dataset.zoom, img.dataset.cap);
  });

  const noteForm = container.querySelector("#note-form");
  if (noteForm) {
    noteForm.onsubmit = async (e) => {
      e.preventDefault();
      const input = container.querySelector("#note-input");
      const text = input.value.trim();
      if (!text) return;
      await appendNote(subject.id, text, "ОПЕРАТОР OMEGA-7");
      const fresh = await fetchBootstrap();
      setBootstrapData(fresh);
      pushIntercept(`${subject.id} // Новая запись добавлена в журнал`);
      sfx.click();
      onRefresh();
    };
  }
}
