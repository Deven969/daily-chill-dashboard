/**
 * Daily Chill Dashboard (Vanilla JS)
 * - Single-view navigation (Home -> App view -> Back)
 * - LocalStorage persistence for To-Do + Money Tracker
 * - Theme color picker drives CSS variables (premium gradient/glass look)
 */

// Util: format Rupiah sederhana
function formatRupiah(amount) {
  const n = Number(amount) || 0;
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
  }).format(n);
}

// Data state di memory
let todos = [];
let moneyRecords = [];
let habits = [];
let notes = [];
let moods = [];
let currentFilter = "all";
let currentView = "home";

// LocalStorage keys
const TODO_KEY = "daily-chill-todos";
const MONEY_KEY = "daily-chill-money";
const HABIT_KEY = "daily-chill-habits";
const NOTES_KEY = "daily-chill-notes";
const MOODS_KEY = "daily-chill-moods";
const THEME_KEY = "daily-chill-theme-color";

function saveState() {
  localStorage.setItem(TODO_KEY, JSON.stringify(todos));
  localStorage.setItem(MONEY_KEY, JSON.stringify(moneyRecords));
  localStorage.setItem(HABIT_KEY, JSON.stringify(habits));
  localStorage.setItem(NOTES_KEY, JSON.stringify(notes));
  localStorage.setItem(MOODS_KEY, JSON.stringify(moods));
}

function loadState() {
  try {
    const t = JSON.parse(localStorage.getItem(TODO_KEY) || "[]");
    const m = JSON.parse(localStorage.getItem(MONEY_KEY) || "[]");
    const h = JSON.parse(localStorage.getItem(HABIT_KEY) || "[]");
    const n = JSON.parse(localStorage.getItem(NOTES_KEY) || "[]");
    const md = JSON.parse(localStorage.getItem(MOODS_KEY) || "[]");
    if (Array.isArray(t)) todos = t;
    if (Array.isArray(m)) moneyRecords = m;
    if (Array.isArray(h)) habits = h;
    if (Array.isArray(n)) notes = n;
    if (Array.isArray(md)) moods = md;
  } catch {
    todos = [];
    moneyRecords = [];
    habits = [];
    notes = [];
    moods = [];
  }
}

// ---- Tema warna (background & aksen) ----

function hexToHsl(hex) {
  if (!hex) return null;
  let c = hex.replace("#", "");
  if (c.length === 3) {
    c = c
      .split("")
      .map((ch) => ch + ch)
      .join("");
  }
  if (c.length !== 6) return null;
  const r = parseInt(c.slice(0, 2), 16) / 255;
  const g = parseInt(c.slice(2, 4), 16) / 255;
  const b = parseInt(c.slice(4, 6), 16) / 255;

  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r:
        h = (g - b) / d + (g < b ? 6 : 1);
        break;
      case g:
        h = (b - r) / d + 2;
        break;
      case b:
        h = (r - g) / d + 4;
        break;
      default:
        break;
    }
    h *= 60;
  }
  return {
    h: Math.round(h),
    s: Math.round(s * 100),
    l: Math.round(l * 100),
  };
}

function applyThemeFromColor(hex) {
  const hsl = hexToHsl(hex);
  if (!hsl) return;
  const { h, s, l } = hsl;
  const root = document.documentElement.style;

  const clampL = (val) => Math.max(5, Math.min(98, val));

  root.setProperty("--bg-top", `hsl(${h}, ${s}%, ${clampL(l + 22)}%)`);
  root.setProperty("--bg-bottom", `hsl(${h}, ${s}%, ${clampL(l + 4)}%)`);
  root.setProperty("--accent", `hsl(${h}, ${s}%, ${clampL(l - 4)}%)`);
  root.setProperty("--accent-alt", `hsl(${h}, ${s}%, ${clampL(l + 8)}%)`);
  root.setProperty(
    "--accent-strong",
    `hsl(${h}, ${Math.min(100, s + 10)}%, ${clampL(l - 14)}%)`
  );
  root.setProperty("--text-main", `hsl(${h}, 30%, ${clampL(l - 30)}%)`);
  root.setProperty("--text-muted", `hsl(${h}, 20%, ${clampL(l - 6)}%)`);
}

