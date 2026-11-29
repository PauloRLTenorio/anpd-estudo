import { colecao } from '../fb.js';
import { esc, inline } from '../util.js';

function no(n, nivel) {
  const filhos = n.filhos || [];
  const cls = nivel === 0 ? 'raiz' : nivel === 1 ? 'n1' : '';
  return `<li class="${cls}"><span class="no${filhos.length ? ' tem' : ''}" ${filhos.length ? 'role="button" tabindex="0"' : ''}>${inline(n.t)}</span>${n.nota ? `<span class="nota">${inline(n.nota)}</span>` : ''}${filhos.length ? `<ul>${filhos.map((f) => no(f, nivel + 1)).join('')}</ul>` : ''}</li>`;
}

export async function telaMapa(app, [id]) {
  const mapas = await colecao('mapas');
  const m = mapas.find((x) => x.id === id);
  if (!m) { app.innerHTML = '<p class="vazio">Mapa não encontrado. <a href="#/">Voltar</a></p>'; return; }
  app.innerHTML = `
    <p class="sub"><a href="#/">← Início</a>${m.aula ? ` · <a href="#/aula/${esc(m.aula)}">ver a aula</a>` : ''}</p>
    <h1>${esc(m.titulo)}</h1>
    <p class="sub">Toque em um tópico para abrir ou fechar. Use o mapa depois de estudar a aula: ele serve para revisar, não para aprender do zero.</p>
    <div class="mapa-acoes"><button class="btn sec" id="abrir" type="button">Abrir tudo</button><button class="btn sec" id="fechar" type="button">Fechar tudo</button></div>
    <ul class="mm">${no(m.raiz, 0)}</ul>
    ${(m.fontes || []).length ? `<div class="fontes"><strong>Fontes</strong><ul>${m.fontes.map((f) => `<li>${f.url ? `<a href="${esc(f.url)}" target="_blank" rel="noopener noreferrer">${esc(f.rotulo)}</a>` : esc(f.rotulo)}</li>`).join('')}</ul></div>` : ''}`;
  const alternar = (el) => el.closest('li').classList.toggle('fechado');
  app.querySelectorAll('.no.tem').forEach((el) => {
    el.addEventListener('click', () => alternar(el));
    el.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); alternar(el); } });
  });
  app.querySelector('#abrir').onclick = () => app.querySelectorAll('.mm li').forEach((li) => li.classList.remove('fechado'));
  app.querySelector('#fechar').onclick = () => app.querySelectorAll('.mm li:not(.raiz)').forEach((li) => { if (li.querySelector(':scope > ul')) li.classList.add('fechado'); });
}
