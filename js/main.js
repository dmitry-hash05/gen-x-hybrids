import { fetchBootstrap } from "./api.js";
import { sfx } from "./audio.js";
import { openSynthesizeModal } from "./modal_synthesize.js";
import { setBootstrapData, state } from "./state.js";
import { renderShell } from "./ui_shell.js";
import { renderDataCoreView } from "./view_datacore.js";
import { renderDossiersView } from "./view_dossiers.js";
import { renderLabView } from "./view_lab.js";
import { renderSurveillanceView } from "./view_surveillance.js";

const BOOT_STEPS = [
  "Инициализация ядра NEXUS-IX...",
  "Проверка геральдического сертификата GEN-X HYBRIDS (EST. 2014)...",
  "Индексация мультимедийных архивов ./data/...",
  "Калибровка биометрических датчиков: PL-KRK / RU-KMS / GEN-LAB-04...",
  "Доступ OMEGA-7 подтверждён.",
];

function renderContent(onUpdate) {
  const mainEl = document.getElementById("hud-main");
  if (state.activeView === "dossiers") renderDossiersView(mainEl, onUpdate);
  else if (state.activeView === "surveillance") renderSurveillanceView(mainEl, onUpdate);
  else if (state.activeView === "lab") renderLabView(mainEl, onUpdate);
  else if (state.activeView === "datacore") renderDataCoreView(mainEl, onUpdate);
}

function updateUI(scope = "all") {
  if (scope === "open-synth") {
    openSynthesizeModal(() => updateUI("all"));
    return;
  }
  if (scope === "all" || scope === "shell") {
    renderShell(updateUI);
  }
  if (scope === "all" || scope === "content") {
    renderContent(updateUI);
  }
}

function runBootSequence() {
  const bootEl = document.getElementById("boot-screen");
  const shellEl = document.getElementById("app-shell");
  const logEl = document.getElementById("boot-log");
  const barEl = document.getElementById("boot-bar");
  const enterBtn = document.getElementById("boot-enter-btn");

  const enterTerminal = () => {
    sfx.scan();
    bootEl.classList.add("hidden");
    shellEl.classList.remove("hidden");
    sessionStorage.setItem("gx_boot_done", "1");
    updateUI("all");
  };

  if (sessionStorage.getItem("gx_boot_done") === "1") {
    bootEl.classList.add("hidden");
    shellEl.classList.remove("hidden");
    updateUI("all");
    return;
  }

  enterBtn.onclick = enterTerminal;
  let step = 0;
  const timer = setInterval(() => {
    if (step < BOOT_STEPS.length) {
      logEl.textContent += (step ? "\n" : "") + `> ${BOOT_STEPS[step]}`;
      barEl.style.width = `${((step + 1) / BOOT_STEPS.length) * 100}%`;
      step += 1;
    } else {
      clearInterval(timer);
    }
  }, 240);
}

function bindGlobalKeys() {
  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      document.getElementById("modal-root").classList.add("hidden");
      document.getElementById("lightbox-root").classList.add("hidden");
    }
    if (e.key === "/" && document.activeElement?.tagName !== "INPUT" && document.activeElement?.tagName !== "TEXTAREA") {
      e.preventDefault();
      document.getElementById("global-search")?.focus();
    }
  });
}

async function init() {
  try {
    const payload = await fetchBootstrap();
    setBootstrapData(payload);
    bindGlobalKeys();
    runBootSequence();
  } catch (err) {
    document.getElementById("boot-log").textContent = `ОШИБКА ИНИЦИАЛИЗАЦИИ: ${err.message}`;
  }
}

init();
