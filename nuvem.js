// Listas ao vivo: conta Google e Firestore. Só é carregado quando a pessoa usa listas compartilhadas.
import { initializeApp, deleteApp } from './firebase/firebase-app.js';
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut, onAuthStateChanged } from './firebase/firebase-auth.js';
import {
  initializeFirestore, persistentLocalCache, persistentMultipleTabManager, terminate, clearIndexedDbPersistence, waitForPendingWrites,
  collection, doc, query, where, onSnapshot, getDoc, getDocs, setDoc, updateDoc, deleteDoc, writeBatch, arrayUnion, arrayRemove, deleteField, serverTimestamp
} from './firebase/firebase-firestore.js';

// Estes dados são públicos em qualquer app Firebase; quem protege as listas é o firestore.rules.
const app = initializeApp({
  apiKey: 'AIzaSyCf-akkdRSFPdKObr7vFYG5W0-kfag4LNQ',
  authDomain: 'listando-gatos.firebaseapp.com',
  projectId: 'listando-gatos',
  storageBucket: 'listando-gatos.firebasestorage.app',
  messagingSenderId: '323184900032',
  appId: '1:323184900032:web:faf406f5bbd1d0abad7a25'
});
const auth = getAuth(app);
const db = initializeFirestore(app, { localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) });

const L = globalThis.Logica;
let eu = null, h = null, pararListas = null;
const escutas = new Map(); // id da lista -> função que para de escutar os itens

const refLista = id => doc(db, 'listas', id);
const refItem = (l, i) => doc(db, 'listas', l, 'itens', i);
const primeiroNome = u => ((u.displayName || u.email || 'Alguém').trim().split(/[\s@]/)[0]).slice(0, 40);
// Sem sinal, uma gravação do Firestore espera para sempre; nas ações que precisam de resposta, há um limite.
const prazo = (p, ms = 15000) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(Object.assign(new Error('sem resposta'), { code: 'unavailable' })), ms))]);
const erro = e => console.warn('Listando:', e.code || e);

