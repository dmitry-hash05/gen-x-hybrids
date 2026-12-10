import {
  appendStaticNote,
  createStaticSubject,
  loadStaticBootstrap,
  updateStaticStatus,
} from "./static_store.js";

const jsonHeaders = { "Content-Type": "application/json" };
let useStaticMode = !["127.0.0.1", "localhost"].includes(window.location.hostname);

export function mediaUrl(filename) {
  return `./data/${encodeURIComponent(filename)}`;
}

export async function fetchBootstrap() {
  if (!useStaticMode) {
    try {
      const res = await fetch("./api/bootstrap");
      const ctype = res.headers.get("content-type") || "";
      if (res.ok && ctype.includes("application/json")) {
        return res.json();
      }
    } catch {
      // Fallback to static data/ mode
    }
    useStaticMode = true;
  }
  return loadStaticBootstrap();
}

export async function createSubject(payload) {
  if (useStaticMode) return createStaticSubject(payload);
  const res = await fetch("./api/subjects/generate", {
    method: "POST",
    headers: jsonHeaders,
    body: JSON.stringify(payload || {}),
  });
  if (!res.ok) throw new Error(`Create failed: ${res.status}`);
  return res.json();
}

export async function appendNote(subjectId, text, author) {
  if (useStaticMode) return appendStaticNote(subjectId, text, author);
  const res = await fetch(`./api/subjects/${encodeURIComponent(subjectId)}/notes`, {
    method: "POST",
    headers: jsonHeaders,
    body: JSON.stringify({ text, author }),
  });
  if (!res.ok) throw new Error(`Note failed: ${res.status}`);
  return res.json();
}

export async function updateSubjectStatus(subjectId, status) {
  if (useStaticMode) return updateStaticStatus(subjectId, status);
  const res = await fetch(`./api/subjects/${encodeURIComponent(subjectId)}/status`, {
    method: "POST",
    headers: jsonHeaders,
    body: JSON.stringify({ status }),
  });
  if (!res.ok) throw new Error(`Status update failed: ${res.status}`);
  return res.json();
}
