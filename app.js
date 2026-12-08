const API_URL = "https://fadfada-ai.tyqaltyby4.workers.dev";

const home = document.getElementById("home");
const chat = document.getElementById("chat");
const messagesEl = document.getElementById("messages");
const input = document.getElementById("messageInput");
const form = document.getElementById("composer");
const sendBtn = document.getElementById("sendBtn");
const typing = document.getElementById("typing");

let currentPersona = "majed";
let historyByPersona = { majed: [], ateeq: [] };
let busy = false;

const personas = {
  majed: { name: "ماجد الحربي", initial: "م", avatar: "majed" },
  ateeq: { name: "عتيق العتيبي", initial: "ع", avatar: "ateeq" }
};

function showHome() {
  chat.classList.add("hidden");
  home.classList.remove("hidden");
}
function showChat(persona) {
  currentPersona = persona;
  const p = personas[persona];
  document.getElementById("chatName").textContent = p.name;
  const avatar = document.getElementById("chatAvatar");
  avatar.textContent = p.initial;
  avatar.className = `avatar small ${p.avatar}`;
  home.classList.add("hidden");
  chat.classList.remove("hidden");
  renderMessages();
  input.focus();
}
function addBubble(role, text) {
  const row = document.createElement("div");
  row.className = `bubble-row ${role}`;
  const bubble = document.createElement("div");
  bubble.className = "bubble";
  bubble.textContent = text;
  const time = document.createElement("span");
  time.className = "time";
  time.textContent = new Date().toLocaleTimeString("ar-SA", {hour:"2-digit", minute:"2-digit"});
  bubble.appendChild(time);
  row.appendChild(bubble);
  messagesEl.appendChild(row);
}
function renderMessages() {
  messagesEl.innerHTML = '<div class="day-label">بداية فضفضتك</div>';
  const history = historyByPersona[currentPersona];
  if (!history.length) {
    addBubble("bot", "يا هلا فيك، خذ راحتك.. وش بخاطرك اليوم؟");
  } else {
    history.forEach(item => addBubble(item.role === "user" ? "user" : "bot", item.content));
  }
  messagesEl.scrollTop = messagesEl.scrollHeight;
}
function setBusy(value) {
  busy = value;
  sendBtn.disabled = value;
  typing.classList.toggle("hidden", !value);
}
form.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (busy) return;
  const message = input.value.trim();
  if (!message) return;

  const history = historyByPersona[currentPersona];
  history.push({ role: "user", content: message });
  input.value = "";
  input.style.height = "auto";
  renderMessages();
  setBusy(true);

  try {
    const response = await fetch(API_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        persona: currentPersona,
        message,
        history: history.slice(0, -1).slice(-10)
      })
    });
    const data = await response.json();
    if (!response.ok || !data.reply) {
      throw new Error(data.error || "ما قدرنا نوصل للرد، حاول مرة ثانية.");
    }
    history.push({ role: "assistant", content: data.reply });
    renderMessages();
  } catch (error) {
    history.pop();
    renderMessages();
    addBubble("bot", `عذرًا، صار خلل بالاتصال: ${error.message}`);
  } finally {
    setBusy(false);
    input.focus();
  }
});
document.querySelectorAll("[data-persona]").forEach(button => {
  button.addEventListener("click", () => showChat(button.dataset.persona));
});
document.getElementById("back").addEventListener("click", showHome);
document.getElementById("clearChat").addEventListener("click", () => {
  if (confirm("تمسح المحادثة مع هذا الشخص؟")) {
    historyByPersona[currentPersona] = [];
    renderMessages();
  }
});
input.addEventListener("input", () => {
  input.style.height = "auto";
  input.style.height = Math.min(input.scrollHeight, 120) + "px";
});
