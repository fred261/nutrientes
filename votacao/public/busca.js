// Comparação de nomes tolerante a erros de digitação e de grafia.
import { CATALOGO, MARCAS } from "./catalogo.js";

const IGNORAR = new Set(["de", "d", "the", "by", "do", "da"]);

function palavras(texto, semConcentracao = false) {
  let s = String(texto).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
    .replace(/['’`´]/g, "").replace(/&/g, " and ").replace(/[^a-z0-9]+/g, " ")
    .replace(/([a-z])(\d)/g, "$1 $2").replace(/(\d)([a-z])/g, "$1 $2").trim();
  if (semConcentracao) {
    s = s.replace(/\b(eau de (parfum|toilette|cologne)|edp|edt|edc)\b/g, " ")
      .replace(/\s+(parfum|perfume)$/g, "").replace(/^perfume\s+/, "").trim();
  }
  return s.split(/\s+/).filter((p) => p && !IGNORAR.has(p));
}

function som(p) {
  return p.replace(/ph/g, "f").replace(/h/g, "").replace(/[kq]/g, "c").replace(/y/g, "i")
    .replace(/w/g, "v").replace(/z/g, "s").replace(/au/g, "o").replace(/ou/g, "u")
    .replace(/ee/g, "i").replace(/oo/g, "u").replace(/(.)\1+/g, (m, c) => (/\d/.test(c) ? m : c)) || p;
}

// Distância de Damerau-Levenshtein (troca de letras vizinhas conta como 1 erro)
function distancia(a, b) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++) {
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
  return d[a.length][b.length];
}

const tolerancia = (n) => (n <= 3 ? 0 : n <= 7 ? 1 : 2);
const numeros = (l) => (l.join(" ").match(/\d+/g) || []).join(",");

// Número de erros entre dois nomes, ou Infinity se forem perfumes diferentes.
// Palavra a mais ou a menos (Elixir, Intense, VIP...) significa outro perfume.
function erros(a, b) {
  if (!a.length || !b.length || numeros(a) !== numeros(b)) return Infinity;
  const x = a.map(som), y = b.map(som);
  if (x.join("") === y.join("")) return a.join("") === b.join("") ? 0 : 0.5;
  if (x.length !== y.length) return Infinity;
  if ([...x].sort().join(" ") === [...y].sort().join(" ")) return 0.5;
  // Nomes longos aceitam uma letra errada mesmo em palavra curta ("la vi est belle")
  const junto = x.join("");
  if (junto.length >= 8 && distancia(junto, y.join("")) <= 1) return 1;
  let total = 0;
  for (let i = 0; i < x.length; i++) {
    const d = distancia(x[i], y[i]);
    if (d > tolerancia(Math.max(x[i].length, y[i].length))) return Infinity;
    total += d;
  }
  return total <= 3 ? total : Infinity;
}

const ENTRADAS = CATALOGO.map((p) => {
  const marcas = [p.marca, ...(MARCAS[p.marca] || [])];
  const formas = [p.nome, ...p.apelidos].flatMap((n) => [n, ...marcas.flatMap((m) => [`${m} ${n}`, `${n} ${m}`])]);
  const rotulo = palavras(p.nome).join(" ").startsWith(palavras(p.marca).join(" ")) ? p.nome : `${p.nome} – ${p.marca}`;
  return { ...p, rotulo, formas: formas.map((f) => palavras(f)) };
});

/** Perfume do catálogo que corresponde ao texto, ou null se não houver um candidato claro. */
export function reconhecer(texto, tipo) {
  for (const semConcentracao of [false, true]) {
    const q = palavras(texto.replace(/\s[–-]\s/g, " "), semConcentracao);
    const achados = ENTRADAS.filter((e) => e.tipo === tipo)
      .map((e) => ({ e, n: Math.min(...e.formas.map((f) => erros(q, f))) }))
      .filter((r) => r.n < Infinity)
      .sort((a, b) => a.n - b.n);
    if (achados.length && (achados.length === 1 || achados[0].n < achados[1].n))
      return { rotulo: achados[0].e.rotulo, erros: achados[0].n };
  }
  return null;
}

export function sugerir(texto, tipo, limite = 6) {
  const q = palavras(texto).map(som);
  if (q.join("").length < 2) return [];
  const combina = (p, alvo) =>
    alvo.startsWith(p) || distancia(p, alvo.slice(0, p.length)) <= tolerancia(p.length) || distancia(p, alvo) <= tolerancia(p.length);
  return ENTRADAS.filter((e) => e.tipo === tipo)
    .map((e) => {
      let nota = Infinity;
      for (const forma of e.formas) {
        const f = forma.map(som);
        if (f.join("").startsWith(q.join(""))) nota = Math.min(nota, f.length / 100);
        else if (q.every((p) => f.some((a) => combina(p, a)))) nota = Math.min(nota, 1 + f.length / 100);
      }
      return { rotulo: e.rotulo, nota };
    })
    .filter((r) => r.nota < Infinity)
    .sort((a, b) => a.nota - b.nota)
    .slice(0, limite)
    .map((r) => r.rotulo);
}

export const chave = (texto) => palavras(texto, true).join(" ");

/**
 * Soma os votos de uma categoria.
 * ajustes: { "chave do texto digitado": "nome escolhido pelo organizador" }
 */
export function apurar(textos, tipo, ajustes = {}) {
  const grupos = new Map();
  const semCatalogo = [];
  const somar = (nome, texto) => {
    const id = chave(nome);
    const g = grupos.get(id) || { nome, total: 0, variantes: new Map() };
    g.total++;
    g.variantes.set(texto, (g.variantes.get(texto) || 0) + 1);
    grupos.set(id, g);
  };
  for (const texto of textos) {
    const ajuste = ajustes[chave(texto)];
    const achado = ajuste ? null : reconhecer(texto, tipo);
    if (ajuste) somar(ajuste, texto);
    else if (achado) somar(achado.rotulo, texto);
    else semCatalogo.push(texto);
  }
  // Fora do catálogo: a grafia mais repetida vira o nome do grupo
  const freq = new Map();
  for (const t of semCatalogo) freq.set(t, (freq.get(t) || 0) + 1);
  const reps = [];
  for (const [texto] of [...freq].sort((a, b) => b[1] - a[1])) {
    const p = palavras(texto, true);
    let rep = reps.find((r) => erros(p, r.p) < Infinity);
    if (!rep) reps.push((rep = { p, nome: texto }));
    for (let i = 0; i < freq.get(texto); i++) somar(rep.nome, texto);
  }
  return [...grupos.values()]
    .map((g) => ({ ...g, variantes: [...g.variantes] }))
    .sort((a, b) => b.total - a.total || a.nome.localeCompare(b.nome));
}
