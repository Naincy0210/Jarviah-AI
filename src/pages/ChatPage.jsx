import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import { API_BASE_URL, fetchChatHistory, fetchHealth, sendChatMessage, textToSpeech } from "../services/api";
import { useAuth } from "../context/AuthContext";
import { useSettings } from "../context/SettingsContext";
import LoadingSpinner from "../components/common/LoadingSpinner";
import JarvisAvatar from "../components/jarvis/JarvisAvatar";
import ActivityPanel from "../components/jarvis/ActivityPanel";
import MarkdownRenderer from "../components/jarvis/MarkdownRenderer";
import MessageComposer from "../components/jarvis/MessageComposer";
import MessageActions from "../components/jarvis/MessageActions";

const SESSION_KEY = "jarvish-chat-session";
const QUICK_ACTIONS = ["What can you do?", "Tell me something interesting", "Write code for me", "Summarize a document"];

function getErr(e) {
  if (e?.response?.status === 401) return "Please sign in to use J.A.R.V.I.S.";
  if (!e?.response && e?.message?.includes("Network Error")) {
    const target = API_BASE_URL || "http://127.0.0.1:8000";
    return `Network Error: Unable to reach backend API at ${target}. Please verify your FastAPI backend is running and CORS is enabled.`;
  }
  const d = e?.response?.data?.detail;
  return typeof d === "string" ? d : e?.message || "Something went wrong. Please try again.";
}

function getGreeting(name) {
  const h = new Date().getHours();
  const n = name ? name.split(" ")[0] : null;
  const g = h < 5 ? "Good night" : h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : h < 21 ? "Good evening" : "Good night";
  return n ? `${g}, ${n}.` : `${g}.`;
}

