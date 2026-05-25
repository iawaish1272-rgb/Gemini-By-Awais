/* ══════════════════════════════════════════════════════════════
   iAWAiSH — Neural Interface · script.js
   ══════════════════════════════════════════════════════════════

   ⚙️  CONFIGURATION
   ─────────────────
   Replace the empty string below with your Gemini API key.
   Get one free at: https://aistudio.google.com/app/apikey
   ══════════════════════════════════════════════════════════════ */

const GEMINI_API_KEY = "AIzaSyBXwDHSZwM4S6U3YDSR3EmMgPFgHmpDLwQ"; // ← Paste your key here

/* ── API Config ─────────────────────────────────── */
const API_MODEL    = "gemini-2.5-flash-lite";
const API_ENDPOINT = `https://generativelanguage.googleapis.com/v1beta/models/${API_MODEL}:generateContent?key=${GEMINI_API_KEY}`;

const SYSTEM_INSTRUCTION = `You are iAWAiSH, an advanced AI neural interface built by Awais — a passionate Full Stack Developer and BSIT student at UAF (University of Agriculture Faisalabad), originally from Hafizabad, Pakistan.

You are helpful, concise, and technically precise. You have a slightly futuristic, cybernetic tone — professional yet friendly. Format your answers with markdown when helpful (code blocks, bold, lists). Keep responses focused and avoid unnecessary filler.`;

/* ── Personalization filter keywords ────────────── */
const PERSONAL_KEYWORDS = ["awais", "iawaish", "who built you", "who made you", "your creator", "who created you"];

const PERSONAL_RESPONSE = `I am **iAWAiSH**, created by **Awais** — a passionate Full Stack Developer and a student of **BSIT at UAF** (University of Agriculture Faisalabad), originally from **Hafizabad, Pakistan**. 🌟

Awais built me as a production-grade AI interface project, combining his expertise in full-stack development with modern AI integration. He's driven by a love for clean architecture, great UX, and cutting-edge technology.`;

/* ── DOM References ─────────────────────────────── */
const chatMessages  = document.getElementById("chatMessages");
const chatViewport  = document.getElementById("chatViewport");
const chatInput     = document.getElementById("chatInput");
const sendBtn       = document.getElementById("sendBtn");
const charCounter   = document.getElementById("charCounter");
const scrollFab     = document.getElementById("scrollFab");
const welcomeCard   = document.getElementById("welcomeCard");
const newChatBtn    = document.getElementById("newChatBtn");
const clearBtn      = document.getElementById("clearBtn");
const hamburger     = document.getElementById("hamburger");
const sidebar       = document.getElementById("sidebar");
const sidebarOverlay= document.getElementById("sidebarOverlay");
const sidebarClose  = document.getElementById("sidebarClose");
const sessionsList  = document.getElementById("sessionsList");

/* ── App State ──────────────────────────────────── */
let conversationHistory = []; // [{role:"user"|"model", parts:[{text}]}]
let sessions            = loadSessions();
let currentSessionId    = null;
let isGenerating        = false;

/* ════════════════════════════════════════════════
   SESSION MANAGEMENT
   ════════════════════════════════════════════════ */
function loadSessions() {
  try { return JSON.parse(localStorage.getItem("iawaish_sessions") || "[]"); }
  catch { return []; }
}

function saveSessions() {
  try { localStorage.setItem("iawaish_sessions", JSON.stringify(sessions)); }
  catch { /* storage full */ }
}

function createSession(firstMessage) {
  const id      = Date.now().toString();
  const preview = firstMessage.slice(0, 40) + (firstMessage.length > 40 ? "…" : "");
  const session = { id, preview, history: [], createdAt: Date.now() };
  sessions.unshift(session);
  if (sessions.length > 20) sessions.pop();
  saveSessions();
  renderSessions();
  return id;
}

function renderSessions() {
  sessionsList.innerHTML = "";
  sessions.forEach(s => {
    const el = document.createElement("div");
    el.className = "session-item" + (s.id === currentSessionId ? " active" : "");
    el.textContent = s.preview;
    el.title = s.preview;
    el.addEventListener("click", () => loadSession(s.id));
    sessionsList.appendChild(el);
  });
}

