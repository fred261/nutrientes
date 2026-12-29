import { CATEGORIAS } from "./categorias.js";
import { apurar, chave } from "./busca.js";
import "./brilhos.js";

const $ = (id) => document.getElementById(id);
let senha = "", dados;
const marcados = {}; // finalistas escolhidos em cada categoria, antes de abrir a final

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
  const { cedulas, final, ajustes, config } = dados;
  const naFinal = config.fase === 2;
  $("resumo").textContent = `${naFinal ? "Final" : "1ª fase"} · votação ${config.aberta ? "aberta" : "encerrada"} · ${cedulas.length} cédula(s) na 1ª fase` +
    (naFinal ? ` · ${final.length} na final` : "");
  $("montar").hidden = naFinal;
  $("voltar").hidden = !naFinal;
  desenharFinal();
  $("abrir").textContent = config.aberta ? "Encerrar votação" : "Reabrir votação";

  $("resultados").replaceChildren(...CATEGORIAS.flatMap((c) => {
    const textos = cedulas.map((v) => v.votos[c.id]).filter(Boolean);
    const grupos = apurar(textos, c.tipo, ajustes[c.id]);
    const nomes = grupos.map((g) => g.nome);
    if (!marcados[c.id] || [...marcados[c.id]].some((n) => !nomes.includes(n))) marcados[c.id] = new Set(nomes.slice(0, 5));
    const cartoes = grupos.map((g, i) => {
      const d = el("div", "", "cartao");
      d.append(el("label", `${g.total === grupos[0].total ? "🏆" : `${i + 1}º`} ${g.nome} — ${g.total} voto(s)`));
      d.append(el("p", "Escrito como: " + g.variantes.map(([t, n]) => (n > 1 ? `${t} (${n}×)` : t)).join(" · "), "dica"));
      if (!naFinal) {
        const r = el("label", "", "opcao");
        const m = el("input");
        m.type = "checkbox";
        m.checked = marcados[c.id].has(g.nome);
        m.addEventListener("change", () => {
          if (m.checked && marcados[c.id].size >= 5) {
            m.checked = false;
            alert("São no máximo 5 finalistas. Desmarque outro antes.");
          } else marcados[c.id][m.checked ? "add" : "delete"](g.nome);
        });
        r.append(m, "Finalista");
        d.append(r);
      }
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
    const empate = !naFinal && grupos.length > 5 && grupos[4].total === grupos[5].total;
    return [el("h2", c.titulo), ...(empate ? [el("p", `⚠️ Empate no 5º lugar (${grupos[4].total} voto(s)): confira quem fica marcado.`, "dica")] : []), ...(cartoes.length ? cartoes : [el("p", "Sem votos ainda.", "dica")])];
  }));

  $("cedulas").replaceChildren(...cedulas.map((v) => {
    const d = el("div", "", "cartao");
    d.append(el("label", v.nome), el("p", CATEGORIAS.filter((c) => v.votos[c.id]).map((c) => `${c.titulo}: ${v.votos[c.id]}`).join(" · "), "dica"));
    const b = el("button", "Excluir", "pequeno");
    b.style.marginTop = "8px";
    b.addEventListener("click", async () => {
      if (!confirm(`Excluir a cédula de ${v.nome}? Não dá para desfazer.`)) return;
      await chamar("excluir", { id: v.id, fase: 1 });
      await carregar();
    });
    d.append(b);
    return d;
  }));
}

function desenharFinal() {
  const { final, config } = dados;
  if (config.fase !== 2) return $("final").replaceChildren();
  $("final").replaceChildren(el("h2", "Resultado da Final"), ...CATEGORIAS.filter((c) => config.finalistas[c.id]?.length).map((c) => {
    const placar = config.finalistas[c.id]
      .map((nome) => [nome, final.filter((v) => v.votos[c.id] === nome).length])
      .sort((a, b) => b[1] - a[1]);
    const d = el("div", "", "cartao");
    d.append(el("label", c.titulo), ...placar.map(([nome, n]) => el("p", `${n && n === placar[0][1] ? "🏆 " : ""}${nome} — ${n} voto(s)`)));
    return d;
  }));
}

$("abrirFinal").addEventListener("click", async () => {
  const finalistas = Object.fromEntries(CATEGORIAS.map((c) => [c.id, [...(marcados[c.id] || [])]]).filter(([, l]) => l.length));
  if (!Object.keys(finalistas).length) return alert("Ainda não há votos para escolher finalistas.");
  if (!confirm("Abrir a final? O site passa a mostrar só os finalistas para votação.")) return;
  await chamar("config", { fase: 2, aberta: true, finalistas });
  await carregar();
  scrollTo(0, 0);
});
$("voltar").addEventListener("click", async () => {
  if (!confirm("Voltar para a 1ª fase? Os votos da final ficam guardados.")) return;
  await chamar("config", { fase: 1 });
  await carregar();
});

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
  const linhas = [["Fase", "Nome", ...CATEGORIAS.map((c) => c.titulo), "Data"]];
  for (const [fase, lista] of [["1ª fase", dados.cedulas], ["Final", dados.final]])
    for (const v of lista) linhas.push([fase, v.nome, ...CATEGORIAS.map((c) => v.votos[c.id]), v.em]);
  const a = el("a");
  a.href = URL.createObjectURL(new Blob(["\ufeff" + linhas.map((l) => l.map(q).join(";")).join("\r\n")], { type: "text/csv" }));
  a.download = "votos.csv";
  a.click();
});
