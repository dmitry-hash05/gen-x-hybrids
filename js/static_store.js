const STORAGE_KEYS = {
  custom: "gx_custom_subjects",
  notes: "gx_notes_log",
  status: "gx_status_overrides",
};

const CODENAME_SEEDS = [
  ["LYNX-ECHO", "FELID-HYBRID", "Человек-рысь (Homo sapiens × Lynx lynx)", "PL-KRK"],
  ["AMUR-SPARK", "FELID-HYBRID", "Человек-тигр (Homo sapiens × Panthera tigris altaica)", "RU-KMS"],
  ["LUPUS-HELIX", "CANID-HYBRID", "Человек-волк (Homo sapiens × Canis lupus)", "GEN-LAB-04"],
  ["VULPES-TRACE", "CANID-HYBRID", "Человек-лиса (Homo sapiens × Vulpes vulpes)", "HQ-HERALD"],
];

function readLocal(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeLocal(key, val) {
  try {
    localStorage.setItem(key, JSON.stringify(val));
  } catch {
    // Ignore storage quota errors in private browsing
  }
}

async function fetchJson(url, fallback) {
  const res = await fetch(url);
  if (!res.ok) return fallback;
  return res.json();
}

export async function loadStaticBootstrap() {
  const [org, core, operatives, archive, customFile, incidents, manifest] = await Promise.all([
    fetchJson("./data/organization.json", {}),
    fetchJson("./data/subjects_core.json", []),
    fetchJson("./data/subjects_operatives.json", []),
    fetchJson("./data/subjects_archive.json", []),
    fetchJson("./data/subjects_custom.json", []),
    fetchJson("./data/incidents.json", []),
    fetchJson("./data/manifest.json", { media_index: [] }),
  ]);

  const localCustom = readLocal(STORAGE_KEYS.custom, []);
  const notesLog = readLocal(STORAGE_KEYS.notes, {});
  const statusMap = readLocal(STORAGE_KEYS.status, {});

  const subjects = [...core, ...operatives, ...archive, ...customFile, ...localCustom].map((item) => ({
    ...item,
    status: statusMap[item.id] || item.status,
    notes: [...(item.notes || []), ...(notesLog[item.id] || [])],
  }));

  const mediaIndex = manifest.media_index || [];
  return {
    organization: org,
    subjects,
    incidents,
    media_index: mediaIndex,
    stats: {
      total_subjects: subjects.length,
      active_field: subjects.filter((s) => s.status === "ACTIVE FIELD").length,
      incidents_count: incidents.length,
      media_files: mediaIndex.filter((m) => m.kind === "image" || m.kind === "video").length,
      data_files: mediaIndex.length,
    },
  };
}

export async function createStaticSubject(input = {}) {
  const boot = await loadStaticBootstrap();
  const imgs = boot.media_index.filter((m) => m.kind === "image").map((m) => m.name);
  const vids = boot.media_index.filter((m) => m.kind === "video").map((m) => m.name);
  const maxNum = boot.subjects.reduce((m, s) => {
    const n = Number(String(s.id || "").replace("GX-", ""));
    return Number.isFinite(n) ? Math.max(m, n) : m;
  }, 6);

  const newId = `GX-${String(maxNum + 1).padStart(2, "0")}`;
  const [code, hClass, sp, sec] = CODENAME_SEEDS[Math.floor(Math.random() * CODENAME_SEEDS.length)];
  const portrait = input.portrait || imgs[0] || "Геральдическое знамя Gen-X Hybrids.png";
  const video = vids[Math.floor(Math.random() * vids.length)];
  const now = new Date().toISOString().slice(0, 16).replace("T", " ");

  const record = {
    id: newId,
    codename: (input.codename || `${code}-${newId.slice(-2)}`).toUpperCase(),
    name: input.name || `Оперативник ${newId}`,
    latin_name: `Subject ${newId}`,
    species: input.species || sp,
    hybrid_class: input.hybrid_class || hClass,
    birth_year: 1989,
    age: 37,
    origin: input.origin || `Сектор ${input.sector || sec}`,
    role: input.role || "Аналитик полевых биосигнатур",
    sector: input.sector || sec,
    clearance: "ALPHA-5",
    threat_level: 3,
    status: "SURVEILLANCE",
    genome_stability: 93.8,
    provenance: "Синтезировано из архива ./data/ (локальная сессия)",
    portrait,
    sheets: [],
    gallery: [{ file: portrait, caption: `Опорный кадр ./data/ для ${newId}` }],
    videos: video ? [{ file: video, title: "АРХИВНЫЙ ПОТОК ./data", transcript: "Связанный видеопоток архива." }] : [],
    bio: input.bio || `Зарегистрирован на базе материалов ./data/ для сектора ${input.sector || sec}.`,
    abilities: ["Обострённая сенсорика", "Адаптивный метаболизм", "Тактическая синхронизация"],
    equipment: ["Терминал NEXUS-IX", "Полевой биодатчик"],
    metrics: { vision: 88, hearing: 86, strength: 80, intellect: 91, reflexes: 87, stealth: 85 },
    notes: [{ date: now, author: "СИНТЕЗАТОР NEXUS-IX", text: `Досье ${newId} создано из «${portrait}».` }],
  };

  const list = readLocal(STORAGE_KEYS.custom, []);
  list.push(record);
  writeLocal(STORAGE_KEYS.custom, list);
  return { subject: record };
}

export function appendStaticNote(subjectId, text, author) {
  const notesLog = readLocal(STORAGE_KEYS.notes, {});
  const entry = {
    date: new Date().toISOString().slice(0, 16).replace("T", " "),
    author: author || "ОПЕРАТОР OMEGA-7",
    text,
  };
  notesLog[subjectId] = [...(notesLog[subjectId] || []), entry];
  writeLocal(STORAGE_KEYS.notes, notesLog);
  return { note: entry };
}

export function updateStaticStatus(subjectId, status) {
  const statusMap = readLocal(STORAGE_KEYS.status, {});
  statusMap[subjectId] = status;
  writeLocal(STORAGE_KEYS.status, statusMap);
  return { id: subjectId, status };
}