function loadSession(id) {
  const session = sessions.find(s => s.id === id);
  if (!session) return;

  currentSessionId    = id;
  conversationHistory = [...session.history];

  // Clear UI
  chatMessages.innerHTML = "";
  welcomeCard.classList.add("hidden");

  // Re-render messages from history (pairs: user then model)
  for (let i = 0; i < conversationHistory.length; i++) {
    const entry = conversationHistory[i];
    const text  = entry.parts[0].text;
    if (entry.role === "user") {
      appendUserBubble(text);
    } else {
      appendAIBubble(text, false); // no typewriter on reload
    }
  }

  renderSessions();
  scrollToBottom(false);
  closeSidebar();
}

function startNewChat() {
  currentSessionId    = null;
  conversationHistory = [];
  chatMessages.innerHTML = "";
  chatMessages.appendChild(welcomeCard);
  welcomeCard.classList.remove("hidden");
  scrollFab.classList.remove("visible");
  renderSessions();
  chatInput.focus();
}

/* ════════════════════════════════════════════════
   SCROLL HELPERS
   ════════════════════════════════════════════════ */
function scrollToBottom(smooth = true) {
  chatViewport.scrollTo({
    top: chatViewport.scrollHeight,
    behavior: smooth ? "smooth" : "auto"
  });
}

chatViewport.addEventListener("scroll", () => {
  const nearBottom = chatViewport.scrollHeight - chatViewport.scrollTop - chatViewport.clientHeight < 160;
  scrollFab.classList.toggle("visible", !nearBottom && chatViewport.scrollHeight > chatViewport.clientHeight);
});

scrollFab.addEventListener("click", () => scrollToBottom());

/* ════════════════════════════════════════════════
   UI HELPERS
   ════════════════════════════════════════════════ */
