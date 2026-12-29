import { CATEGORIAS } from "./categorias.js";
import { reconhecer, sugerir } from "./busca.js";
import { estourar } from "./brilhos.js";

const $ = (id) => document.getElementById(id);
const guardar = (k, v) => { try { localStorage.setItem(k, v); } catch {} };
const ler = (k) => { try { return localStorage.getItem(k); } catch { return null; } };

let id = ler("swb-id");
if (!id) guardar("swb-id", (id = crypto.randomUUID()));
const salvo = JSON.parse(ler("swb-cedula") || "{}");

let grupo;
for (const c of CATEGORIAS) {
  if (c.grupo !== grupo) {
    grupo = c.grupo;
    const h = document.createElement("h2");
    h.textContent = grupo === "2026" ? "Destaques 2026" : "Melhores da Década";
    $("categorias").append(h);
  }
  $("categorias").append(campo(c));
}
$("nome").value = salvo.nome || "";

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

const mostrar = (qual) => ["form", "fim", "encerrada"].forEach((i) => ($(i).hidden = i !== qual));

fetch("/api/status").then((r) => r.json()).then((s) => { if (s.aberta === false) mostrar("encerrada"); }).catch(() => {});

$("mudar").addEventListener("click", () => mostrar("form"));

$("form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const cedula = { id, nome: $("nome").value.trim(), votos: {} };
  for (const c of CATEGORIAS) if ($(c.id).value.trim()) cedula.votos[c.id] = $(c.id).value.trim();
  const erro = !cedula.nome ? "Escreva seu nome." : !Object.keys(cedula.votos).length ? "Preencha ao menos uma categoria." : "";
  $("aviso").textContent = erro;
  if (erro) return;
  $("enviar").disabled = true;
  try {
    const r = await fetch("/api/votar", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(cedula) });
    const d = await r.json();
    if (!r.ok) throw new Error(d.erro);
    guardar("swb-cedula", JSON.stringify(cedula));
    mostrar("fim");
    scrollTo(0, 0);
    [0.25, 0.5, 0.75].forEach((p, i) => setTimeout(() => estourar(innerWidth * p, innerHeight * 0.25), i * 250));
  } catch (err) {
    $("aviso").textContent = err instanceof TypeError || err instanceof SyntaxError ? "Não consegui enviar. Tente novamente." : err.message;
  } finally {
    $("enviar").disabled = false;
  }
});
