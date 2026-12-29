import { CATEGORIAS } from "./categorias.js";
import { apurar, chave } from "./busca.js";
import "./brilhos.js";

const $ = (id) => document.getElementById(id);
let senha = "", dados;

const el = (tag, texto = "", classe = "") => {
  const e = document.createElement(tag);
  e.textContent = texto;
  if (classe) e.className = classe;
  return e;
};

async function chamar(rota, corpo) {
  const r = await fetch(`/api/admin/${rota}`, {
    method: corpo ? "POST" : "GET",
    headers: { "x-senha": encodeURIComponent(senha), "content-type": "application/json" },
    body: corpo && JSON.stringify(corpo),
  });
  const d = await r.json();
  if (!r.ok) throw new Error(d.erro);
  return d;
}

async function carregar() {
  dados = await chamar("dados");
  desenhar();
}

async function salvarAjustes() {
  await chamar("ajustes", { ajustes: dados.ajustes });
  await carregar();
}

function desenhar() {
  const { cedulas, ajustes, config } = dados;
  $("resumo").textContent = `${cedulas.length} cédula(s) · votação ${config.aberta ? "aberta" : "encerrada"}`;
  $("abrir").textContent = config.aberta ? "Encerrar votação" : "Reabrir votação";

  $("resultados").replaceChildren(...CATEGORIAS.flatMap((c) => {
    const textos = cedulas.map((v) => v.votos[c.id]).filter(Boolean);
    const grupos = apurar(textos, c.tipo, ajustes[c.id]);
    const cartoes = grupos.map((g, i) => {
      const d = el("div", "", "cartao");
      d.append(el("label", `${g.total === grupos[0].total ? "🏆" : `${i + 1}º`} ${g.nome} — ${g.total} voto(s)`));
      d.append(el("p", "Escrito como: " + g.variantes.map(([t, n]) => (n > 1 ? `${t} (${n}×)` : t)).join(" · "), "dica"));
      const mover = async (destino) => {
        const a = (ajustes[c.id] ||= {});
        for (const [t] of g.variantes) a[chave(t)] = destino(t);
        await salvarAjustes();
      };
      if (grupos.length > 1) {
        const s = el("select");
        s.append(new Option("Juntar com…", ""), ...grupos.filter((o) => o !== g).map((o) => new Option(o.nome, o.nome)));
        s.style.marginTop = "8px";
        s.addEventListener("change", () => s.value && mover(() => s.value));
        d.append(s);
      }
      if (g.variantes.length > 1) {
        const b = el("button", "Separar", "pequeno");
        b.style.marginTop = "8px";
        b.addEventListener("click", () => mover((t) => t));
        d.append(b);
      }
      return d;
    });
    return [el("h2", c.titulo), ...(cartoes.length ? cartoes : [el("p", "Sem votos ainda.", "dica")])];
  }));

  $("cedulas").replaceChildren(...cedulas.map((v) => {
    const d = el("div", "", "cartao");
    d.append(el("label", v.nome), el("p", CATEGORIAS.filter((c) => v.votos[c.id]).map((c) => `${c.titulo}: ${v.votos[c.id]}`).join(" · "), "dica"));
    const b = el("button", "Excluir", "pequeno");
    b.style.marginTop = "8px";
    b.addEventListener("click", async () => {
      if (!confirm(`Excluir a cédula de ${v.nome}? Não dá para desfazer.`)) return;
      await chamar("excluir", { id: v.id });
      await carregar();
    });
    d.append(b);
    return d;
  }));
}

$("login").addEventListener("submit", async (e) => {
  e.preventDefault();
  senha = $("senha").value;
  try {
    await carregar();
    $("login").hidden = true;
    $("painel").hidden = false;
  } catch (err) {
    $("aviso").textContent = err.message;
  }
});
$("atualizar").addEventListener("click", carregar);
$("abrir").addEventListener("click", async () => {
  await chamar("config", { aberta: !dados.config.aberta });
  await carregar();
});
$("csv").addEventListener("click", () => {
  // Apóstrofo evita que a planilha execute um texto como fórmula
  const q = (s = "") => `"${String(s).replace(/^[=+\-@]/, "'$&").replace(/"/g, '""')}"`;
  const linhas = [["Nome", ...CATEGORIAS.map((c) => c.titulo), "Data"], ...dados.cedulas.map((v) => [v.nome, ...CATEGORIAS.map((c) => v.votos[c.id]), v.em])];
  const a = el("a");
  a.href = URL.createObjectURL(new Blob(["\ufeff" + linhas.map((l) => l.map(q).join(";")).join("\r\n")], { type: "text/csv" }));
  a.download = "votos.csv";
  a.click();
});
