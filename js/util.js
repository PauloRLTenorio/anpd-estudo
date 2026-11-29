// Utilitários: o texto digitado ou importado nunca entra como HTML (sempre escapado).
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// Markdown mínimo: **negrito**, *itálico*, `código`, [texto](https://link)
export function inline(s) {
  let t = esc(s);
  t = t.replace(/\[([^\]]+)\]\((https:\/\/[^\s)]+)\)/g, (m, a, u) => `<a href="${u}" target="_blank" rel="noopener noreferrer">${a}</a>`);
  t = t.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  t = t.replace(/(^|[^*\w])\*([^*\s][^*]*?)\*(?!\*)/g, '$1<em>$2</em>');
  t = t.replace(/`([^`]+)`/g, '<code>$1</code>');
  return t;
}

export const porOrdem = (a, b) => (a.ordem ?? 999) - (b.ordem ?? 999) || String(a.titulo || a.id).localeCompare(String(b.titulo || b.id), 'pt-BR');

export function parseHash() {
  const h = location.hash.replace(/^#/, '') || '/';
  const [caminho, qs = ''] = h.split('?');
  const partes = caminho.split('/').filter(Boolean);
  const q = Object.fromEntries(new URLSearchParams(qs));
  return { partes, q };
}

export function embaralhar(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

export function fmtData(d) {
  return d ? d.toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }) : '—';
}
