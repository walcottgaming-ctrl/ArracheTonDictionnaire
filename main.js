import { createClient } from "@supabase/supabase-js";
import { seedWords, letters } from "./data.js";
import "./style.css";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
const supabase = supabaseUrl && supabaseAnonKey
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null;
const state = { words: seedWords, suggestions: [], query: "", letter: "", tab: "dictionary", session: null, busy: false };
const app = document.querySelector("#app");
const escapeHtml = value => String(value ?? "").replace(/[&<>"']/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]);
const normalized = value => value.toLocaleLowerCase("fr").normalize("NFD").replace(/[\u0300-\u036f]/g, "");

async function loadData() {
  if (!supabase) { render(); return; }
  const { data: words, error: wordsError } = await supabase.from("words").select("id,word,definition,category").order("word");
  if (!wordsError && words?.length) state.words = words.map(row => ({ ...row, approved: true }));
  const { data: suggestions } = await supabase.from("public_suggestions").select("id,word,definition,nickname,created_at").order("created_at", { ascending: false }).limit(50);
  state.suggestions = suggestions || [];
  if (state.session) await loadAdminSuggestions();
  render();
}

async function loadAdminSuggestions() {
  if (!supabase || !state.session) return;
  const { data, error } = await supabase.from("suggestions").select("id,word,definition,nickname,created_at").eq("status", "pending").order("created_at", { ascending: true });
  if (!error) state.adminSuggestions = data || [];
}

function render() {
  const isAdmin = !!state.session;
  app.innerHTML = `
    <div class="page-shell">
      <header class="topbar"><a class="brand" href="#" aria-label="Arrache ton dictionnaire, accueil"><span class="brand-mark">a<span>t</span></span><span class="brand-name">arrache ton<br>dictionnaire</span></a><nav class="top-nav"><a href="#dico">Le dico</a><a href="#proposer">Proposer un mot</a><button class="admin-link" data-action="admin">${isAdmin ? "Administration ↗" : "Espace admin ↗"}</button></nav><button class="mobile-menu" aria-label="Menu">☰</button></header>
      <main>
        <section class="hero" id="dico"><div class="hero-copy"><div class="eyebrow"><span class="live-dot"></span> LE DICTIONNAIRE VIVANT</div><h1>Les mots qu’on<br>n’apprend <em>pas</em><br>à l’école<span class="title-dot">.</span></h1><p class="hero-lede">Un petit lexique des grandes légendes.<br>Tout le monde peut chercher, tout le monde peut enrichir.</p><div class="hero-meta"><span class="meta-icon">↘</span><span><b>Fait par nous, pour nous.</b><br>Depuis le coin de la table.</span></div></div><div class="hero-art" aria-label="Illustration décorative"><div class="art-note note-top">LE PARLER<br>VRAI, ENFIN.</div><div class="art-circle"><div class="art-scribble">blabla<br><span>bla</span></div><span class="art-spark">✳</span></div><div class="art-sticker">100%<br>LOCAL</div><div class="art-caption">ÉDITION<br>DU COIN <span>№ 01</span></div></div></section>
        <section class="dictionary-section"><div class="section-heading"><div><div class="eyebrow muted">LE LEXIQUE</div><h2>Ça veut dire quoi,<br><em>au juste&nbsp;?</em></h2></div><div class="word-count"><strong>${state.words.length}</strong><span>mots<br>au compteur</span><span class="count-spark">✳</span></div></div>
          <div class="search-wrap"><span class="search-icon">⌕</span><input id="search" type="search" placeholder="Un mot, une idée, un doute…" value="${escapeHtml(state.query)}" aria-label="Rechercher dans le dictionnaire"><kbd>⌘ K</kbd></div>
          <div class="filters"><div class="alphabet"><button class="letter ${state.letter ? "" : "active"}" data-letter="">Tout</button>${letters.map(letter => `<button class="letter ${state.letter === letter ? "active" : ""}" data-letter="${letter}">${letter}</button>`).join("")}</div><span class="results-label">${filteredWords().length} MOTS AFFICHÉS</span></div>
          <div class="word-grid">${filteredWords().map((entry, i) => wordCard(entry, i)).join("") || `<div class="empty-state"><span>🤔</span><b>Ce mot n’est pas encore dans le dico.</b><p>Tu peux être la personne qui l’ajoute.</p><a href="#proposer">Proposer ce mot ↗</a></div>`}</div>
        </section>
        <section class="suggestions-section"><div class="suggestions-head"><div><div class="eyebrow muted">LE MUR DES IDÉES</div><h2>Ça vient de<br><em>tomber.</em></h2></div><p>Les dernières trouvailles de la communauté.<br>En attendant de rejoindre le grand dico.</p></div><div class="suggestion-strip">${state.suggestions.length ? state.suggestions.slice(0, 3).map((s, i) => `<article class="suggestion-card"><span class="suggestion-no">PROPOSITION 0${i + 1}</span><h3>${escapeHtml(s.word)}</h3><p>${escapeHtml(s.definition)}</p><span class="suggestion-author">par ${escapeHtml(s.nickname || "Anonyme")} · en attente</span></article>`).join("") : `<div class="suggestion-empty"><span class="empty-spark">✳</span><span>Le mur est calme pour l’instant.<br><b>À toi de lancer le mouvement.</b></span></div>`}</div></section>
        <section class="submit-section" id="proposer"><div class="submit-intro"><div class="eyebrow">TON MOT, TON MOMENT</div><h2>Il manque<br><em>un mot&nbsp;?</em></h2><p>Balance ta meilleure trouvaille.<br>On la lit, on en parle, et si elle claque<br>elle rejoint le dico.</p><div class="submit-doodle">✳ <span>c’est à toi</span> ↗</div></div><form id="suggestion-form" class="suggestion-form"><label for="word-input">LE MOT EN QUESTION</label><input id="word-input" name="word" maxlength="60" required placeholder="Ex. : un mot qui n’existe que chez vous"/><label for="definition-input">ET ÇA VEUT DIRE QUOI&nbsp;?</label><textarea id="definition-input" name="definition" maxlength="280" required placeholder="La définition la plus juste, la plus drôle ou les deux…"></textarea><div class="form-row"><div class="nickname-field"><label for="nickname-input">ON T’APPELLE COMMENT&nbsp;?</label><input id="nickname-input" name="nickname" maxlength="32" placeholder="Ton blaze (facultatif)"/></div><button class="submit-button" type="submit">Envoyer au dico <span>↗</span></button></div><p class="form-note"><span>✳</span> Chaque proposition est relue avant d’entrer dans le dico.</p><div id="form-message" role="status" aria-live="polite"></div></form></section>
      </main><footer><a class="brand footer-brand" href="#"><span class="brand-mark">a<span>t</span></span><span class="brand-name">arrache ton<br>dictionnaire</span></a><span>LE PARLER VRAI, DEPUIS 2026.</span><a href="#dico">Remonter ↑</a></footer>
      <div id="admin-modal" class="modal ${state.tab === "admin" ? "open" : ""}" role="dialog" aria-modal="true" aria-label="Administration">${state.tab === "admin" ? adminContent() : ""}</div>
    </div>`;
  bindEvents();
}

function filteredWords() {
  return state.words.filter(entry => (!state.letter || entry.word[0].toLocaleUpperCase("fr") === state.letter) && (!state.query || normalized(`${entry.word} ${entry.definition}`).includes(normalized(state.query)))).sort((a, b) => a.word.localeCompare(b.word, "fr"));
}

function wordCard(entry, index) {
  const tags = { personne: "UN PERSONNAGE", expression: "EXPRESSION", verbe: "VERBE", nom: "NOM", exclamation: "EXCLAMATION" };
  return `<article class="word-card" style="--i:${index % 8}"><div class="card-top"><span class="word-tag">${tags[entry.category] || "DANS LE DICO"}</span><span class="card-arrow">↗</span></div><h3>${escapeHtml(entry.word)}</h3><p>${escapeHtml(entry.definition)}</p><div class="card-bottom"><span>LE MOT DU COIN</span><span class="tiny-star">✳</span></div></article>`;
}

function adminContent() {
  if (!supabase) return `<div class="modal-card"><button class="modal-close" data-action="close-admin">×</button><div class="eyebrow">ESPACE PROPRIÉTAIRE</div><h2>Administration</h2><p class="modal-copy">Configure Supabase dans <code>public/config.js</code> et accorde ton rôle administrateur en suivant le guide du projet.</p></div>`;
  if (!state.session) return `<form id="login-form" class="modal-card"><button type="button" class="modal-close" data-action="close-admin">×</button><div class="eyebrow">ESPACE PROPRIÉTAIRE</div><h2>À toi les clés.</h2><p class="modal-copy">Connecte-toi avec l’adresse propriétaire autorisée.</p><label for="admin-email">TON ADRESSE E-MAIL</label><input id="admin-email" type="email" required placeholder="toi@exemple.fr"/><label for="admin-password">MOT DE PASSE SUPABASE</label><input id="admin-password" type="password" required autocomplete="current-password"/><button class="submit-button wide" type="submit">Se connecter <span>↗</span></button><div id="login-message" role="status"></div></form>`;
  const suggestions = state.adminSuggestions || [];
  return `<div class="modal-card admin-panel"><button class="modal-close" data-action="close-admin">×</button><div class="eyebrow">ESPACE PROPRIÉTAIRE</div><h2>À toi les clés.</h2><div class="admin-toolbar"><span>${suggestions.length} proposition${suggestions.length === 1 ? "" : "s"} à relire</span><button data-action="logout">Déconnexion</button></div>${suggestions.length ? suggestions.map(s => `<article class="admin-item"><span class="suggestion-no">${escapeHtml(s.nickname || "Anonyme")} · ${new Date(s.created_at).toLocaleDateString("fr-FR")}</span><h3>${escapeHtml(s.word)}</h3><p>${escapeHtml(s.definition)}</p><div class="admin-actions"><button data-action="approve" data-id="${s.id}">Valider ↗</button><button data-action="reject" data-id="${s.id}">Écarter</button></div></article>`).join("") : `<div class="admin-empty">Rien en attente. L’inspiration est sous contrôle ✳</div>`}</div>`;
}

function bindEvents() {
  document.querySelector("#search")?.addEventListener("input", event => { state.query = event.target.value; const cursor = event.target.selectionStart; render(); const field = document.querySelector("#search"); field.focus(); field.setSelectionRange(cursor, cursor); });
  document.querySelectorAll("[data-letter]").forEach(button => button.addEventListener("click", () => { state.letter = button.dataset.letter; render(); }));
  document.querySelectorAll("[data-action]").forEach(button => button.addEventListener("click", () => handleAction(button)));
  document.querySelector("[data-action='admin']")?.addEventListener("click", () => { state.tab = "admin"; render(); });
  document.querySelector("#suggestion-form")?.addEventListener("submit", submitSuggestion);
  document.querySelector("#login-form")?.addEventListener("submit", login);
  document.querySelector(".mobile-menu")?.addEventListener("click", () => document.querySelector(".top-nav")?.classList.toggle("show"));
  document.addEventListener("keydown", keyboardSearch, { once: true });
}

function keyboardSearch(event) {
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") { event.preventDefault(); document.querySelector("#search")?.focus(); }
  document.addEventListener("keydown", keyboardSearch, { once: true });
}

async function submitSuggestion(event) {
  event.preventDefault();
  const form = event.currentTarget;
  const message = document.querySelector("#form-message");
  const item = { word: form.word.value.trim(), definition: form.definition.value.trim(), nickname: form.nickname.value.trim() || "Anonyme" };
  if (!item.word || !item.definition) return;
  if (supabase) {
    const { error } = await supabase.from("suggestions").insert(item);
    if (error) { message.textContent = "Oups, ça n’a pas marché. Réessaie dans un instant."; message.className = "error"; return; }
  }
  state.suggestions.unshift({ ...item, id: crypto.randomUUID(), created_at: new Date().toISOString() });
  form.reset();
  render();
  const notice = document.querySelector("#form-message");
  notice.textContent = "Bien reçu ! Ta proposition est en attente de relecture ✳";
  notice.className = "success";
}

async function login(event) {
  event.preventDefault();
  const message = document.querySelector("#login-message");
  const { data, error } = await supabase.auth.signInWithPassword({ email: event.currentTarget.querySelector("#admin-email").value, password: event.currentTarget.querySelector("#admin-password").value });
  if (error) { message.textContent = "Connexion refusée. Vérifie ton adresse et ton mot de passe."; message.className = "error"; return; }
  const { data: allowed, error: roleError } = await supabase.rpc("is_dictionary_admin");
  if (roleError || allowed !== true) { await supabase.auth.signOut(); message.textContent = "Ce compte n’a pas les droits d’administration."; message.className = "error"; return; }
  state.session = data.session; state.tab = "admin"; await loadData();
}

async function handleAction(button) {
  const { action, id } = button.dataset;
  if (action === "close-admin") { state.tab = "dictionary"; render(); }
  if (action === "logout") { await supabase.auth.signOut(); state.session = null; state.adminSuggestions = []; render(); }
  if (["approve", "reject"].includes(action) && supabase) {
    button.disabled = true;
    if (action === "approve") {
      const selected = state.adminSuggestions.find(item => item.id === id);
      const { error } = await supabase.from("words").insert({ word: selected.word, definition: selected.definition, category: "expression" });
      if (error) { button.disabled = false; return; }
      await supabase.from("suggestions").update({ status: "approved" }).eq("id", id);
    } else await supabase.from("suggestions").update({ status: "rejected" }).eq("id", id);
    await loadData();
  }
}

if (supabase) {
  supabase.auth.getSession().then(async ({ data }) => {
    state.session = data.session;
    if (state.session) {
      const { data: allowed } = await supabase.rpc("is_dictionary_admin");
      if (!allowed) { await supabase.auth.signOut(); state.session = null; }
      else loadAdminSuggestions().then(render);
    }
  });
  supabase.auth.onAuthStateChange((_event, session) => { state.session = session; if (session) loadAdminSuggestions().then(render); });
}
loadData();
