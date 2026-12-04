import { seedWords, letters } from "./data.js";
import "./style.css";
const state = { query: "", letter: "" };
const app = document.querySelector("#app");
const esc = value => String(value ?? "").replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char]));
const normalize = value => value.toLocaleLowerCase("fr").normalize("NFD").replace(/[\u0300-\u036f]/g, "");
const categoryNames = { personne: "Personne", expression: "Expression", verbe: "Verbe", nom: "Nom", exclamation: "Exclamation" };
function filteredWords() { return seedWords.filter(word => (!state.letter || word.word[0].toLocaleUpperCase("fr") === state.letter) && (!state.query || normalize(word.word + " " + word.definition).includes(normalize(state.query)))).sort((a,b) => a.word.localeCompare(b.word, "fr")); }
function wordCard(entry) { return '<article class="word-card"><div class="word-card-heading"><h2>' + esc(entry.word) + '</h2><span class="category">' + (categoryNames[entry.category] || "Mot") + '</span></div><p>' + esc(entry.definition) + '</p></article>'; }
function render() {
 const results=filteredWords();
 const letterButtons=letters.map(letter => '<button class="letter ' + (state.letter === letter ? 'active' : '') + '" data-letter="' + letter + '" aria-pressed="' + (state.letter === letter) + '">' + letter + '</button>').join("");
 const cards=results.map(wordCard).join("") || '<p class="empty-state">Aucun résultat. Essaie un autre mot.</p>';
 app.innerHTML='<main class="site" id="dico"><header class="site-header"><a class="site-title" href="#dico">Arrache ton dictionnaire</a></header><section class="dictionary" aria-labelledby="page-title"><h1 id="page-title">Arrache ton dictionnaire</h1><p class="intro">Les mots du coin, expliqués simplement.</p><label class="search-box"><span aria-hidden="true">⌕</span><input id="search" type="search" placeholder="Rechercher un mot ou une définition" value="'+esc(state.query)+'" aria-label="Rechercher un mot ou une définition"><kbd>⌘ K</kbd></label><div class="list-heading"><span>'+results.length+' '+(results.length===1?'mot':'mots')+'</span><button class="clear-filter" data-letter="">'+(state.letter?'Effacer le filtre '+state.letter:'')+'</button></div><nav class="alphabet" aria-label="Filtrer par première lettre"><button class="letter '+(state.letter?'':'active')+'" data-letter="" aria-pressed="'+(!state.letter)+'">Tout</button>'+letterButtons+'</nav><section class="word-list" aria-label="Mots du dictionnaire">'+cards+'</section></section><footer class="site-footer">Un dictionnaire des mots de chez nous.</footer></main>';
 document.querySelector("#search").addEventListener("input",event=>{state.query=event.target.value;const cursor=event.target.selectionStart;render();const field=document.querySelector("#search");field.focus();field.setSelectionRange(cursor,cursor)});
 document.querySelectorAll("[data-letter]").forEach(button=>button.addEventListener("click",()=>{state.letter=button.dataset.letter;render()}));
}
document.addEventListener("keydown",event=>{if((event.metaKey||event.ctrlKey)&&event.key.toLowerCase()==="k"){event.preventDefault();document.querySelector("#search")?.focus()}});
render();