function initThemePicker() {
  const picker = document.getElementById("themeColorPicker");
  if (!picker) return;
  const saved = localStorage.getItem(THEME_KEY);
  const defaultColor = "#1e88e5";
  const startColor = saved || defaultColor;
  picker.value = startColor;
  applyThemeFromColor(startColor);

  picker.addEventListener("input", () => {
    const color = picker.value;
    applyThemeFromColor(color);
    localStorage.setItem(THEME_KEY, color);
  });
}

function setTodayPill() {
  const el = document.getElementById("todayPill");
  if (!el) return;
  const now = new Date();
  const dayNames = [
    "Minggu",
    "Senin",
    "Selasa",
    "Rabu",
    "Kamis",
    "Jumat",
    "Sabtu",
  ];
  const day = dayNames[now.getDay()];
  const date = now.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  el.textContent = `${day}, ${date}`;
}

// ---- View switching (simple + scalable) ----
// Add new views: <section class="view" data-view="name">...</section>
// Add tiles: <button class="app-tile" data-target="name">...</button>

function showView(name) {
  const allViews = document.querySelectorAll(".view[data-view]");
  const target = document.querySelector(`.view[data-view="${name}"]`);
  if (!target) return;

  allViews.forEach((v) => v.classList.remove("is-active"));
  target.classList.add("is-active");
  currentView = name;
}

function setUpNavigation() {
  // Logo (kiri atas) => balik ke Home
  const homeButton = document.getElementById("homeButton");
  if (homeButton) {
    homeButton.addEventListener("click", () => showView("home"));
  }

  // Kartu di dashboard
  const tiles = document.querySelectorAll(".app-tile[data-target]");
  tiles.forEach((tile) => {
    tile.addEventListener("click", () => {
      const target = tile.dataset.target;
      if (!target) return;
      showView(target);
    });
  });

  // Tombol back di setiap view
  const backButtons = document.querySelectorAll('[data-action="back"]');
  backButtons.forEach((btn) => {
    btn.addEventListener("click", () => showView("home"));
  });
}

// ---- Render To‑Do ----
function renderTodos() {
  const list = document.getElementById("todoList");
  const stats = document.getElementById("todoStats");
  const template = document.getElementById("todoItemTemplate");
  if (!list || !template) return;

  list.innerHTML = "";

  const filtered = todos.filter((t) => {
    if (currentFilter === "active") return !t.done;
    if (currentFilter === "done") return t.done;
    return true;
  });

  filtered.forEach((todo) => {
    const clone = template.content.firstElementChild.cloneNode(true);
    const checkbox = clone.querySelector("input[type=checkbox]");
    const textSpan = clone.querySelector(".todo-text");
    const timeSpan = clone.querySelector(".todo-time");
    const deleteBtn = clone.querySelector(".delete-btn");

    if (todo.done) clone.classList.add("completed");

    textSpan.textContent = todo.text;
    timeSpan.textContent = new Date(todo.createdAt || todo.id).toLocaleTimeString("id-ID", {
      hour: "2-digit",
      minute: "2-digit",
    });
    checkbox.checked = todo.done;

    checkbox.addEventListener("change", () => {
      todo.done = checkbox.checked;
      saveState();
      renderTodos();
    });

    deleteBtn.addEventListener("click", () => {
      todos = todos.filter((t) => t.id !== todo.id);
      saveState();
      // animasi kecil sebelum re-render
      clone.style.opacity = "0";
      clone.style.transform = "translateY(-6px)";
      setTimeout(renderTodos, 150);
    });

    list.appendChild(clone);
  });

  const total = todos.length;
  const done = todos.filter((t) => t.done).length;
  const active = total - done;
  if (stats) {
    stats.textContent =
      total === 0
        ? "Belum ada tugas, mulai dengan satu langkah kecil ✨"
        : `${active} aktif • ${done} selesai • ${total} total`;
  }
}

