export const state = {
  organization: null,
  subjects: [],
  incidents: [],
  mediaIndex: [],
  stats: {},
  activeView: "dossiers",
  selectedSubjectId: "GX-01",
  dossierTab: "profile",
  selectedVideoIdx: 0,
  searchQuery: "",
  classFilter: "ALL",
  statusFilter: "ALL",
  scanlines: true,
  activeSectorId: "PL-KRK",
  labCompareA: "GX-01",
  labCompareB: "GX-02",
  labCaseId: "INC-KRK-02",
  labFilter: "normal",
  interceptLogs: [
    "NEXUS-IX // Синхронизация каталога ./data/ завершена",
    "FR-NOR // Офели Бомон (GX-07): криптоанализ канала Онфлёр активен",
    "PL-KRK // Магдалена Зелиньска: передан образец улики №2",
    "RU-KMS // Сергей Крылов: импульсный энергомодуль в норме (94.2%)",
    "GEN-LAB-04 // Генри Монтгомери: секвенирование GX-01/GX-02 активно",
  ],
};

export function setBootstrapData(payload) {
  state.organization = payload.organization || {};
  state.subjects = payload.subjects || [];
  state.incidents = payload.incidents || [];
  state.mediaIndex = payload.media_index || [];
  state.stats = payload.stats || {};
  if (!state.subjects.some((s) => s.id === state.selectedSubjectId) && state.subjects[0]) {
    state.selectedSubjectId = state.subjects[0].id;
  }
}

export function getSelectedSubject() {
  return state.subjects.find((s) => s.id === state.selectedSubjectId) || state.subjects[0] || null;
}

export function getFilteredSubjects() {
  const q = state.searchQuery.trim().toLowerCase();
  return state.subjects.filter((s) => {
    if (state.classFilter !== "ALL" && s.hybrid_class !== state.classFilter) return false;
    if (state.statusFilter !== "ALL" && s.status !== state.statusFilter) return false;
    if (!q) return true;
    const hay = [
      s.id,
      s.codename,
      s.name,
      s.latin_name,
      s.species,
      s.nationality,
      s.origin,
      s.role,
      s.secondary_role,
      s.department,
      s.bio,
      s.geography?.birthplace,
      s.geography?.region,
      s.geography?.childhood_city,
      ...(s.biography_sections || []).flatMap((sec) => [sec.title, ...(sec.paragraphs || [])]),
      ...(s.abilities || []),
      ...(s.equipment || []),
    ]
      .join(" ")
      .toLowerCase();
    return hay.includes(q);
  });
}

export function pushIntercept(line) {
  const stamp = new Date().toTimeString().slice(0, 8);
  state.interceptLogs.unshift(`[${stamp}] ${line}`);
  if (state.interceptLogs.length > 18) state.interceptLogs.pop();
}

export function statusBadgeClass(status) {
  if (status === "ACTIVE FIELD") return "badge-ok";
  if (status === "LAB ISOLATION") return "badge-cyan";
  if (status === "SURVEILLANCE") return "badge-warn";
  if (status === "ANOMALY WATCH") return "badge-danger";
  return "badge-gold";
}

export function esc(str) {
  return String(str ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}
