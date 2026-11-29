// Acesso ao Firebase (Auth + Firestore "lite"). O SDK só é baixado quando a página precisa dele.
import { CONFIG } from './config.js';

let S = null;
async function sdk() {
  if (S) return S;
  const base = `https://www.gstatic.com/firebasejs/${CONFIG.sdk}/`;
  const [appM, authM, fsM] = await Promise.all([
    import(`${base}firebase-app.js`),
    import(`${base}firebase-auth.js`),
    import(`${base}firebase-firestore-lite.js`),
  ]);
  const app = appM.initializeApp(CONFIG.firebase);
  S = { authM, fsM, auth: authM.getAuth(app), db: fsM.getFirestore(app) };
  return S;
}

export async function aoMudarUsuario(cb) {
  const s = await sdk();
  return s.authM.onAuthStateChanged(s.auth, cb);
}

export async function entrarComGoogle() {
  const s = await sdk();
  const prov = new s.authM.GoogleAuthProvider();
  prov.setCustomParameters({ prompt: 'select_account' });
  const r = await s.authM.signInWithPopup(s.auth, prov);
  return r.user;
}

export async function sair() {
  const s = await sdk();
  await s.authM.signOut(s.auth);
}

// O dono é quem consegue ler config/dono (as regras só deixam o e-mail cadastrado ali ler).
// Devolve true (dono), false (acesso negado) ou lança erro (rede etc.).
export async function souDono() {
  const s = await sdk();
  try {
    const d = await s.fsM.getDoc(s.fsM.doc(s.db, 'config', 'dono'));
    return d.exists();
  } catch (e) {
    if (e && (e.code === 'permission-denied' || /permission/i.test(String(e.message)))) return false;
    throw e;
  }
}

export async function registrarTentativa(user) {
  const s = await sdk();
  try {
    await s.fsM.setDoc(s.fsM.doc(s.db, 'tentativas', user.uid), {
      uid: user.uid,
      email: user.email || '',
      nome: (user.displayName || '').slice(0, 80),
      em: s.fsM.serverTimestamp(),
    });
  } catch (e) { /* se não der para registrar, o bloqueio continua valendo */ }
}

const cache = new Map();
export async function colecao(nome, { forcar = false } = {}) {
  if (!forcar && cache.has(nome)) return cache.get(nome);
  const s = await sdk();
  const snap = await s.fsM.getDocs(s.fsM.collection(s.db, nome));
  const itens = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  cache.set(nome, itens);
  return itens;
}
export function limparCache(nome) { nome ? cache.delete(nome) : cache.clear(); }

export async function gravarVarios(operacoes, aoProgresso) {
  // operacoes: [{ col, id, dados }]; lotes de até 400 gravações
  const s = await sdk();
  let feitos = 0;
  for (let i = 0; i < operacoes.length; i += 400) {
    const lote = s.fsM.writeBatch(s.db);
    for (const o of operacoes.slice(i, i + 400)) lote.set(s.fsM.doc(s.db, o.col, o.id), o.dados);
    await lote.commit();
    feitos += Math.min(400, operacoes.length - i);
    if (aoProgresso) aoProgresso(feitos, operacoes.length);
  }
  limparCache();
}

export async function gravarProgresso(id, dados) {
  const s = await sdk();
  await s.fsM.setDoc(s.fsM.doc(s.db, 'progresso', id), { ...dados, em: s.fsM.serverTimestamp() });
  cache.delete('progresso');
}

export async function ts(v) { return v && typeof v.toDate === 'function' ? v.toDate() : null; }