// ---- Render Money ----
function renderMoney() {
  const list = document.getElementById("moneyList");
  const incomeTotalEl = document.getElementById("incomeTotal");
  const expenseTotalEl = document.getElementById("expenseTotal");
  const balanceTotalEl = document.getElementById("balanceTotal");
  const template = document.getElementById("moneyItemTemplate");
  if (!list || !template) return;

  list.innerHTML = "";

  let incomeTotal = 0;
  let expenseTotal = 0;

  moneyRecords.forEach((item) => {
    if (item.type === "income") incomeTotal += item.amount;
    else expenseTotal += item.amount;

    const clone = template.content.firstElementChild.cloneNode(true);
    clone.classList.add(item.type === "income" ? "income" : "expense");

    const descEl = clone.querySelector(".money-desc");
    const metaEl = clone.querySelector(".money-meta");
    const timeEl = clone.querySelector(".money-time");
    const amountEl = clone.querySelector(".money-amount");
    const deleteBtn = clone.querySelector(".delete-btn");

    descEl.textContent = item.desc;
    metaEl.textContent =
      item.type === "income" ? "Pemasukan" : "Pengeluaran harian";
    timeEl.textContent = new Date(item.createdAt || item.id).toLocaleTimeString("id-ID", {
      hour: "2-digit",
      minute: "2-digit",
    });
    amountEl.textContent =
      (item.type === "expense" ? "-" : "+") + formatRupiah(item.amount);

    deleteBtn.addEventListener("click", () => {
      moneyRecords = moneyRecords.filter((m) => m.id !== item.id);
      saveState();
      clone.style.opacity = "0";
      clone.style.transform = "translateY(6px)";
      setTimeout(renderMoney, 150);
    });

    list.appendChild(clone);
  });

  const balance = incomeTotal - expenseTotal;

  incomeTotalEl.textContent = formatRupiah(incomeTotal);
  expenseTotalEl.textContent = formatRupiah(expenseTotal);
  balanceTotalEl.textContent = formatRupiah(balance);
}

// ---- Render Habit ----
function renderHabits() {
  const list = document.getElementById("habitList");
  const stats = document.getElementById("habitStats");
  const template = document.getElementById("habitItemTemplate");
  if (!list || !template) return;

  list.innerHTML = "";

  habits.forEach((habit) => {
    const clone = template.content.firstElementChild.cloneNode(true);
    const textSpan = clone.querySelector(".habit-text");
    const timeSpan = clone.querySelector(".habit-time");
    const streakEl = clone.querySelector(".streak-count");
    const checkBtn = clone.querySelector(".habit-check-btn");
    const deleteBtn = clone.querySelector(".delete-btn");

    textSpan.textContent = habit.name;
    timeSpan.textContent = new Date(habit.createdAt || habit.id).toLocaleTimeString("id-ID", {
      hour: "2-digit",
      minute: "2-digit",
    });
    streakEl.textContent = habit.streak;

    // Cek apakah sudah completed hari ini
    const today = new Date().toDateString();
    if (habit.lastCompleted === today) {
      checkBtn.classList.add("completed");
    }

    checkBtn.addEventListener("click", () => {
      const todayStr = new Date().toDateString();
      if (habit.lastCompleted !== todayStr) {
        habit.streak += 1;
        habit.lastCompleted = todayStr;
        checkBtn.classList.add("completed");
      } else {
        // Reset streak jika uncheck (opsional)
        habit.streak = Math.max(0, habit.streak - 1);
        habit.lastCompleted = null;
        checkBtn.classList.remove("completed");
      }
      saveState();
      renderHabits();
    });

    deleteBtn.addEventListener("click", () => {
      habits = habits.filter((h) => h.id !== habit.id);
      saveState();
      clone.style.opacity = "0";
      clone.style.transform = "translateY(-6px)";
      setTimeout(renderHabits, 150);
    });

    list.appendChild(clone);
  });

  const total = habits.length;
  const completedToday = habits.filter((h) => h.lastCompleted === new Date().toDateString()).length;
  if (stats) {
    stats.textContent =
      total === 0
        ? "Belum ada habit, mulai dengan satu kebiasaan kecil 🌱"
        : `${completedToday}/${total} selesai hari ini`;
  }
}

