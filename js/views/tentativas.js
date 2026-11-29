import { colecao } from '../fb.js';
import { esc, fmtData } from '../util.js';

export async function telaTentativas(app) {
  const itens = await colecao('tentativas', { forcar: true });
  const lin = itens
    .map((t) => ({ ...t, quando: t.em && typeof t.em.toDate === 'function' ? t.em.toDate() : null }))
    .sort((a, b) => (b.quando?.getTime() || 0) - (a.quando?.getTime() || 0));
  app.innerHTML = `
    <h1>Tentativas de acesso</h1>
    <p class="sub">Contas Google que tentaram entrar sem permissão (mostra a última tentativa de cada conta). Elas viram a tela de "acesso negado" com o seu WhatsApp.</p>
    ${lin.length ? `<div class="tabela"><table><thead><tr><th>Quando</th><th>Nome</th><th>E-mail</th></tr></thead><tbody>
      ${lin.map((t) => `<tr><td>${esc(fmtData(t.quando))}</td><td>${esc(t.nome || '—')}</td><td>${esc(t.email)}</td></tr>`).join('')}</tbody></table></div>`
      : '<p class="vazio">Nenhuma tentativa até agora.</p>'}`;
}