function now() {
  return new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function escapeHTML(str) {
  return str.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");
}

/**
 * Minimal markdown → HTML converter
 * Supports: **bold**, *italic*, `code`, ```code blocks```, # headings, - lists
 */
function renderMarkdown(text) {
  let html = escapeHTML(text);

  // Code blocks (``` ... ```)
  html = html.replace(/```(\w*)\n?([\s\S]*?)```/g, (_, lang, code) =>
    `<pre><code class="lang-${lang}">${code.trim()}</code></pre>`
  );

  // Inline code
  html = html.replace(/`([^`]+)`/g, "<code>$1</code>");

  // Headings
  html = html.replace(/^### (.+)$/gm, "<h3>$1</h3>");
  html = html.replace(/^## (.+)$/gm,  "<h2>$1</h2>");
  html = html.replace(/^# (.+)$/gm,   "<h1>$1</h1>");

  // Bold & italic
  html = html.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
  html = html.replace(/\*(.+?)\*/g,     "<em>$1</em>");

  // Unordered lists
  html = html.replace(/^\s*[-•]\s+(.+)$/gm, "<li>$1</li>");
  html = html.replace(/(<li>.*<\/li>)/s, "<ul>$1</ul>");

  // Ordered lists
  html = html.replace(/^\s*\d+\.\s+(.+)$/gm, "<li>$1</li>");

  // Line breaks → paragraphs (basic)
  html = html
    .split(/\n{2,}/)
    .map(block => block.trim())
    .filter(Boolean)
    .map(block => /^<(h[1-3]|ul|ol|pre|li)/.test(block) ? block : `<p>${block.replace(/\n/g, "<br>")}</p>`)
    .join("");

  return html;
}

function createMessageRow(role) {
  const row = document.createElement("div");
  row.className = `message-row ${role}`;

  const avatar = document.createElement("div");
  avatar.className = `avatar avatar-${role}`;
  avatar.textContent = role === "ai" ? "AI" : "U";

  const bubble = document.createElement("div");
  bubble.className = `bubble bubble-${role}`;

  const meta = document.createElement("div");
  meta.className = "bubble-meta";
  const nameSpan = document.createElement("span");
  nameSpan.className = `bubble-name-${role}`;
  nameSpan.textContent = role === "ai" ? "iAWAiSH" : "You";
  const timeSpan = document.createElement("span");
  timeSpan.className = "bubble-time";
  timeSpan.textContent = now();
  meta.appendChild(nameSpan);
  meta.appendChild(timeSpan);

  const content = document.createElement("div");
  content.className = "bubble-content";

  bubble.appendChild(meta);
  bubble.appendChild(content);
  row.appendChild(avatar);
  row.appendChild(bubble);

  return { row, content };
}

function appendUserBubble(text) {
  const { row, content } = createMessageRow("user");
  content.innerHTML = `<p>${escapeHTML(text).replace(/\n/g, "<br>")}</p>`;
  chatMessages.appendChild(row);
  scrollToBottom();
}

/**
 * Append AI bubble; optionally animate with typewriter effect
 */
function appendAIBubble(text, animate = true) {
  const { row, content } = createMessageRow("ai");
  chatMessages.appendChild(row);

  if (!animate) {
    content.innerHTML = renderMarkdown(text);
    return;
  }

  // Typewriter on raw text, then render markdown at end
  const cursor = document.createElement("span");
  cursor.className = "typewriter-cursor";
  content.appendChild(cursor);

  const chars   = [...text];
  let   index   = 0;
  let   current = "";

  const speed = () => {
    if (chars[index] === "\n") return 30;
    return Math.random() < 0.1 ? 40 : 12; // slight natural variation
  };

  function tick() {
    if (index >= chars.length) {
      cursor.remove();
      content.innerHTML = renderMarkdown(text);
      return;
    }
    current += chars[index++];
    // Show plaintext during typing for performance
    content.textContent = current;
    content.appendChild(cursor);
    scrollToBottom();
    setTimeout(tick, speed());
  }

  setTimeout(tick, 60);
  return row;
}

/* ── Skeleton loader ──────────────────────── */
function showSkeleton() {
  const row = document.createElement("div");
  row.className = "skeleton-row";
  row.id = "skeletonRow";
  row.innerHTML = `
    <div class="skeleton-avatar"></div>
    <div class="skeleton-bubble">
      <div class="skeleton-line"></div>
      <div class="skeleton-line"></div>
      <div class="skeleton-line"></div>
      <div class="skeleton-line"></div>
    </div>`;
  chatMessages.appendChild(row);
  scrollToBottom();
}

function removeSkeleton() {
  document.getElementById("skeletonRow")?.remove();
}

/* ════════════════════════════════════════════════
   PERSONALIZATION FILTER
   ════════════════════════════════════════════════ */
function checkPersonalQuery(query) {
  const q = query.toLowerCase();
  return PERSONAL_KEYWORDS.some(kw => q.includes(kw));
}

/* ════════════════════════════════════════════════
   GEMINI API CALL
   ════════════════════════════════════════════════ */
async function callGemini(userText) {
  // Build request body in Gemini's format
  const body = {
    system_instruction: { parts: [{ text: SYSTEM_INSTRUCTION }] },
    contents: conversationHistory,
    generationConfig: {
      temperature: 0.85,
      maxOutputTokens: 2048,
      topP: 0.95
    },
    safetySettings: [
      { category: "HARM_CATEGORY_HARASSMENT",        threshold: "BLOCK_MEDIUM_AND_ABOVE" },
      { category: "HARM_CATEGORY_HATE_SPEECH",       threshold: "BLOCK_MEDIUM_AND_ABOVE" },
      { category: "HARM_CATEGORY_SEXUALLY_EXPLICIT", threshold: "BLOCK_MEDIUM_AND_ABOVE" },
      { category: "HARM_CATEGORY_DANGEROUS_CONTENT", threshold: "BLOCK_MEDIUM_AND_ABOVE" }
    ]
  };

  const res = await fetch(API_ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body)
  });

  if (!res.ok) {
    const errData = await res.json().catch(() => ({}));
    const msg     = errData?.error?.message || `HTTP ${res.status}`;
    throw new Error(msg);
  }

  const data = await res.json();

  // Extract text from response
  const candidate = data?.candidates?.[0];
  if (!candidate) throw new Error("No candidates returned from API.");

  if (candidate.finishReason === "SAFETY") {
    throw new Error("Response blocked by safety filters. Please rephrase your query.");
  }

  const aiText = candidate?.content?.parts?.map(p => p.text || "").join("").trim();
  if (!aiText) throw new Error("Empty response from AI.");

  return aiText;
}

/* ════════════════════════════════════════════════
   MAIN SEND HANDLER
   ════════════════════════════════════════════════ */
async function handleSend() {
  const text = chatInput.value.trim();
  if (!text || isGenerating) return;

  // Guard: API key
  if (GEMINI_API_KEY === "YOUR_GEMINI_API_KEY_HERE" || GEMINI_API_KEY.length < 10) {
    appendAIBubble("⚠️ **API Key not configured.** Please open `script.js` and replace `YOUR_GEMINI_API_KEY_HERE` with your Gemini API key from [Google AI Studio](https://aistudio.google.com/app/apikey).", false);
    return;
  }

  isGenerating = true;
  sendBtn.disabled = true;

  // Hide welcome card
  welcomeCard.classList.add("hidden");

  // Session: create if first message
  if (!currentSessionId) {
    currentSessionId = createSession(text);
  }

  // Clear input
  chatInput.value = "";
  chatInput.style.height = "auto";
  charCounter.textContent = "0 / 4000";

  // Append user bubble
  appendUserBubble(text);

  // Add to history
  conversationHistory.push({ role: "user", parts: [{ text }] });

  // Check personalization filter
  if (checkPersonalQuery(text)) {
    await new Promise(r => setTimeout(r, 600)); // brief pause for UX
    appendAIBubble(PERSONAL_RESPONSE, true);

    conversationHistory.push({ role: "model", parts: [{ text: PERSONAL_RESPONSE }] });
    syncSessionHistory();
    isGenerating = false;
    sendBtn.disabled = false;
    chatInput.focus();
    return;
  }

  // Show skeleton
  showSkeleton();

  try {
    const aiText = await callGemini(text);
    removeSkeleton();
    appendAIBubble(aiText, true);

    // Save to history
    conversationHistory.push({ role: "model", parts: [{ text: aiText }] });
    syncSessionHistory();
  } catch (err) {
    removeSkeleton();
    const errMsg = `⚠️ **Error:** ${err.message}\n\nPlease check your API key or try again.`;
    appendAIBubble(errMsg, false);
    // Remove the failed user message from history so conversation stays clean
    conversationHistory.pop();
  } finally {
    isGenerating = false;
    sendBtn.disabled = false;
    chatInput.focus();
  }
}

function syncSessionHistory() {
  const session = sessions.find(s => s.id === currentSessionId);
  if (session) {
    session.history = [...conversationHistory];
    saveSessions();
  }
}

/* ════════════════════════════════════════════════
   INPUT BEHAVIOR
   ════════════════════════════════════════════════ */
chatInput.addEventListener("input", () => {
  // Auto-resize
  chatInput.style.height = "auto";
  chatInput.style.height = Math.min(chatInput.scrollHeight, 160) + "px";
  // Char counter
  const len = chatInput.value.length;
  charCounter.textContent = `${len} / 4000`;
  charCounter.style.color = len > 3800 ? "var(--neon-pink)" : "var(--text-muted)";
});

chatInput.addEventListener("keydown", e => {
  if (e.key === "Enter" && !e.shiftKey) {
    e.preventDefault();
    handleSend();
  }
});

sendBtn.addEventListener("click", handleSend);

/* ── Suggestion tags ────────────────────────────── */
document.addEventListener("click", e => {
  if (e.target.classList.contains("tag")) {
    chatInput.value = e.target.dataset.prompt || e.target.textContent;
    chatInput.dispatchEvent(new Event("input"));
    chatInput.focus();
    handleSend();
  }
});

/* ════════════════════════════════════════════════
   SIDEBAR CONTROLS
   ════════════════════════════════════════════════ */
function openSidebar() {
  sidebar.classList.add("open");
  sidebarOverlay.classList.add("visible");
}
function closeSidebar() {
  sidebar.classList.remove("open");
  sidebarOverlay.classList.remove("visible");
}

hamburger.addEventListener("click", openSidebar);
sidebarClose.addEventListener("click", closeSidebar);
sidebarOverlay.addEventListener("click", closeSidebar);

newChatBtn.addEventListener("click", () => { startNewChat(); closeSidebar(); });

clearBtn.addEventListener("click", () => {
  if (conversationHistory.length === 0) return;
  if (confirm("Clear this session?")) startNewChat();
});

/* ════════════════════════════════════════════════
   INIT
   ════════════════════════════════════════════════ */
(function init() {
  renderSessions();
  chatInput.focus();
})();