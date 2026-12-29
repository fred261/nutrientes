import { CATEGORIAS } from "./categorias.js";
import { reconhecer, sugerir } from "./busca.js";
import { estourar } from "./brilhos.js";

const $ = (id) => document.getElementById(id);
const guardar = (k, v) => { try { localStorage.setItem(k, v); } catch {} };
const ler = (k) => { try { return localStorage.getItem(k); } catch { return null; } };

let id = ler("swb-id");
if (!id) guardar("swb-id", (id = crypto.randomUUID()));
const status = await fetch("/api/status").then((r) => r.json()).catch(() => ({}));
const final = status.fase === 2;
const chaveCedula = final ? "swb-final" : "swb-cedula";
const salvo = JSON.parse(ler(chaveCedula) || "{}");
const categorias = final ? CATEGORIAS.filter((c) => status.finalistas[c.id]?.length) : CATEGORIAS;

let grupo;
for (const c of categorias) {
  if (c.grupo !== grupo) {
    grupo = c.grupo;
    const h = document.createElement("h2");
    h.textContent = grupo === "2026" ? "Destaques 2026" : "Melhores da Década";
    $("categorias").append(h);
  }
  $("categorias").append(final ? opcoes(c) : campo(c));
}
$("nome").value = salvo.nome || JSON.parse(ler("swb-cedula") || "{}").nome || "";
if (final) {
  $("selo").textContent = "✦ Grande Final ✦";
  $("instrucao").textContent = "Escolha um dos finalistas em cada categoria. Se não quiser votar em alguma, deixe sem marcar.";
}

function opcoes(c) {
  const div = document.createElement("fieldset");
  div.className = "cartao";
  const titulo = document.createElement("legend");
  titulo.textContent = c.titulo;
  div.append(titulo, ...status.finalistas[c.id].map((nome) => {
    const rotulo = document.createElement("label");
    rotulo.className = "opcao";
    const r = document.createElement("input");
    r.type = "radio";
    r.name = c.id;
    r.value = nome;
    r.checked = salvo.votos?.[c.id] === nome;
    rotulo.append(r, nome);
    return rotulo;
  }));
  return div;
}

function campo(c) {
  const div = document.createElement("div");
  div.className = "cartao";
  div.innerHTML = `<label for="${c.id}">${c.titulo}</label>
    <input type="text" id="${c.id}" maxlength="100" placeholder="Nome do perfume (e marca)">
    <ul class="lista" hidden></ul><p class="dica" hidden></p>`;
  const [, input, lista, dica] = div.children;
  input.value = salvo.votos?.[c.id] || "";
  let ativo = -1;

  const escolher = (v) => { input.value = v; lista.hidden = true; dica.hidden = true; };
  input.addEventListener("input", () => {
    dica.hidden = true;
    ativo = -1;
    lista.replaceChildren(...sugerir(input.value, c.tipo).map((r) => {
      const li = document.createElement("li");
      li.textContent = r;
      li.addEventListener("pointerdown", (e) => e.preventDefault());
      li.addEventListener("click", () => escolher(r));
      return li;
    }));
    lista.hidden = !lista.children.length;
  });
  input.addEventListener("keydown", (e) => {
    const n = lista.children.length;
    if (e.key === "Enter") { e.preventDefault(); if (!lista.hidden && ativo >= 0) escolher(lista.children[ativo].textContent); else input.blur(); }
    else if (e.key === "Escape") lista.hidden = true;
    else if (!lista.hidden && (e.key === "ArrowDown" || e.key === "ArrowUp")) {
      e.preventDefault();
      ativo = (ativo + (e.key === "ArrowDown" ? 1 : ativo < 0 ? 0 : -1) + n) % n;
      [...lista.children].forEach((li, i) => li.classList.toggle("ativo", i === ativo));
    }
  });
  input.addEventListener("blur", () => {
    lista.hidden = true;
    const r = input.value.trim() && reconhecer(input.value, c.tipo);
    if (!r || r.rotulo === input.value) return void (dica.hidden = true);
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = r.rotulo;
    b.addEventListener("click", () => escolher(r.rotulo));
    dica.replaceChildren("Você quis dizer ", b, "?");
    dica.hidden = false;
  });
  return div;
}

const mostrar = (qual) => ["entrada", "form", "fim", "encerrada"].forEach((i) => ($(i).hidden = i !== qual));

if (status.aberta === false) mostrar("encerrada");
$("iniciar").addEventListener("click", () => {
  mostrar("form");
  scrollTo(0, 0);
  estourar(innerWidth / 2, innerHeight * 0.3);
});
$("iniciar").disabled = false;

$("mudar").addEventListener("click", () => mostrar("form"));

$("form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const cedula = { id, fase: final ? 2 : 1, nome: $("nome").value.trim(), votos: {} };
  for (const c of categorias) {
    const v = (final ? $("form").querySelector(`input[name="${c.id}"]:checked`)?.value : $(c.id).value.trim()) || "";
    if (v) cedula.votos[c.id] = v;
  }
  const erro = !cedula.nome ? "Escreva seu nome." : !Object.keys(cedula.votos).length ? "Preencha ao menos uma categoria." : "";
  $("aviso").textContent = erro;
  if (erro) return;
  $("enviar").disabled = true;
  try {
    const r = await fetch("/api/votar", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(cedula) });
    const d = await r.json();
    if (!r.ok) throw new Error(d.erro);
    guardar(chaveCedula, JSON.stringify(cedula));
    mostrar("fim");
    scrollTo(0, 0);
    [0.25, 0.5, 0.75].forEach((p, i) => setTimeout(() => estourar(innerWidth * p, innerHeight * 0.25), i * 250));
  } catch (err) {
    $("aviso").textContent = err instanceof TypeError || err instanceof SyntaxError ? "Não consegui enviar. Tente novamente." : err.message;
  } finally {
    $("enviar").disabled = false;
  }
});
