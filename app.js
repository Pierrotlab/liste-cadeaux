import { CONFIG } from "./config.js";

const FIREBASE_VERSION = "11.0.2";
const $ = (sel) => document.querySelector(sel);

// ---------- Petits utilitaires ----------
const euro = new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR" });
const formatPrice = (n) => euro.format(n).replace(",00", "");

function escapeHtml(str) {
  return String(str ?? "").replace(/[&<>"']/g, (c) => (
    { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]
  ));
}

// Codes des réservations faites depuis cet appareil (pour pré-remplir l'annulation)
const myCodes = {
  read() { try { return JSON.parse(localStorage.getItem("mes-reservations") || "{}"); } catch { return {}; } },
  set(id, code) { try { const m = this.read(); m[id] = code; localStorage.setItem("mes-reservations", JSON.stringify(m)); } catch {} },
  remove(id) { try { const m = this.read(); delete m[id]; localStorage.setItem("mes-reservations", JSON.stringify(m)); } catch {} },
};

// ---------- Stockage des réservations ----------
// Firebase si configuré, sinon un mode démo local (navigateur uniquement).

async function createFirebaseStore() {
  const base = `https://www.gstatic.com/firebasejs/${FIREBASE_VERSION}`;
  const { initializeApp } = await import(`${base}/firebase-app.js`);
  const { getFirestore, collection, doc, onSnapshot, writeBatch, setDoc, serverTimestamp } =
    await import(`${base}/firebase-firestore.js`);

  const db = getFirestore(initializeApp(CONFIG.firebase));

  return {
    subscribe(cb) {
      onSnapshot(
        collection(db, "reservations"),
        (snap) => {
          const map = {};
          snap.forEach((d) => { map[d.id] = d.data().reserved === true; });
          cb(map);
        },
        (err) => { console.error(err); toast("Impossible de charger les réservations 😕"); }
      );
    },
    async reserve(id, code) {
      const batch = writeBatch(db);
      batch.set(doc(db, "reservations", id), { reserved: true, at: serverTimestamp() });
      batch.set(doc(db, "codes", id), { code });
      try { await batch.commit(); }
      catch (e) { throw e.code === "permission-denied" ? new Error("deja-pris") : e; }
    },
    async cancel(id, code) {
      try { await setDoc(doc(db, "reservations", id), { reserved: false, code }); }
      catch (e) { throw e.code === "permission-denied" ? new Error("mauvais-code") : e; }
    },
  };
}

function createDemoStore() {
  const KEY = "demo-reservations";
  let listener = () => {};
  const read = () => { try { return JSON.parse(localStorage.getItem(KEY) || "{}"); } catch { return {}; } };
  const write = (m) => { try { localStorage.setItem(KEY, JSON.stringify(m)); } catch {} };
  const emit = () => {
    const map = {};
    for (const id of Object.keys(read())) map[id] = true;
    listener(map);
  };
  return {
    subscribe(cb) { listener = cb; emit(); },
    async reserve(id, code) {
      const m = read();
      if (m[id]) throw new Error("deja-pris");
      m[id] = code; write(m); emit();
    },
    async cancel(id, code) {
      const m = read();
      if (m[id] !== code) throw new Error("mauvais-code");
      delete m[id]; write(m); emit();
    },
  };
}

// ---------- État ----------
let gifts = [];
let reservations = {};
let store;
let currentGift = null;

// ---------- Compte à rebours ----------
function daysUntil(month, day) {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  let target = new Date(now.getFullYear(), month - 1, day);
  if (target < today) target = new Date(now.getFullYear() + 1, month - 1, day);
  return Math.round((target - today) / 86400000);
}

function renderCountdowns() {
  const items = [{ emoji: "🎄", label: "Noël", days: daysUntil(12, 25) }];
  const m = /^(\d{2})-(\d{2})$/.exec(CONFIG.anniversaire || "");
  if (m) items.push({ emoji: "🎂", label: "Mon anniversaire", days: daysUntil(+m[1], +m[2]) });

  $("#countdowns").innerHTML = items.map(({ emoji, label, days }) => `
    <div class="countdown">
      <span class="countdown__emoji">${emoji}</span>
      ${days === 0
        ? `<span class="countdown__label"><strong>${label}</strong><br>c'est aujourd'hui !</span>`
        : `<span class="countdown__num">${days}</span>
           <span class="countdown__label">jour${days > 1 ? "s" : ""} avant<br><strong>${label}</strong></span>`}
    </div>`).join("");
}

