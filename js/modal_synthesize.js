import { createSubject, fetchBootstrap } from "./api.js";
import { sfx } from "./audio.js";
import { esc, pushIntercept, setBootstrapData, state } from "./state.js";

export function openSynthesizeModal(onDone) {
  const root = document.getElementById("modal-root");
  const images = state.mediaIndex.filter((m) => m.kind === "image");
  const classes = state.organization?.classes || [];
  const sectors = state.organization?.sectors || [];

  root.classList.remove("hidden");
  root.innerHTML = `
    <div class="hud-frame modal-panel">
      <div class="section-label">
        <span>ПРОТОКОЛ СИНТЕЗА НОВОГО ДОСЬЕ // ИСТОЧНИК: ./data</span>
        <button id="modal-close" class="btn">ЗАКРЫТЬ</button>
      </div>
      <h2 style="font-family:var(--font-display);color:var(--gold);margin-bottom:12px;">РЕГИСТРАЦИЯ СУБЪЕКТА GEN-X</h2>
      <form id="synth-form" style="display:flex;flex-direction:column;gap:10px;">
        <div class="grid-2">
          <div><div class="mono-tag">Имя / Позывной</div><input name="name" class="input" placeholder="Например: Елена Волкова" /></div>
          <div><div class="mono-tag">Кодовое имя</div><input name="codename" class="input" placeholder="LUPUS-SHADOW" /></div>
        </div>
        <div class="grid-2">
          <div>
            <div class="mono-tag">Класс гибрида</div>
            <select name="hybrid_class" class="select">
              ${classes.map((c) => `<option value="${esc(c.id)}">${esc(c.label)}</option>`).join("")}
            </select>
          </div>
          <div>
            <div class="mono-tag">Сектор приписки</div>
            <select name="sector" class="select">
              ${sectors.map((s) => `<option value="${esc(s.id)}">${esc(s.name)}</option>`).join("")}
            </select>
          </div>
        </div>
        <div class="grid-2">
          <div><div class="mono-tag">Биологический вид</div><input name="species" class="input" placeholder="Homo sapiens × ..." /></div>
          <div><div class="mono-tag">Специализация</div><input name="role" class="input" placeholder="Оперативник-аналитик" /></div>
        </div>
        <div>
          <div class="mono-tag">Опорный медиафайл из ./data/</div>
          <select name="portrait" class="select">
            ${images.map((img) => `<option value="${esc(img.name)}">${esc(img.name)}</option>`).join("")}
          </select>
        </div>
        <div>
          <div class="mono-tag">Аналитическая справка</div>
          <textarea name="bio" rows="3" class="textarea" placeholder="Оставьте пустым для автогенерации на основе лора и инцидентов из ./data/"></textarea>
        </div>
        <div style="display:flex;justify-content:flex-end;gap:10px;margin-top:6px;">
          <button type="button" id="btn-auto-synth" class="btn">АВТО-СИНТЕЗ ИЗ ./data/</button>
          <button type="submit" class="btn btn-gold">ЗАРЕГИСТРИРОВАТЬ В БАЗУ</button>
        </div>
      </form>
    </div>`;

  const close = () => root.classList.add("hidden");
  document.getElementById("modal-close").onclick = close;
  root.onclick = (e) => {
    if (e.target === root) close();
  };

  async function submitPayload(payload) {
    const res = await createSubject(payload);
    const created = res.subject;
    const fresh = await fetchBootstrap();
    setBootstrapData(fresh);
    state.selectedSubjectId = created.id;
    state.activeView = "dossiers";
    pushIntercept(`Создано досье ${created.id} (${created.codename}) из ./data/`);
    sfx.alert();
    close();
    onDone();
  }

  document.getElementById("btn-auto-synth").onclick = () => submitPayload({});
  document.getElementById("synth-form").onsubmit = (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    submitPayload(Object.fromEntries(fd.entries()));
  };
}
