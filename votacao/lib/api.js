import { CATEGORIAS } from "../public/categorias.js";

const json = (dados, status = 200) =>
  new Response(JSON.stringify(dados), {
    status,
    headers: { "content-type": "application/json", "cache-control": "no-store" },
  });

const limpar = (v, max) => (typeof v === "string" ? v.trim().slice(0, max) : "");

export function criarApi(store, senha) {
  const ler = async (chave, padrao) => (await store.get(chave, { type: "json" })) ?? padrao;

  const lerConfig = async () => ({ aberta: true, fase: 1, finalistas: {}, ...(await ler("config", {})) });
  const prefixo = (fase) => (fase === 2 ? "final/" : "voto/");
  const cedulasDe = async (fase) => {
    const { blobs } = await store.list({ prefix: prefixo(fase) });
    const lista = (await Promise.all(blobs.map((b) => ler(b.key, null)))).filter(Boolean);
    return lista.sort((a, b) => a.em.localeCompare(b.em));
  };

  return async (req) => {
    const rota = new URL(req.url).pathname.replace(/^\/api\//, "");

    if (rota === "status" && req.method === "GET") {
      return json(await lerConfig());
    }

    if (rota === "votar" && req.method === "POST") {
      const config = await lerConfig();
      if (!config.aberta) return json({ erro: "A votação foi encerrada." }, 403);
      let corpo;
      try {
        const texto = await req.text();
        if (texto.length > 5000) return json({ erro: "Envio grande demais." }, 413);
        corpo = JSON.parse(texto);
      } catch {
        return json({ erro: "Envio inválido." }, 400);
      }
      const id = limpar(corpo?.id, 64);
      const nome = limpar(corpo?.nome, 60);
      if (!/^[A-Za-z0-9-]{8,64}$/.test(id)) return json({ erro: "Envio inválido." }, 400);
      if (!nome) return json({ erro: "Escreva seu nome." }, 400);
      if ((corpo.fase ?? 1) !== config.fase) return json({ erro: "A votação mudou de fase. Atualize a página." }, 409);
      const votos = {};
      for (const c of CATEGORIAS) {
        const v = limpar(corpo.votos?.[c.id], 100);
        // Na final só valem os nomes da lista de finalistas
        if (v && (config.fase === 1 || config.finalistas[c.id]?.includes(v))) votos[c.id] = v;
      }
      if (!Object.keys(votos).length) return json({ erro: "Preencha ao menos uma categoria." }, 400);
      // Uma cédula por aparelho: votar de novo substitui a anterior.
      await store.setJSON(prefixo(config.fase) + id, { id, nome, votos, em: new Date().toISOString() });
      return json({ ok: true });
    }

    if (rota.startsWith("admin/")) {
      if (!senha) return json({ erro: "Defina a variável ADMIN_PASSWORD no Netlify." }, 503);
      if (req.headers.get("x-senha") !== encodeURIComponent(senha)) return json({ erro: "Senha incorreta." }, 401);

      if (rota === "admin/dados" && req.method === "GET") {
        return json({ cedulas: await cedulasDe(1), final: await cedulasDe(2), ajustes: await ler("ajustes", {}), config: await lerConfig() });
      }
      if (req.method === "POST") {
        const corpo = await req.json().catch(() => null);
        if (!corpo) return json({ erro: "Envio inválido." }, 400);
        if (rota === "admin/ajustes") await store.setJSON("ajustes", corpo.ajustes ?? {});
        else if (rota === "admin/config") {
          const config = await lerConfig();
          if (typeof corpo.aberta === "boolean") config.aberta = corpo.aberta;
          if (corpo.fase === 1 || corpo.fase === 2) config.fase = corpo.fase;
          if (corpo.finalistas) {
            config.finalistas = {};
            for (const c of CATEGORIAS) {
              const nomes = corpo.finalistas[c.id];
              if (Array.isArray(nomes)) config.finalistas[c.id] = nomes.map((n) => limpar(n, 100)).filter(Boolean).slice(0, 5);
            }
          }
          await store.setJSON("config", config);
        }
        else if (rota === "admin/excluir") await store.delete(prefixo(corpo.fase) + limpar(corpo.id, 64));
        else return json({ erro: "Não encontrado." }, 404);
        return json({ ok: true });
      }
    }

    return json({ erro: "Não encontrado." }, 404);
  };
}