// ---------- Rendu des cadeaux ----------
const isReserved = (g) => g.dejaPris === true || reservations[g.id] === true;

function priceLabel(g) {
  if (Array.isArray(g.variantes) && g.variantes.length) {
    const min = Math.min(...g.variantes.map((v) => v.prix));
    return `dès ${formatPrice(min)}`;
  }
  return typeof g.prix === "number" ? formatPrice(g.prix) : (g.prix || "");
}

function detailsHtml(g) {
  const details = Array.isArray(g.details) ? g.details : (g.details ? [g.details] : []);
  const items = details.map((d) => `<li>${escapeHtml(d)}</li>`);
  if (Array.isArray(g.variantes)) {
    for (const v of g.variantes) {
      items.push(`<li class="variant"><strong>${escapeHtml(v.nom)}</strong> · ${formatPrice(v.prix)}</li>`);
    }
  }
  return items.length ? `<ul class="card__details">${items.join("")}</ul>` : "";
}

function cardHtml(g, index) {
  const reserved = isReserved(g);
  const mine = reserved && !g.dejaPris && myCodes.read()[g.id];
  const price = priceLabel(g);

  return `
  <article class="card tone-${(index % 4) + 1} ${reserved ? "is-reserved" : ""}" style="animation-delay:${index * 70}ms">
    <div class="card__media">
      ${g.image ? `<img src="${escapeHtml(g.image)}" alt="${escapeHtml(g.titre)}" loading="lazy">` : `<span class="card__placeholder">🎁</span>`}
      ${price ? `<span class="card__price-tag">${price}</span>` : ""}
      ${reserved ? `<span class="stamp">Réservé</span>` : ""}
    </div>
    <div class="card__body">
      <h3 class="card__title">${escapeHtml(g.titre)}</h3>
      ${detailsHtml(g)}
      ${mine ? `<p class="card__mine">🤫 C'est toi qui l'offres !</p>` : ""}
      <div class="card__actions">
        ${g.lien ? `<a class="btn btn--ghost" href="${escapeHtml(g.lien)}" target="_blank" rel="noopener">Voir ↗</a>` : ""}
        ${reserved
          ? `<button class="btn" disabled>Déjà réservé</button>`
          : `<button class="btn btn--primary" data-reserve="${escapeHtml(g.id)}">Je l'offre 🎁</button>`}
      </div>
      ${reserved && !g.dejaPris ? `<button class="link-cancel" data-cancel="${escapeHtml(g.id)}">Annuler ma réservation</button>` : ""}
    </div>
  </article>`;
}

function render() {
  // Les cadeaux disponibles d'abord, les réservés ensuite (en gardant l'ordre du JSON)
  const sorted = [...gifts].sort((a, b) => isReserved(a) - isReserved(b));
  $("#grid").innerHTML = sorted.map(cardHtml).join("") || `<p class="loading">Aucune idée pour l'instant.</p>`;

  const free = gifts.filter((g) => !isReserved(g)).length;
  $("#count").textContent = `${free} dispo sur ${gifts.length}`;
}

// ---------- Modales ----------
function openReserve(id) {
  currentGift = gifts.find((g) => g.id === id);
  if (!currentGift) return;
  $("#reserve-name").textContent = `« ${currentGift.titre} »`;
  $("#reserve-code").value = "";
  $("#reserve-error").hidden = true;
  $("#dlg-reserve").showModal();
  $("#reserve-code").focus();
}

function openCancel(id) {
  currentGift = gifts.find((g) => g.id === id);
  if (!currentGift) return;
  $("#cancel-name").textContent = `« ${currentGift.titre} »`;
  $("#cancel-code").value = myCodes.read()[id] || "";
  $("#cancel-error").hidden = true;
  $("#dlg-cancel").showModal();
  $("#cancel-code").focus();
}

function showError(el, msg) { el.textContent = msg; el.hidden = false; }

async function onReserveSubmit(e) {
  e.preventDefault();
  const code = $("#reserve-code").value.trim();
  const err = $("#reserve-error");
  if (code.length < 4) return showError(err, "Le code doit faire au moins 4 caractères.");
  const btn = e.submitter;
  if (btn) btn.disabled = true;
  try {
    await store.reserve(currentGift.id, code);
    myCodes.set(currentGift.id, code);
    $("#dlg-reserve").close();
    toast(`Réservé ! Ton code : ${code}`);
    confetti();
  } catch (ex) {
    console.error(ex);
    showError(err, ex.message === "deja-pris"
      ? "Oups, quelqu'un vient de le réserver juste avant toi !"
      : "Une erreur est survenue, réessaie dans un instant.");
  } finally {
    if (btn) btn.disabled = false;
  }
}