// ---- Render Notes ----
function renderNotes(searchTerm = "") {
  const list = document.getElementById("notesList");
  const stats = document.getElementById("notesStats");
  const template = document.getElementById("notesItemTemplate");
  if (!list || !template) return;

  list.innerHTML = "";

  const filtered = notes.filter((note) => {
    const term = searchTerm.toLowerCase();
    return !term || note.title.toLowerCase().includes(term) || note.content.toLowerCase().includes(term);
  });

  filtered.forEach((note) => {
    const clone = template.content.firstElementChild.cloneNode(true);
    const titleEl = clone.querySelector(".notes-title");
    const dateEl = clone.querySelector(".notes-date");
    const contentEl = clone.querySelector(".notes-content");
    const deleteBtn = clone.querySelector(".delete-btn");

    titleEl.textContent = note.title || "Tanpa Judul";
    dateEl.textContent = new Date(note.createdAt || note.date).toLocaleString("id-ID", {
      day: "numeric",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    });
    contentEl.textContent = note.content;

    deleteBtn.addEventListener("click", () => {
      notes = notes.filter((n) => n.id !== note.id);
      saveState();
      clone.style.opacity = "0";
      clone.style.transform = "translateY(-6px)";
      setTimeout(() => renderNotes(searchTerm), 150);
    });

    list.appendChild(clone);
  });

  const total = notes.length;
  if (stats) {
    stats.textContent = total === 0 ? "Belum ada catatan 📝" : `${total} catatan`;
  }
}

// ---- Render Mood ----
function renderMoods() {
  const list = document.getElementById("moodList");
  const stats = document.getElementById("moodStats");
  const template = document.getElementById("moodItemTemplate");
  if (!list || !template) return;

  list.innerHTML = "";

  moods.forEach((mood) => {
    const clone = template.content.firstElementChild.cloneNode(true);
    const emojiEl = clone.querySelector(".mood-emoji");
    const dateEl = clone.querySelector(".mood-date");
    const journalEl = clone.querySelector(".mood-journal");
    const deleteBtn = clone.querySelector(".delete-btn");

    emojiEl.textContent = mood.emoji;
    dateEl.textContent = new Date(mood.createdAt || mood.date).toLocaleString("id-ID", {
      day: "numeric",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    });
    journalEl.textContent = mood.journal || "Tanpa jurnal";

    deleteBtn.addEventListener("click", () => {
      moods = moods.filter((m) => m.id !== mood.id);
      saveState();
      clone.style.opacity = "0";
      clone.style.transform = "translateY(-6px)";
      setTimeout(renderMoods, 150);
    });

    list.appendChild(clone);
  });

  const total = moods.length;
  if (stats) {
    stats.textContent = total === 0 ? "Belum ada entri mood 😊" : `${total} entri`;
  }
}

// ---- Form handlers ----
function setUpTodoForm() {
  const form = document.getElementById("todoForm");
  const input = document.getElementById("todoInput");
  const clearBtn = document.getElementById("clearDoneBtn");
  const filterButtons = document.querySelectorAll(".todo-filters .chip");

  if (!form || !input) return;

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const text = input.value.trim();
    if (!text) return;

    const newTodo = {
      id: Date.now().toString(),
      text,
      done: false,
      createdAt: new Date().toISOString(),
    };
    todos.unshift(newTodo);
    input.value = "";
    saveState();
    renderTodos();
  });

  clearBtn.addEventListener("click", () => {
    todos = todos.filter((t) => !t.done);
    saveState();
    renderTodos();
  });

  filterButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      filterButtons.forEach((b) => b.classList.remove("chip-active"));
      btn.classList.add("chip-active");
      currentFilter = btn.dataset.filter || "all";
      renderTodos();
    });
  });
}

function setUpMoneyForm() {
  const form = document.getElementById("moneyForm");
  const descInput = document.getElementById("moneyDesc");
  const amountInput = document.getElementById("moneyAmount");
  const typeSelect = document.getElementById("moneyType");
  const clearBtn = document.getElementById("clearMoneyBtn");

  if (!form || !descInput || !amountInput || !typeSelect) return;

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const desc = descInput.value.trim();
    const rawAmount = amountInput.value.trim();
    const type = typeSelect.value === "income" ? "income" : "expense";

    const amount = Number(rawAmount);
    if (!desc || !rawAmount || isNaN(amount) || amount <= 0) return;

    const record = {
      id: Date.now().toString(),
      desc,
      amount,
      type,
      createdAt: new Date().toISOString(),
    };

    moneyRecords.unshift(record);
    descInput.value = "";
    amountInput.value = "";
    saveState();
    renderMoney();
  });

  clearBtn.addEventListener("click", () => {
    const confirmClear = window.confirm(
      "Yakin ingin menghapus semua catatan uang hari ini?"
    );
    if (!confirmClear) return;
    moneyRecords = [];
    saveState();
    renderMoney();
  });
}

