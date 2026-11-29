// Estudo ANPD — casca do site. Todo o conteúdo (aulas, mapas, questões) vem do Firestore e só o dono consegue ler.
import { CONFIG } from './config.js';
import { aoMudarUsuario, entrarComGoogle, sair, souDono, registrarTentativa } from './fb.js';
import { esc, parseHash } from './util.js';
import { telaHome } from './views/home.js';
import { telaAula } from './views/aula.js';
import { telaMapa } from './views/mapa.js';
import { telaQuestoes } from './views/questoes.js';
import { telaImportar } from './views/importar.js';
import { telaTentativas } from './views/tentativas.js';

const app = document.getElementById('app');
const topo = document.getElementById('topo');
const estado = { fase: 'iniciando', email: '' }; // iniciando | deslogado | verificando | bloqueado | liberado | erro

function zapLink() {
  return `https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(CONFIG.whatsappMensagem)}`;
}

function telaEntrada(msgErro = '') {
  topo.hidden = true;
  app.innerHTML = `
    <section class="card centro">
      <div class="escudo" aria-hidden="true">🛡️</div>
      <h1>Estudo ANPD</h1>
      <p class="sub">Acesso restrito. Entre com a conta Google autorizada.</p>
      ${msgErro ? `<p class="erro">${esc(msgErro)}</p>` : ''}
      <p><button class="btn-google" id="btnGoogle" type="button">Entrar com o Google</button></p>
    </section>`;
  document.getElementById('btnGoogle').onclick = entrar;
}

function telaBloqueado() {
  topo.hidden = true;
  app.innerHTML = `
    <section class="card centro bloqueio">
      <div class="escudo" aria-hidden="true">⛔</div>
      <h1>Acesso negado</h1>
      <p>Este site é de uso pessoal e exclusivo. A conta${estado.email ? ` <strong>${esc(estado.email)}</strong>` : ''} não tem permissão para ver o conteúdo.</p>
      <p>Se você acredita que deveria ter acesso, fale com o responsável pelo WhatsApp:</p>
      <p><a class="btn" href="${zapLink()}" target="_blank" rel="noopener noreferrer">💬 WhatsApp ${esc(CONFIG.whatsappExibir)}</a></p>
      <p class="sub">Esta tentativa de acesso foi registrada (nome e e-mail da conta usada).</p>
      <p><button class="btn sec" id="outra" type="button">Entrar com outra conta</button></p>
    </section>`;
  document.getElementById('outra').onclick = () => { estado.email = ''; estado.fase = 'deslogado'; telaEntrada(); };
}

async function entrar() {
  const b = document.getElementById('btnGoogle');
  if (b) { b.disabled = true; b.textContent = 'Abrindo o Google…'; }
  try {
    await entrarComGoogle(); // o restante acontece em aoMudarUsuario
  } catch (e) {
    const cancelou = e && (e.code === 'auth/popup-closed-by-user' || e.code === 'auth/cancelled-popup-request');
    telaEntrada(cancelou ? '' : 'Não foi possível entrar agora. Se estiver no navegador de um aplicativo (Instagram, WhatsApp…), abra no Chrome ou no Safari.');
  }
}

async function aoUsuario(user) {
  if (!user) {
    if (estado.fase === 'bloqueado') return; // mantém a tela de acesso negado
    estado.fase = 'deslogado';
    telaEntrada();
    return;
  }
  estado.fase = 'verificando';
  topo.hidden = true;
  app.innerHTML = '<p class="carregando">Verificando acesso…</p>';
  try {
    if (await souDono()) {
      estado.fase = 'liberado';
      topo.hidden = false;
      rotear();
    } else {
      estado.fase = 'bloqueado';
      estado.email = user.email || '';
      await registrarTentativa(user);
      await sair();
      telaBloqueado();
    }
  } catch (e) {
    estado.fase = 'erro';
    app.innerHTML = `<section class="card centro"><p class="erro">Não consegui verificar o acesso agora (${esc(e.code || e.message || 'erro')}). Verifique a conexão e tente de novo.</p><p><button class="btn" id="tentar" type="button">Tentar de novo</button></p></section>`;
    document.getElementById('tentar').onclick = () => aoUsuario(user);
  }
}

const ROTAS = {
  '': telaHome,
  aula: telaAula,
  mapa: telaMapa,
  questoes: telaQuestoes,
  importar: telaImportar,
  tentativas: telaTentativas,
};

async function rotear() {
  if (estado.fase !== 'liberado') return;
  const { partes, q } = parseHash();
  const rota = partes[0] || '';
  document.querySelectorAll('.menu a').forEach((a) => a.classList.toggle('ativo', a.dataset.rota === (rota || 'home') || (rota === 'aula' && a.dataset.rota === 'home')));
  app.innerHTML = '<p class="carregando">Carregando…</p>';
  try {
    await (ROTAS[rota] || telaHome)(app, partes.slice(1), q);
  } catch (e) {
    app.innerHTML = `<p class="erro">Algo deu errado (${esc(e.code || e.message || 'erro')}).</p>`;
  }
  window.scrollTo(0, 0);
  app.focus({ preventScroll: true });
}

window.addEventListener('hashchange', rotear);
document.getElementById('btnSair').onclick = async () => { await sair(); };
aoMudarUsuario(aoUsuario).catch(() => telaEntrada('Não foi possível carregar o Firebase. Verifique a conexão.'));
