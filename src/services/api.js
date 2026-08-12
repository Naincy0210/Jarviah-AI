import axios from "axios";

/**
 * Determine the API Base URL:
 * 1. Explicit VITE_API_BASE_URL if set in environment
 * 2. Localhost fallback (127.0.0.1:8000) when running in browser on localhost/127.0.0.1
 * 3. Relative path ("") when hosted on Cloud Run / Express server
 */
export function getApiBaseUrl() {
  if (import.meta.env.VITE_API_BASE_URL) {
    return import.meta.env.VITE_API_BASE_URL.replace(/\/$/, "");
  }
  if (
    typeof window !== "undefined" &&
    (window.location.hostname === "localhost" ||
      window.location.hostname === "127.0.0.1")
  ) {
    return "http://127.0.0.1:8000";
  }
  return "";
}

export const API_BASE_URL = getApiBaseUrl();

/**
 * Shared Axios instance for Jarvish AI API calls.
 * Attaches JWT from localStorage when present.
 */
const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
  timeout: 30000,
});

api.interceptors.request.use((config) => {
  // Read token directly to avoid circular import with auth.js
  const token = localStorage.getItem("token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  // Let the browser set multipart boundary for FormData uploads
  if (typeof FormData !== "undefined" && config.data instanceof FormData) {
    delete config.headers["Content-Type"];
  }
  return config;
});

export async function fetchHealth() {
  const { data } = await api.get("/health");
  return data;
}

export async function fetchRoot() {
  const { data } = await api.get("/api/info");
  return data;
}

/** Send a message to the LangGraph chat endpoint. */
export async function sendChatMessage(message, sessionId = null) {
  const payload = { message };
  if (sessionId) {
    payload.session_id = sessionId;
  }
  const { data } = await api.post("/chat", payload, { timeout: 120000 });
  return data;
}

/** Load paginated chat history (optionally filtered by session). */
export async function fetchChatHistory({
  page = 1,
  pageSize = 50,
  sessionId = null,
} = {}) {
  const params = { page, page_size: pageSize };
  if (sessionId) {
    params.session_id = sessionId;
  }
  const { data } = await api.get("/chat-history", { params });
  return data;
}

/** Detect emotion from an image blob via POST /emotion */
export async function detectEmotion(file, { sessionId = null, source = "webcam" } = {}) {
  const form = new FormData();
  form.append("file", file, file.name || "frame.jpg");
  form.append("source", source);
  if (sessionId) {
    form.append("session_id", sessionId);
  }
  const { data } = await api.post("/emotion", form, { timeout: 60000 });
  return data;
}

/** Enroll or recognize a face via POST /face-recognition */
export async function recognizeFace(
  file,
  { enroll = false, replaceExisting = true } = {}
) {
  const form = new FormData();
  form.append("file", file, file.name || "face.jpg");
  form.append("enroll", String(enroll));
  form.append("replace_existing", String(replaceExisting));
  const { data } = await api.post("/face-recognition", form, { timeout: 60000 });
  return data;
}

/** Upload a PDF into the knowledge base */
export async function uploadKnowledgePdf(file) {
  const form = new FormData();
  form.append("file", file, file.name || "document.pdf");
  const { data } = await api.post("/knowledge/upload", form, { timeout: 180000 });
  return data;
}

/** List knowledge documents for the current user */
export async function listKnowledgeDocuments() {
  const { data } = await api.get("/knowledge/documents");
  return data;
}

/** Search knowledge chunks */
export async function searchKnowledge(query, topK = 4) {
  const { data } = await api.post("/knowledge/search", {
    query,
    top_k: topK,
  });
  return data;
}

/** Delete a knowledge document by id */
export async function deleteKnowledgeDocument(documentId) {
  const { data } = await api.delete(`/knowledge/documents/${documentId}`);
  return data;
}

/** Attendance check-in for today */
export async function attendanceCheckIn({
  source = "manual",
  notes = null,
  location = null,
  status = "present",
} = {}) {
  const { data } = await api.post("/attendance/check-in", {
    source,
    notes,
    location,
    status,
  });
  return data;
}

/** Attendance check-out for today */
export async function attendanceCheckOut({ notes = null } = {}) {
  const { data } = await api.post("/attendance/check-out", { notes });
  return data;
}

/** List attendance records */
export async function fetchAttendance({ page = 1, pageSize = 30 } = {}) {
  const { data } = await api.get("/attendance", {
    params: { page, page_size: pageSize },
  });
  return data;
}

/** Attendance summary for dashboard */
export async function fetchAttendanceSummary() {
  const { data } = await api.get("/attendance/summary");
  return data;
}

/** Speech-to-text via POST /voice/stt */
export async function speechToText(audioBlob, filename = "audio.webm") {
  const form = new FormData();
  form.append("file", audioBlob, filename);
  const { data } = await api.post("/voice/stt", form, { timeout: 120000 });
  return data;
}

/** Text-to-speech via POST /voice/tts — returns audio Blob */
export async function textToSpeech(text, { language = null, slow = null } = {}) {
  const payload = { text };
  if (language) payload.language = language;
  if (slow !== null) payload.slow = slow;
  const response = await api.post("/voice/tts", payload, {
    responseType: "blob",
    timeout: 60000,
  });
  return response.data;
}

/** Full voice chat: STT → LangGraph → TTS */
export async function voiceChat(
  audioBlob,
  { sessionId = null, speakReply = true, filename = "audio.webm" } = {}
) {
  const form = new FormData();
  form.append("file", audioBlob, filename);
  form.append("speak_reply", String(speakReply));
  if (sessionId) {
    form.append("session_id", sessionId);
  }
  const { data } = await api.post("/voice/chat", form, { timeout: 180000 });
  return data;
}

export default api;
