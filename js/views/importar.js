import { gravarVarios } from '../fb.js';
import { esc } from '../util.js';

const ID_OK = /^[a-z0-9][a-z0-9-]{1,79}$/;
const COLECOES = [['modulos', 'Módulos'], ['aulas', 'Aulas'], ['mapas', 'Mapas mentais'], ['questoes', 'Questões']];

function validar(pacote, nome) {
  const erros = [], ops = [];
  for (const [col] of COLECOES) {
    const itens = pacote[col];
    if (itens === undefined) continue;
    if (!Array.isArray(itens)) { erros.push(`${nome}: "${col}" precisa ser uma lista`); continue; }
    for (const it of itens) {
      if (!it || typeof it !== 'object' || !ID_OK.test(it.id || '')) { erros.push(`${nome}: ${col} com id inválido (${it && it.id})`); continue; }
      const { id, ...dados } = it;
      if (col === 'questoes') {
        if (!['CE', 'ME'].includes(dados.tipo)) erros.push(`${nome}: questão ${id} sem tipo CE/ME`);
        if (!dados.enunciado) erros.push(`${nome}: questão ${id} sem enunciado`);
        const gabOk = dados.tipo === 'CE' ? ['C', 'E'].includes(dados.gabarito) : ['A', 'B', 'C', 'D', 'E'].includes(dados.gabarito);
        if (!gabOk) erros.push(`${nome}: questão ${id} com gabarito inválido`);
      }
      if (col === 'aulas' && !Array.isArray(dados.secoes)) erros.push(`${nome}: aula ${id} sem seções`);
      if (col === 'mapas' && !dados.raiz) erros.push(`${nome}: mapa ${id} sem raiz`);
      ops.push({ col, id, dados });
    }
  }
  return { erros, ops };
}

export async function telaImportar(app) {
  app.innerHTML = `
    <h1>Importar conteúdo</h1>
    <p class="sub">Escolha os arquivos <code>.json</code> do pacote de conteúdo (aulas, mapas e questões). Eles são gravados no seu Firestore, onde só a sua conta lê. Importar de novo o mesmo id atualiza o conteúdo.</p>
    <div class="card"><input type="file" id="arq" accept=".json,application/json" multiple></div>
    <div id="previa"></div>`;
  const previa = app.querySelector('#previa');
  let ops = [];
  app.querySelector('#arq').addEventListener('change', async (e) => {
    ops = []; const erros = [];
    for (const f of e.target.files) {
      try {
        const r = validar(JSON.parse(await f.text()), f.name);
        ops.push(...r.ops); erros.push(...r.erros);
      } catch (err) { erros.push(`${f.name}: JSON inválido`); }
    }
    const cont = Object.fromEntries(COLECOES.map(([c]) => [c, ops.filter((o) => o.col === c).length]));
    previa.innerHTML = `
      ${erros.length ? `<div class="erro"><strong>Corrija antes de gravar:</strong><ul>${erros.slice(0, 15).map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div>` : ''}
      <div class="card"><strong>Pronto para gravar</strong><ul>${COLECOES.map(([c, t]) => `<li>${t}: ${cont[c]}</li>`).join('')}</ul>
      <button class="btn" id="gravar" type="button" ${erros.length || !ops.length ? 'disabled' : ''}>Gravar no Firestore</button>
      <p id="status" class="sub"></p></div>`;
    const b = previa.querySelector('#gravar');
    b.onclick = async () => {
      b.disabled = true;
      const st = previa.querySelector('#status');
      try {
        await gravarVarios(ops, (f, t) => { st.textContent = `Gravando… ${f}/${t}`; });
        st.textContent = `Concluído: ${ops.length} itens gravados. Volte ao Início para ver.`;
      } catch (err) { st.innerHTML = `<span class="erro">Falhou (${esc(err.code || err.message)}).</span>`; b.disabled = false; }
    };
  });
}