function setUpHabitForm() {
  const form = document.getElementById("habitForm");
  const input = document.getElementById("habitInput");
  const clearBtn = document.getElementById("clearHabitsBtn");

  if (!form || !input) return;

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const name = input.value.trim();
    if (!name) return;

    const newHabit = {
      id: Date.now().toString(),
      name,
      streak: 0,
      lastCompleted: null,
      createdAt: new Date().toISOString(),
    };
    habits.unshift(newHabit);
    input.value = "";
    saveState();
    renderHabits();
  });

  clearBtn.addEventListener("click", () => {
    const confirmClear = window.confirm(
      "Yakin ingin menghapus semua habit?"
    );
    if (!confirmClear) return;
    habits = [];
    saveState();
    renderHabits();
  });
}

function setUpNotesForm() {
  const form = document.getElementById("notesForm");
  const titleInput = document.getElementById("notesTitle");
  const contentInput = document.getElementById("notesContent");
  const searchInput = document.getElementById("notesSearch");
  const clearBtn = document.getElementById("clearNotesBtn");

  if (!form || !titleInput || !contentInput) return;

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const title = titleInput.value.trim();
    const content = contentInput.value.trim();
    if (!content) return;

    const newNote = {
      id: Date.now().toString(),
      title,
      content,
      createdAt: new Date().toISOString(),
    };
    notes.unshift(newNote);
    titleInput.value = "";
    contentInput.value = "";
    saveState();
    renderNotes(searchInput.value);
  });

  searchInput.addEventListener("input", () => {
    renderNotes(searchInput.value);
  });

  clearBtn.addEventListener("click", () => {
    const confirmClear = window.confirm(
      "Yakin ingin menghapus semua catatan?"
    );
    if (!confirmClear) return;
    notes = [];
    saveState();
    renderNotes();
  });
}

function setUpMoodForm() {
  const form = document.getElementById("moodForm");
  const journalInput = document.getElementById("moodJournal");
  const moodBtns = document.querySelectorAll(".mood-btn");
  const clearBtn = document.getElementById("clearMoodsBtn");

  let selectedMood = null;

  if (!form || !journalInput) return;

  moodBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      moodBtns.forEach((b) => b.classList.remove("selected"));
      btn.classList.add("selected");
      selectedMood = btn.dataset.mood;
    });
  });

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!selectedMood) return;

    const journal = journalInput.value.trim();

    const newMood = {
      id: Date.now().toString(),
      emoji: selectedMood,
      journal,
      createdAt: new Date().toISOString(),
    };
    moods.unshift(newMood);
    journalInput.value = "";
    moodBtns.forEach((b) => b.classList.remove("selected"));
    selectedMood = null;
    saveState();
    renderMoods();
  });

  clearBtn.addEventListener("click", () => {
    const confirmClear = window.confirm(
      "Yakin ingin menghapus semua entri mood?"
    );
    if (!confirmClear) return;
    moods = [];
    saveState();
    renderMoods();
  });
}

// ---- Dynamic Glass Effects ----
function initDynamicGlass() {
  const viewsRoot = document.getElementById("viewsRoot");
  if (!viewsRoot) return;

  // Parallax effect on scroll
  viewsRoot.addEventListener("scroll", () => {
    const scrollY = viewsRoot.scrollTop;
    const background = document.querySelector(".background-gradient");
    if (background) {
      background.style.transform = `translate3d(0, ${scrollY * 0.1}px, 0)`;
    }
  });

  // Dynamic blur on interaction
  document.addEventListener("mousemove", (e) => {
    const cards = document.querySelectorAll(".card");
    cards.forEach(card => {
      const rect = card.getBoundingClientRect();
      const centerX = rect.left + rect.width / 2;
      const centerY = rect.top + rect.height / 2;
      const distance = Math.sqrt((e.clientX - centerX) ** 2 + (e.clientY - centerY) ** 2);
      const maxDistance = 300;
      const blur = Math.max(0, (maxDistance - distance) / maxDistance * 4);
      card.style.backdropFilter = `blur(${16 + blur}px)`;
    });
  });
}
document.addEventListener("DOMContentLoaded", () => {
  setTodayPill();
  loadState();
  initThemePicker();
  setUpTodoForm();
  setUpMoneyForm();
  setUpHabitForm();
  setUpNotesForm();
  setUpMoodForm();
  setUpNavigation();
  renderTodos();
  renderMoney();
  renderHabits();
  renderNotes();
  renderMoods();
  initDynamicGlass();
  showView("home");
});