async function onCancelSubmit(e) {
  e.preventDefault();
  const code = $("#cancel-code").value.trim();
  const err = $("#cancel-error");
  const btn = e.submitter;
  if (btn) btn.disabled = true;
  try {
    await store.cancel(currentGift.id, code);
    myCodes.remove(currentGift.id);
    $("#dlg-cancel").close();
    toast("Réservation annulée, le cadeau est de nouveau libre.");
  } catch (ex) {
    console.error(ex);
    showError(err, ex.message === "mauvais-code"
      ? "Ce code ne correspond pas. Vérifie-le et réessaie."
      : "Une erreur est survenue, réessaie dans un instant.");
  } finally {
    if (btn) btn.disabled = false;
  }
}

// ---------- Toast ----------
let toastTimer;
function toast(msg) {
  const el = $("#toast");
  el.textContent = msg;
  el.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("show"), 4200);
}

// ---------- Confettis ----------
function confetti() {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const canvas = $("#confetti");
  const ctx = canvas.getContext("2d");
  const dpr = window.devicePixelRatio || 1;
  canvas.width = innerWidth * dpr;
  canvas.height = innerHeight * dpr;
  ctx.scale(dpr, dpr);

  const colors = ["#2B5BFF", "#FF6B4A", "#FFC83D", "#22BFA0", "#0F1B3D"];
  const parts = Array.from({ length: 140 }, () => ({
    x: innerWidth / 2 + (Math.random() - 0.5) * 120,
    y: innerHeight * 0.55,
    vx: (Math.random() - 0.5) * 16,
    vy: -Math.random() * 17 - 6,
    size: Math.random() * 8 + 5,
    rot: Math.random() * Math.PI,
    vr: (Math.random() - 0.5) * 0.3,
    color: colors[Math.floor(Math.random() * colors.length)],
    round: Math.random() < 0.3,
  }));

  const start = performance.now();
  (function frame(t) {
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    for (const p of parts) {
      p.vy += 0.45; p.vx *= 0.99; p.x += p.vx; p.y += p.vy; p.rot += p.vr;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      if (p.round) { ctx.beginPath(); ctx.arc(0, 0, p.size / 2, 0, Math.PI * 2); ctx.fill(); }
      else ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
      ctx.restore();
    }
    if (t - start < 2800) requestAnimationFrame(frame);
    else ctx.clearRect(0, 0, innerWidth, innerHeight);
  })(start);
}

// ---------- Démarrage ----------
async function init() {
  $("#prenom").textContent = CONFIG.prenom;
  document.title = `Les envies de ${CONFIG.prenom} 🎁`;
  renderCountdowns();

  // Événements
  $("#grid").addEventListener("click", (e) => {
    const r = e.target.closest("[data-reserve]");
    const c = e.target.closest("[data-cancel]");
    if (r) openReserve(r.dataset.reserve);
    if (c) openCancel(c.dataset.cancel);
  });
  $("#form-reserve").addEventListener("submit", onReserveSubmit);
  $("#form-cancel").addEventListener("submit", onCancelSubmit);
  document.querySelectorAll("[data-close]").forEach((b) =>
    b.addEventListener("click", () => b.closest("dialog").close()));
  document.querySelectorAll("dialog").forEach((d) =>
    d.addEventListener("click", (e) => { if (e.target === d) d.close(); }));

  // Données
  try {
    const res = await fetch("cadeaux.json", { cache: "no-store" });
    const data = await res.json();
    gifts = data.cadeaux || [];

    const thinking = data.enReflexion || [];
    if (thinking.length) {
      $("#thinking-list").innerHTML = thinking.map((t) => `<li>${escapeHtml(t)}</li>`).join("");
      $("#thinking").hidden = false;
    }
  } catch (e) {
    console.error(e);
    $("#grid").innerHTML = `<p class="loading">Impossible de lire <code>cadeaux.json</code>. Vérifie qu'il n'y a pas d'erreur de virgule ou de guillemet dedans.</p>`;
    return;
  }

  render();

  // Réservations
  if (CONFIG.firebase && CONFIG.firebase.projectId) {
    try { store = await createFirebaseStore(); }
    catch (e) { console.error(e); toast("Firebase n'a pas pu démarrer, mode démo activé."); }
  }
  if (!store) {
    store = createDemoStore();
    $("#demo-banner").hidden = false;
  }
  store.subscribe((map) => { reservations = map; render(); });
}

init();
