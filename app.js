
const API_URL = "https://fadfada-ai.tyqaltyby4.workers.dev";

const home = document.getElementById("home");
const chat = document.getElementById("chat");
const messagesEl = document.getElementById("messages");
const input = document.getElementById("messageInput");
const form = document.getElementById("composer");
const sendBtn = document.getElementById("sendBtn");
const typing = document.getElementById("typing");

let currentPersona = "social";
let busy = false;

const personas = {
  social: {
    name: "الرجل الاجتماعي",
    avatar: "😎",
    greeting: "هلا والله! وش علومك؟ عطني آخر الأخبار خلنا نسولف 😂"
  },

  female: {
    name: "الأنثى الاجتماعية",
    avatar: "🌸",
    greeting: "هلا فيك! وش أخبارك اليوم؟ ودي نسولف ونعرف وش عندك"
  },

  angry: {
    name: "الرجل العصبي",
    avatar: "😠",
    greeting: "هاه وش عندك؟ لا تلف وتدور قل اللي عندك"
  },

  cold: {
    name: "الرجل البارد",
    avatar: "🧊",
    greeting: "خير؟ وش عندك هالمرة؟ خلنا نشوف"
  }
};

function loadHistory(persona) {
  try {
    return JSON.parse(
      localStorage.getItem("fadfada_history_" + persona) || "[]"
    );
  } catch {
    return [];
  }
}

let historyByPersona = {
  social: loadHistory("social"),
  female: loadHistory("female"),
  angry: loadHistory("angry"),
  cold: loadHistory("cold")
};

function saveHistory(persona) {
  try {
    localStorage.setItem(
      "fadfada_history_" + persona,
      JSON.stringify(historyByPersona[persona])
    );
  } catch (error) {
    console.error("تعذر حفظ المحادثة", error);
  }
}

function showHome() {
  chat.classList.add("hidden");
  home.classList.remove("hidden");
}

function showChat(persona) {
  if (!personas[persona]) return;

  currentPersona = persona;
  const p = personas[persona];

  document.getElementById("chatName").textContent = p.name;

  const avatar = document.getElementById("chatAvatar");
  avatar.textContent = p.avatar;

  home.classList.add("hidden");
  chat.classList.remove("hidden");

  renderMessages();
  input.focus();
}

function addBubble(role, text, timestamp) {
  const row = document.createElement("div");
  row.className = `bubble-row ${role}`;

  const bubble = document.createElement("div");
  bubble.className = "bubble";

  const content = document.createElement("span");
  content.textContent = text;

  const time = document.createElement("span");
  time.className = "time";
  time.textContent = new Date(timestamp || Date.now())
    .toLocaleTimeString("ar-SA", {
      hour: "2-digit",
      minute: "2-digit"
    });

  bubble.append(content, time);
  row.appendChild(bubble);
  messagesEl.appendChild(row);
}

function renderMessages() {
  messagesEl.replaceChildren();

  const dayLabel = document.createElement("div");
  dayLabel.className = "day-label";
  dayLabel.textContent = "بداية السالفة";
  messagesEl.appendChild(dayLabel);

  const history = historyByPersona[currentPersona];

  if (!history.length) {
    addBubble("bot", personas[currentPersona].greeting);
  } else {
    history.forEach(item => {
      addBubble(
        item.role === "user" ? "user" : "bot",
        item.content,
        item.time
      );
    });
  }

  messagesEl.scrollTop = messagesEl.scrollHeight;
}

function setBusy(value) {
  busy = value;
  sendBtn.disabled = value;

  if (typing) {
    typing.classList.toggle("hidden", !value);
  }
}

form.addEventListener("submit", async event => {
  event.preventDefault();

  if (busy) return;

  const message = input.value.trim();
  if (!message) return;

  const persona = currentPersona;
  const history = historyByPersona[persona];

  const previousHistory = history.map(item => ({
    role: item.role,
    content: item.content
  }));

  history.push({
    role: "user",
    content: message,
    time: Date.now()
  });

  saveHistory(persona);

  input.value = "";
  input.style.height = "auto";

  renderMessages();
  setBusy(true);

  try {
    const response = await fetch(API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        persona,
        message,
        history: [
          ...previousHistory,
          { role: "user", content: message }
        ].slice(-12)
      })
    });

    const data = await response.json();

    if (!response.ok || !data.reply) {
      throw new Error(
        data.error || "ما قدرنا نوصل للرد، حاول مرة ثانية."
      );
    }

    history.push({
      role: "assistant",
      content: data.reply,
      time: Date.now()
    });

    saveHistory(persona);

    if (currentPersona === persona) {
      renderMessages();
    }

  } catch (error) {
    if (currentPersona === persona) {
      addBubble(
        "bot",
        `عذرًا، صار خلل بالاتصال: ${error.message}`
      );
    }

  } finally {
    setBusy(false);
    input.focus();
  }
});

document.querySelectorAll("[data-persona]").forEach(button => {
  button.addEventListener("click", () => {
    showChat(button.dataset.persona);
  });
});

document.getElementById("back").addEventListener("click", showHome);

document.getElementById("clearChat").addEventListener("click", () => {
  if (confirm("متأكد تبي تمسح المحادثة؟")) {
    historyByPersona[currentPersona] = [];
    saveHistory(currentPersona);
    renderMessages();
  }
});

input.addEventListener("input", () => {
  input.style.height = "auto";
  input.style.height =
    Math.min(input.scrollHeight, 120) + "px";
});