export default function ChatPage() {
  const { isAuthenticated, user } = useAuth();
  const { settings } = useSettings();

  const [messages, setMessages] = useState([]);
  const [sessionId, setSessionId] = useState(() => sessionStorage.getItem(SESSION_KEY) || null);
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState(null);
  const [avatarState, setAvatarState] = useState("idle");
  const [activities, setActivities] = useState([]);
  const [activityActive, setActivityActive] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [systemStatus, setSystemStatus] = useState("checking");

  const audioRef = useRef(null);
  const bottomRef = useRef(null);

  const scrollToBottom = useCallback(() => bottomRef.current?.scrollIntoView({ behavior: "smooth" }), []);
  useEffect(() => { scrollToBottom(); }, [messages, sending, scrollToBottom]);

  // Periodic real health check
  useEffect(() => {
    let active = true;
    async function checkHealthStatus() {
      try {
        const res = await fetchHealth();
        if (active) {
          setSystemStatus(res?.status === "healthy" || res?.status === "online" ? "online" : "online");
        }
      } catch {
        if (active) {
          setSystemStatus("offline");
        }
      }
    }
    checkHealthStatus();
    const interval = setInterval(checkHealthStatus, 15000);
    return () => { active = false; clearInterval(interval); };
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function loadHistory() {
      if (!isAuthenticated) { setLoadingHistory(false); setMessages([]); return; }
      setLoadingHistory(true); setError(null);
      try {
        const stored = sessionStorage.getItem(SESSION_KEY);
        const data = await fetchChatHistory({ page: 1, pageSize: 100, sessionId: stored || null });
        if (cancelled) return;
        const items = [...(data.items || [])].reverse();
        setMessages(items.map((i) => ({ id: i.id, role: i.role, content: i.message, createdAt: i.created_at, session_id: i.session_id })));
        if (stored) setSessionId(stored);
        else if (items.length > 0) { const sid = items[items.length - 1].session_id; setSessionId(sid); sessionStorage.setItem(SESSION_KEY, sid); }
      } catch (err) {
        if (cancelled) return;
        const m = getErr(err); setError(m);
        if (err?.response?.status !== 401) toast.error(m);
      } finally { if (!cancelled) setLoadingHistory(false); }
    }
    loadHistory();
    return () => { cancelled = true; };
  }, [isAuthenticated]);

  function stopSpeaking() {
    if (audioRef.current) { audioRef.current.pause(); audioRef.current.currentTime = 0; }
    setIsSpeaking(false);
    setAvatarState("idle");
  }

  function pushActivity(type, label) { setActivities((p) => [...p, { type, label }]); setActivityActive(true); }
  function clearActivities() { setActivityActive(false); setTimeout(() => setActivities([]), 1500); }

  async function speakResponse(text) {
    if (!settings.voiceResponses || !text) return;
    try {
      const blob = await textToSpeech(text);
      const url = URL.createObjectURL(blob);
      const audio = new Audio(url);
      audioRef.current = audio;
      audio.onplay = () => { setIsSpeaking(true); setAvatarState("speaking"); };
      audio.onended = () => { setIsSpeaking(false); setAvatarState("idle"); URL.revokeObjectURL(url); };
      audio.onerror = () => { setIsSpeaking(false); setAvatarState("idle"); };
      await audio.play();
    } catch { setAvatarState("idle"); }
  }

  async function handleSend(text, _attachments = []) {
    if (!isAuthenticated) { setError("Please sign in to use J.A.R.V.I.S."); toast.error("Please sign in to use J.A.R.V.I.S."); return; }
    if (settings.voiceInterrupt) stopSpeaking();
    setSending(true); setError(null); setAvatarState("thinking"); setActivities([]);
    pushActivity("thinking", "Processing request");
    const t1 = setTimeout(() => pushActivity("searching", "Searching knowledge base"), 600);
    const t2 = setTimeout(() => pushActivity("retrieving", "Retrieving information"), 1200);
    const t3 = setTimeout(() => pushActivity("generating", "Generating response"), 1800);

    const tempId = `temp-${Date.now()}`;
    setMessages((p) => [...p, { id: tempId, role: "user", content: text, pending: true }]);

    try {
      const data = await sendChatMessage(text, sessionId);
      const sid = data.session_id;
      setSessionId(sid); sessionStorage.setItem(SESSION_KEY, sid);
      clearTimeout(t1); clearTimeout(t2); clearTimeout(t3);
      pushActivity("done", "Complete");
      setMessages((p) => {
        const clean = p.filter((m) => m.id !== tempId);
        return [...clean, { id: data.user_message_id, role: "user", content: text },
          { id: data.assistant_message_id, role: "assistant", content: data.reply, contextSources: data.context_sources }];
      });
      setAvatarState("idle");
      if (settings.voiceResponses && data.reply) setTimeout(() => speakResponse(data.reply), 300);
      clearActivities();
    } catch (err) {
      clearTimeout(t1); clearTimeout(t2); clearTimeout(t3);
      setMessages((p) => p.filter((m) => m.id !== tempId));
      const m = getErr(err); setError(m); toast.error(m);
      setAvatarState("concerned"); clearActivities();
    } finally { setSending(false); }
  }

  function handleQuickAction(a) { handleSend(a); }

  function handleRegenerate(messageId) {
    const idx = messages.findIndex((m) => m.id === messageId);
    const userMsg = messages.slice(0, idx).reverse().find((m) => m.role === "user");
    if (!userMsg) return;
    setMessages((p) => p.filter((m) => m.id !== messageId));
    handleSend(userMsg.content);
  }

  function handleStop() { setSending(false); setAvatarState("idle"); clearActivities(); }

  useEffect(() => {
    if (sending) setAvatarState("thinking");
    else if (isSpeaking) setAvatarState("speaking");
    else if (avatarState === "thinking" || avatarState === "speaking") setAvatarState("idle");
  }, [sending, isSpeaking]);

  const hasMessages = messages.length > 0;
  const greeting = getGreeting(user?.full_name);

  return (
    <div className="flex h-full flex-col">
      <header className="flex shrink-0 items-center justify-between border-b border-jarvis-border bg-jarvis-surface/60 px-4 py-3 backdrop-blur-md md:px-6">
        <div className="flex items-center gap-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-jarvis-cyan/10 text-jarvis-cyan">
            <svg width="16" height="16" viewBox="0 0 20 20" fill="none">
              <polygon points="10,2 17,6 17,14 10,18 3,14 3,6" stroke="currentColor" strokeWidth="1" fill="none" />
            </svg>
          </div>
          <div>
            <p className="font-display text-sm font-bold tracking-tight text-white">J.A.R.V.I.S</p>
            <p className="hud-text">Just A Rather Very Intelligent System</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span
            className={`h-2 w-2 rounded-full ${
              systemStatus === "online"
                ? "bg-jarvis-green shadow-glow-green animate-pulse"
                : systemStatus === "checking"
                ? "bg-jarvis-amber animate-ping"
                : "bg-jarvis-red shadow-glow-red"
            }`}
          />
          <span
            className={`hud-text font-mono text-xs uppercase ${
              systemStatus === "online"
                ? "text-jarvis-green/90"
                : systemStatus === "checking"
                ? "text-jarvis-amber/90"
                : "text-jarvis-red/90"
            }`}
            title={
              systemStatus === "offline"
                ? `Backend unreachable at ${API_BASE_URL || "current origin"}`
                : "J.A.R.V.I.S operational"
            }
          >
            {systemStatus}
          </span>
        </div>
      </header>

      {systemStatus === "offline" && (
        <div className="border-b border-jarvis-red/30 bg-jarvis-red/10 px-4 py-2 text-center text-xs text-jarvis-red">
          <strong>System Status: OFFLINE</strong> — Cannot connect to backend at{" "}
          <code className="rounded bg-black/40 px-1 py-0.5 text-white">{API_BASE_URL || "relative path"}</code>.
          If using a local FastAPI server (127.0.0.1:8000), set <code className="rounded bg-black/40 px-1 py-0.5 text-white">VITE_API_BASE_URL</code> or check network/CORS settings.
        </div>
      )}

      {!isAuthenticated ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-4">
          <JarvisAvatar state="idle" size={100} />
          <p className="text-sm text-jarvis-text-dim">Please sign in to activate J.A.R.V.I.S</p>
          <Link to="/login" className="btn-primary !py-2 text-xs">Sign in</Link>
        </div>
      ) : loadingHistory ? (
        <div className="flex flex-1 items-center justify-center"><LoadingSpinner label="Initializing J.A.R.V.I.S…" /></div>
      ) : (
        <div className="flex min-h-0 flex-1 flex-col">
          <div className="flex-1 overflow-y-auto">
            {!hasMessages ? (
              <div className="flex min-h-full flex-col items-center justify-center px-4 py-8">
                <JarvisAvatar state={avatarState} size={140} />
                <h1 className="mt-8 font-display text-2xl font-bold text-white md:text-3xl">{greeting}</h1>
                <p className="mt-2 text-sm text-jarvis-text-dim md:text-base">How may I assist you today?</p>
                {settings.showQuickActions && (
                  <div className="mt-8 flex max-w-2xl flex-wrap items-center justify-center gap-2">
                    {QUICK_ACTIONS.map((a) => <button key={a} type="button" onClick={() => handleQuickAction(a)} className="chip">{a}</button>)}
                  </div>
                )}
                {settings.activityPanel && activityActive && (
                  <div className="mt-6 w-full max-w-sm"><ActivityPanel activities={activities} active={activityActive} /></div>
                )}
              </div>
            ) : (
              <div className="mx-auto max-w-3xl space-y-4 px-4 py-6 md:px-6">
                {messages.map((msg) => (
                  <div key={msg.id} className={`flex animate-fade-in ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
                    {msg.role === "assistant" && <div className="mr-3 mt-1 shrink-0"><JarvisAvatar state="idle" size={32} /></div>}
                    <div className={`group max-w-[80%] rounded-2xl px-4 py-3 ${
                      msg.role === "user"
                        ? "border border-jarvis-cyan/20 bg-jarvis-cyan/5 text-jarvis-text"
                        : "border border-jarvis-border bg-jarvis-panel/40 text-jarvis-text"} ${msg.pending ? "opacity-60" : ""}`}>
                      {msg.role === "assistant"
                        ? <div id={`msg-content-${msg.id}`}><MarkdownRenderer content={msg.content} /></div>
                        : <p className="whitespace-pre-wrap break-words text-sm leading-relaxed">{msg.content}</p>}
                      {msg.role === "assistant" && !msg.pending && (
                        <MessageActions messageId={msg.id} onRegenerate={() => handleRegenerate(msg.id)} canRegenerate={!sending} />
                      )}
                    </div>
                  </div>
                ))}
                {sending && (
                  <div className="flex animate-fade-in justify-start">
                    <div className="mr-3 mt-1 shrink-0"><JarvisAvatar state="thinking" size={32} /></div>
                    <div className="flex items-center gap-2 rounded-2xl border border-jarvis-border bg-jarvis-panel/40 px-4 py-3">
                      <div className="flex gap-1">
                        {[0,1,2].map((i) => <span key={i} className="h-1.5 w-1.5 rounded-full bg-jarvis-cyan animate-pulse" style={{ animationDelay: `${i*0.2}s` }} />)}
                      </div>
                      <span className="text-xs text-jarvis-text-dim">J.A.R.V.I.S is thinking…</span>
                    </div>
                  </div>
                )}
                <div ref={bottomRef} />
              </div>
            )}
          </div>

          {settings.activityPanel && activityActive && hasMessages && (
            <div className="mx-auto w-full max-w-3xl px-4 md:px-6"><ActivityPanel activities={activities} active={activityActive} /></div>
          )}
          {error && (
            <div className="mx-auto w-full max-w-3xl px-4 md:px-6">
              <p className="rounded-lg border border-jarvis-red/30 bg-jarvis-red/5 px-3 py-2 text-xs text-jarvis-red" role="alert">{error}</p>
            </div>
          )}
          {isSpeaking && (
            <div className="mx-auto w-full max-w-3xl px-4 md:px-6">
              <div className="flex items-center justify-between rounded-lg border border-jarvis-blue/30 bg-jarvis-blue/5 px-3 py-2">
                <div className="flex items-center gap-2">
                  <div className="flex items-center gap-0.5">
                    {[0,1,2,3,4].map((i) => <span key={i} className="w-0.5 rounded-full bg-jarvis-blue"
                      style={{ height: `${4 + Math.abs(Math.sin(Date.now()/200 + i*0.6)) * 8}px`, animation: "wave 0.5s ease-in-out infinite", animationDelay: `${i*0.08}s` }} />)}
                  </div>
                  <span className="hud-cyan text-jarvis-blue/80">Speaking…</span>
                </div>
                <button type="button" onClick={stopSpeaking} className="text-xs text-jarvis-muted hover:text-jarvis-red">Stop</button>
              </div>
            </div>
          )}

          <div className="mx-auto w-full max-w-3xl shrink-0 p-4 md:p-6">
            <MessageComposer onSend={handleSend} disabled={sending}
              onVoiceStart={() => setAvatarState("listening")}
              onVoiceEnd={() => setAvatarState("idle")}
              onActivity={(a) => pushActivity(a.type, a.label)} />
            <p className="mt-2 text-center hud-text">J.A.R.V.I.S may produce inaccurate information · Jarvish AI</p>
          </div>
        </div>
      )}
    </div>
  );
}
