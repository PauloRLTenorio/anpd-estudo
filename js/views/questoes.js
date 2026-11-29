import { colecao, gravarProgresso } from '../fb.js';
import { esc, inline, porOrdem, embaralhar } from '../util.js';

const LETRAS = ['A', 'B', 'C', 'D', 'E'];

export async function telaQuestoes(app, _p, q) {
  const [todas, aulas, modulos, progresso] = await Promise.all([colecao('questoes'), colecao('aulas'), colecao('modulos'), colecao('progresso', { forcar: true })]);
  if (!todas.length) { app.innerHTML = '<h1>Questões</h1><p class="vazio">Ainda não há questões. Importe o conteúdo em <a href="#/importar">Importar</a>.</p>'; return; }
  const hist = new Map(progresso.map((p) => [p.id, p]));
  const filtro = { modulo: q.modulo || '', aula: q.aula || '', status: q.status || 'todas', ordem: q.ordem || 'ordem' };
  let lista = [], pos = 0;
  const sessao = { certas: 0, erradas: 0 };
  const estaSessao = new Map(); // id -> { r, ok }

  const mods = [...modulos].sort(porOrdem);
  const aulasOrd = [...aulas].sort(porOrdem);

  function montarLista() {
    let l = todas.filter((x) => (!filtro.modulo || x.modulo === filtro.modulo) && (!filtro.aula || x.aula === filtro.aula));
    if (filtro.status === 'novas') l = l.filter((x) => !hist.has(x.id));
    if (filtro.status === 'erradas') l = l.filter((x) => hist.has(x.id) && !hist.get(x.id).ok);
    if (filtro.status === 'certas') l = l.filter((x) => hist.get(x.id)?.ok);
    l.sort((a, b) => (a.ordem ?? 0) - (b.ordem ?? 0) || String(a.id).localeCompare(String(b.id)));
    lista = filtro.ordem === 'aleatoria' ? embaralhar(l) : l;
    pos = 0;
  }

  function desenhar() {
    const opAulas = aulasOrd.filter((a) => !filtro.modulo || a.modulo === filtro.modulo);
    app.innerHTML = `
      <h1>Questões</h1>
      <div class="filtros">
        <select id="fMod" aria-label="Módulo"><option value="">Todos os módulos</option>${mods.map((m) => `<option value="${esc(m.id)}" ${m.id === filtro.modulo ? 'selected' : ''}>${esc(m.titulo)}</option>`).join('')}</select>
        <select id="fAula" aria-label="Aula"><option value="">Todas as aulas</option>${opAulas.map((a) => `<option value="${esc(a.id)}" ${a.id === filtro.aula ? 'selected' : ''}>${esc(a.titulo)}</option>`).join('')}</select>
        <select id="fSt" aria-label="Situação">${[['todas', 'Todas'], ['novas', 'Ainda não respondidas'], ['erradas', 'Que errei'], ['certas', 'Que acertei']].map(([v, t]) => `<option value="${v}" ${v === filtro.status ? 'selected' : ''}>${t}</option>`).join('')}</select>
        <select id="fOrd" aria-label="Ordem"><option value="ordem" ${filtro.ordem === 'ordem' ? 'selected' : ''}>Em ordem</option><option value="aleatoria" ${filtro.ordem === 'aleatoria' ? 'selected' : ''}>Aleatória</option></select>
      </div>
      <div id="corpo"></div>`;
    ['fMod', 'fAula', 'fSt', 'fOrd'].forEach((id) => app.querySelector('#' + id).addEventListener('change', (e) => {
      if (id === 'fMod') { filtro.modulo = e.target.value; filtro.aula = ''; }
      if (id === 'fAula') filtro.aula = e.target.value;
      if (id === 'fSt') filtro.status = e.target.value;
      if (id === 'fOrd') filtro.ordem = e.target.value;
      montarLista(); desenhar();
    }));
    corpo();
  }

  function corpo() {
    const el = app.querySelector('#corpo');
    if (!lista.length) { el.innerHTML = '<p class="vazio">Nenhuma questão com esses filtros.</p>'; return; }
    const it = lista[pos];
    const feito = estaSessao.get(it.id);
    const h = hist.get(it.id);
    const aula = aulas.find((a) => a.id === it.aula);
    const ce = it.tipo !== 'ME';
    const opcoes = ce
      ? [['C', 'Certo'], ['E', 'Errado']]
      : (it.alternativas || []).map((t, i) => [LETRAS[i], t]);
    el.innerHTML = `
      <div class="placar"><span>Questão ${pos + 1} de ${lista.length}</span><span>Nesta sessão: ✔ ${sessao.certas} · ✘ ${sessao.erradas}</span></div>
      <div class="barra" aria-hidden="true"><i style="width:${Math.round(((pos + 1) / lista.length) * 100)}%"></i></div>
      <article class="card questao">
        <div class="meta">
          ${aula ? `<span class="tag">${esc(aula.titulo)}</span>` : ''}
          ${it.dificuldade ? `<span class="tag">${esc(it.dificuldade)}</span>` : ''}
          ${h ? `<span class="tag ${h.ok ? 'ok' : 'no'}">${h.ok ? 'já acertei' : 'já errei'}${h.n > 1 ? ` · ${h.n}x` : ''}</span>` : '<span class="tag">nova</span>'}
        </div>
        <p class="enun">${ce ? '<strong>Julgue o item a seguir.</strong>\n' : ''}${inline(it.enunciado)}</p>
        <div class="opcoes ${ce ? '' : 'alt'}" role="group" aria-label="Respostas">
          ${opcoes.map(([v, t]) => {
            let cls = '';
            if (feito) { if (v === it.gabarito) cls = 'certa'; else if (v === feito.r) cls = 'errada'; }
            return `<button class="op ${cls}" type="button" data-v="${v}" ${feito ? 'disabled' : ''}>${ce ? '' : `<strong>${v})</strong> `}${inline(t)}</button>`;
          }).join('')}
        </div>
        ${feito ? `<div class="resultado ${feito.ok ? 'ok' : 'no'}" role="status">
          <p class="ver">${feito.ok ? '✔ Você acertou!' : '✘ Você errou.'} Gabarito: ${esc(ce ? (it.gabarito === 'C' ? 'Certo' : 'Errado') : it.gabarito)}</p>
          ${it.comentario ? `<p>${inline(it.comentario)}</p>` : ''}
          ${it.fonte ? `<p class="sub">Fonte: ${it.fonte.url ? `<a href="${esc(it.fonte.url)}" target="_blank" rel="noopener noreferrer">${esc(it.fonte.rotulo)}</a>` : esc(it.fonte.rotulo)}</p>` : ''}
        </div>` : ''}
      </article>
      <div class="nav-aula">
        <button class="btn sec" id="ant" type="button" ${pos === 0 ? 'disabled' : ''}>← Anterior</button>
        ${feito ? '<button class="btn sec" id="refazer" type="button">Refazer</button>' : ''}
        <button class="btn" id="prox" type="button" ${pos >= lista.length - 1 ? 'disabled' : ''}>Próxima →</button>
      </div>`;
    el.querySelectorAll('.op').forEach((b) => b.addEventListener('click', () => responder(it, b.dataset.v)));
    el.querySelector('#ant').onclick = () => { pos--; corpo(); };
    el.querySelector('#prox').onclick = () => { pos++; corpo(); };
    const rf = el.querySelector('#refazer'); if (rf) rf.onclick = () => { estaSessao.delete(it.id); corpo(); };
  }

  async function responder(it, r) {
    const ok = r === it.gabarito;
    estaSessao.set(it.id, { r, ok });
    ok ? sessao.certas++ : sessao.erradas++;
    const antes = hist.get(it.id);
    const novo = { n: (antes?.n || 0) + 1, acertos: (antes?.acertos || 0) + (ok ? 1 : 0), ok, r, q: it.id };
    hist.set(it.id, { id: it.id, ...novo });
    corpo();
    try { await gravarProgresso(it.id, novo); } catch (e) { /* o resultado já apareceu; a gravação é um extra */ }
  }

  montarLista();
  desenhar();
}
