import { colecao } from '../fb.js';
import { esc, porOrdem } from '../util.js';

export async function telaHome(app) {
  const [modulos, aulas, mapas, questoes, progresso] = await Promise.all([
    colecao('modulos'), colecao('aulas'), colecao('mapas'), colecao('questoes'), colecao('progresso'),
  ]);
  if (!modulos.length && !aulas.length) {
    app.innerHTML = `<h1>Estudo ANPD</h1><p class="vazio">Ainda não há conteúdo. Vá em <a href="#/importar">Importar</a> para enviar as aulas.</p>`;
    return;
  }
  const feitas = new Map(progresso.map((p) => [p.id, p]));
  const total = questoes.length;
  const acertos = progresso.filter((p) => p.ok).length;
  const respondidas = progresso.length;

  const mods = [...modulos].sort(porOrdem);
  // aulas sem módulo cadastrado ainda aparecem
  const idsMod = new Set(mods.map((m) => m.id));
  for (const a of aulas) if (a.modulo && !idsMod.has(a.modulo)) { mods.push({ id: a.modulo, titulo: a.modulo }); idsMod.add(a.modulo); }

  const cards = mods.map((m) => {
    const as = aulas.filter((a) => a.modulo === m.id).sort(porOrdem);
    const qs = questoes.filter((q) => q.modulo === m.id);
    const ok = qs.filter((q) => feitas.get(q.id)?.ok).length;
    const mp = mapas.filter((x) => x.modulo === m.id).sort(porOrdem);
    return `<section class="card modulo">
      <h2>${esc(m.titulo)}</h2>
      ${m.descricao ? `<p class="sub">${esc(m.descricao)}</p>` : ''}
      <ul class="lista-links">
        ${as.map((a) => `<li><a href="#/aula/${esc(a.id)}"><span>📖 ${esc(a.titulo)}</span><span class="tag">${a.tempo ? esc(a.tempo) + ' min' : 'aula'}</span></a></li>`).join('')}
        ${mp.map((x) => `<li><a href="#/mapa/${esc(x.id)}"><span>🧠 ${esc(x.titulo)}</span><span class="tag">mapa mental</span></a></li>`).join('')}
        ${qs.length ? `<li><a href="#/questoes?modulo=${esc(m.id)}"><span>✍️ Questões estilo Cebraspe</span><span class="tag ${ok === qs.length ? 'ok' : ''}">${ok}/${qs.length} certas</span></a></li>` : ''}
      </ul></section>`;
  }).join('');

  app.innerHTML = `
    <h1>Estudo ANPD</h1>
    <p class="sub">Aulas, mapas mentais e questões para o concurso. Sempre com a fonte oficial citada.</p>
    ${total ? `<div class="card"><div class="placar"><span>Questões: ${total}</span><span>Respondidas: ${respondidas}</span><span>Acertos: ${acertos}</span></div>
      <div class="barra" aria-hidden="true"><i style="width:${total ? Math.round((acertos / total) * 100) : 0}%"></i></div></div>` : ''}
    <div class="grade" style="grid-template-columns:1fr">${cards}</div>`;
}
