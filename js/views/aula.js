import { colecao } from '../fb.js';
import { esc, inline, porOrdem } from '../util.js';

const TIPOS_CAIXA = { prova: 'Cai na prova', atencao: 'Atenção', dica: 'Dica de memorização', exemplo: 'Exemplo', info: 'Entenda' };

function bloco(b) {
  switch (b.t) {
    case 'p': return `<p>${inline(b.texto)}</p>`;
    case 'h3': return `<h3>${inline(b.texto)}</h3>`;
    case 'lista': return `<ul>${(b.itens || []).map((i) => `<li>${inline(i)}</li>`).join('')}</ul>`;
    case 'num': return `<ol>${(b.itens || []).map((i) => `<li>${inline(i)}</li>`).join('')}</ol>`;
    case 'caixa': {
      const tipo = TIPOS_CAIXA[b.tipo] ? b.tipo : 'info';
      return `<div class="caixa ${tipo}"><span class="tit">${esc(b.titulo || TIPOS_CAIXA[tipo])}</span>${(b.paragrafos || (b.texto ? [b.texto] : [])).map((p) => `<p>${inline(p)}</p>`).join('')}${b.itens ? `<ul>${b.itens.map((i) => `<li>${inline(i)}</li>`).join('')}</ul>` : ''}</div>`;
    }
    case 'lei': return `<blockquote class="lei"><span class="art">${esc(b.ref)}</span>${inline(b.texto)}</blockquote>`;
    case 'tabela': return `<div class="tabela"><table><thead><tr>${(b.cab || []).map((c) => `<th>${inline(c)}</th>`).join('')}</tr></thead><tbody>${(b.linhas || []).map((l) => `<tr>${l.map((c) => `<td>${inline(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
    default: return '';
  }
}

export async function telaAula(app, [id]) {
  const aulas = await colecao('aulas');
  const a = aulas.find((x) => x.id === id);
  if (!a) { app.innerHTML = '<p class="vazio">Aula não encontrada. <a href="#/">Voltar</a></p>'; return; }
  const [mapas, questoes] = await Promise.all([colecao('mapas'), colecao('questoes')]);
  const irmas = aulas.filter((x) => x.modulo === a.modulo).sort(porOrdem);
  const i = irmas.findIndex((x) => x.id === a.id);
  const ant = irmas[i - 1], prox = irmas[i + 1];
  const mapa = mapas.find((m) => m.aula === a.id);
  const nq = questoes.filter((q) => q.aula === a.id).length;
  const secoes = a.secoes || [];

  app.innerHTML = `
  <article class="aula">
    <p class="sub"><a href="#/">← Início</a>${a.tempo ? ` · leitura de ${esc(a.tempo)} min` : ''}</p>
    <h1>${esc(a.titulo)}</h1>
    ${a.resumo ? `<p class="sub">${inline(a.resumo)}</p>` : ''}
    <p>
      ${nq ? `<a class="btn" href="#/questoes?aula=${esc(a.id)}">✍️ Treinar ${nq} questões</a>` : ''}
      ${mapa ? `<a class="btn sec" href="#/mapa/${esc(mapa.id)}">🧠 Mapa mental</a>` : ''}
    </p>
    <nav class="indice" aria-label="Índice da aula"><strong>Nesta aula</strong><ol>${secoes.map((s, n) => `<li><a href="#" data-sec="s${n}">${esc(s.titulo)}</a></li>`).join('')}</ol></nav>
    ${secoes.map((s, n) => `<section class="secao" id="s${n}"><h2>${esc(s.titulo)}</h2>${(s.blocos || []).map(bloco).join('')}</section>`).join('')}
    ${(a.fontes || []).length ? `<div class="fontes"><strong>Fontes</strong><ul>${a.fontes.map((f) => `<li>${f.url ? `<a href="${esc(f.url)}" target="_blank" rel="noopener noreferrer">${esc(f.rotulo)}</a>` : esc(f.rotulo)}</li>`).join('')}</ul></div>` : ''}
    <div class="nav-aula">
      ${ant ? `<a class="btn sec" href="#/aula/${esc(ant.id)}">← ${esc(ant.titulo)}</a>` : '<span></span>'}
      ${prox ? `<a class="btn sec" href="#/aula/${esc(prox.id)}">${esc(prox.titulo)} →</a>` : '<span></span>'}
    </div>
  </article>`;
  app.querySelectorAll('[data-sec]').forEach((l) => l.addEventListener('click', (e) => {
    e.preventDefault();
    document.getElementById(l.dataset.sec)?.scrollIntoView({ behavior: 'smooth' });
  }));
}