const Nuvem = {
  get usuario() { return eu; },

  // h: { listas(), mudou(), remover(id), trocouId(de, para), conta() } — a ponte com a tela
  iniciar(ponte) {
    h = ponte;
    return new Promise(pronto => onAuthStateChanged(auth, u => {
      pararTudo();
      eu = u ? { id: u.uid, nome: primeiroNome(u), email: u.email || '' } : null;
      if (eu) escutarListas();
      h.conta(); pronto();
    }));
  },
  async entrar() { await signInWithPopup(auth, new GoogleAuthProvider()); if (!eu) eu = { id: auth.currentUser.uid, nome: primeiroNome(auth.currentUser), email: auth.currentUser.email || '' }; },
  async sair() {
    await prazo(waitForPendingWrites(db), 6000); // não perde o que ainda não subiu
    pararTudo(); await signOut(auth); await terminate(db); await clearIndexedDbPersistence(db).catch(erro); await deleteApp(app);
  },

  // Manda o que mudou aqui desde a última vez. l.esp guarda o "t" de cada item já enviado.
  empurrar(l) {
    if (!eu || !l.nuvem) return;
    if (l.espT !== l.t && l.conf) { l.espT = l.t; updateDoc(refLista(l.id), { nome: l.nome, tipo: l.tipo, t: l.t }).catch(erro); }
    for (const i of l.itens) {
      if (l.esp[i.id] === i.t) continue;
      if (i.del) { if (i.id in l.esp) deleteDoc(refItem(l.id, i.id)).catch(erro); }
      else setDoc(refItem(l.id, i.id), { n: i.n, q: i.q, s: i.s, ok: !!i.ok, p: i.p || 0, t: i.t }).catch(erro);
      l.esp[i.id] = i.t;
    }
  },

  // Transforma uma lista deste aparelho em lista ao vivo.
  async publicar(l) {
    const antigo = l.id;
    Object.assign(l, { id: L.id() + L.id(), nuvem: true, conf: false, esp: {}, dono: eu.id, membros: [eu.id], nomes: { [eu.id]: eu.nome } });
    h.trocouId(antigo, l.id);
    try {
      await prazo(setDoc(refLista(l.id), { nome: l.nome, tipo: l.tipo, t: l.t, dono: l.dono, membros: l.membros, nomes: l.nomes }));
      l.conf = true; l.espT = l.t;
    } catch (e) {
      // desfaz também a gravação que possa ter ficado na fila
      deleteDoc(refLista(l.id)).catch(erro);
      h.trocouId(l.id, antigo); l.id = antigo; for (const k of ['nuvem', 'conf', 'esp', 'espT', 'dono', 'membros', 'nomes']) delete l[k];
      throw e;
    }
  },
  async convidar(l) {
    const c = L.id() + L.id() + L.id() + L.id() + L.id();
    await prazo(setDoc(doc(db, 'convites', c), { lista: l.id, de: eu.id, criado: serverTimestamp() }));
    return c;
  },
  async aceitar(c) {
    const s = await prazo(getDoc(doc(db, 'convites', c)));
    if (!s.exists()) throw Object.assign(new Error('convite usado'), { code: 'convite' });
    const id = s.data().lista;
    if (h.listas().some(l => l.id === id && l.nuvem) || await prazo(getDoc(refLista(id))).then(d => d.exists(), () => false)) return id; // já participa
    const b = writeBatch(db);
    b.update(refLista(id), { membros: arrayUnion(eu.id), ['nomes.' + eu.id]: eu.nome, entrada: c });
    b.delete(doc(db, 'convites', c));
    await prazo(b.commit());
    return id;
  },
  async tirar(l, uid) { await prazo(updateDoc(refLista(l.id), { membros: arrayRemove(uid), ['nomes.' + uid]: deleteField() })); },
  async apagar(l) {
    const itens = (await prazo(getDocs(collection(db, 'listas', l.id, 'itens')))).docs;
    for (let i = 0; i < itens.length; i += 400) { const b = writeBatch(db); itens.slice(i, i + 400).forEach(d => b.delete(d.ref)); await prazo(b.commit()); }
    await prazo(deleteDoc(refLista(l.id)));
  }
};

function pararTudo() { pararListas?.(); pararListas = null; for (const p of escutas.values()) p(); escutas.clear(); }

function escutarListas() {
  const meu = eu.id;
  pararListas = onSnapshot(query(collection(db, 'listas'), where('membros', 'array-contains', meu)), { includeMetadataChanges: true }, s => {
    const vistas = new Set();
    for (const d of s.docs) {
      const r = d.data(), listas = h.listas();
      vistas.add(d.id);
      let l = listas.find(x => x.id === d.id);
      if (!l) listas.unshift(l = { id: d.id, nuvem: true, conf: false, esp: {}, itens: [], t: 0 });
      if (!(l.t > r.t && l.espT !== l.t)) Object.assign(l, { nome: r.nome, tipo: r.tipo, t: r.t, espT: r.t });
      Object.assign(l, { dono: r.dono, membros: r.membros, nomes: r.nomes });
      if (!d.metadata.hasPendingWrites) l.conf = true;
      if (l.conf && !escutas.has(d.id)) escutarItens(d.id);
    }
    // Só some da tela o que o servidor confirmou que não existe mais para esta pessoa.
    if (!s.metadata.fromCache) for (const l of [...h.listas()]) if (l.nuvem && l.conf && !vistas.has(l.id)) { escutas.get(l.id)?.(); escutas.delete(l.id); h.remover(l.id); }
    h.mudou();
  }, erro);
}
function escutarItens(id) {
  escutas.set(id, onSnapshot(collection(db, 'listas', id, 'itens'), s => {
    const l = h.listas().find(x => x.id === id);
    if (!l) return;
    const remotos = s.docs.map(d => ({ id: d.id, ...d.data() }));
    Object.assign(l, L.conciliar(l.itens, l.esp, remotos, !s.metadata.fromCache));
    h.mudou();
  }, e => { erro(e); escutas.delete(id); }));
}
export default Nuvem;
