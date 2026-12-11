// REVORA — web standalone (sem Flutter, sem backend)
// Dados salvos em localStorage, chave revora_web_v1.
const KEY = 'revora_web_v1';

// ---- Firebase (Auth + Firestore, plano Spark grátis, sem Storage) ----
// SDK compat via CDN (ver index.html). Se o CDN não carregar (offline),
// o site continua funcionando só com localStorage.
// A configuração vem de web/firebase-config.js (gitignored, não commitado),
// carregado antes deste arquivo. Sem ele, o login/sincronização ficam
// desativados e o site segue só com localStorage.
// A apiKey do Firebase Web NÃO é uma chave secreta: ela só identifica o
// projeto no cliente; o acesso real é controlado pelas regras do Firestore
// (firestore.rules) e pelo Authentication. Mesmo assim, ela não fica
// commitada no repositório (o GitHub sinaliza chaves do Google commitadas).
const FIREBASE_CONFIG = (typeof window !== 'undefined' && window.FIREBASE_CONFIG) || null;
let firebaseConfigMissing = false;
let fb = null; // { auth, db } quando o Firebase está disponível
let currentUser = null; // { uid, email, displayName } ou null
let lastSyncAt = null;
let cloudSyncTimer = null;
let applyingCloudData = false;
function firebaseAvailable() { return typeof firebase !== 'undefined' && firebase.apps && firebase.apps.length > 0; }
function initFirebase() {
  if (!FIREBASE_CONFIG || !FIREBASE_CONFIG.apiKey) {
    firebaseConfigMissing = true;
    console.warn('REVORA: firebase-config.js não encontrado (ou sem apiKey) — login e sincronização desativados; funcionando só com localStorage. Copie web/firebase-config.example.js para web/firebase-config.js e preencha a apiKey.');
    setSyncStatus('Login desativado: arquivo firebase-config.js não encontrado — funcionando só localmente. Copie firebase-config.example.js para firebase-config.js e preencha a apiKey.');
    return;
  }
  if (typeof firebase === 'undefined') { setSyncStatus('Firebase indisponível (sem internet) — funcionando só localmente.'); return; }
  try {
    if (!firebase.apps.length) firebase.initializeApp(FIREBASE_CONFIG);
    fb = { auth: firebase.auth(), db: firebase.firestore() };
    fb.db.enablePersistence({ synchronizeTabs: true }).catch(() => {});
    fb.auth.onAuthStateChanged(async (user) => {
      currentUser = user ? { uid: user.uid, email: user.email || '', displayName: user.displayName || (user.email || '').split('@')[0] || 'Usuário' } : null;
      renderAuth();
      if (currentUser) { setSyncStatus('Logado como ' + currentUser.email + ' — sincronizando...'); await syncFromCloud(); }
      else setSyncStatus('Não logado — dados só neste navegador.');
      renderAll();
    });
  } catch (e) { setSyncStatus('Firebase não iniciou: ' + e.message); }
}
function setSyncStatus(msg) { const el = $('#syncStatus'); if (el) el.textContent = msg; const el2 = $('#lastSync'); if (el2) el2.textContent = lastSyncAt ? ('Última sincronização: ' + new Date(lastSyncAt).toLocaleString('pt-BR')) : ''; }
function displayName() { return currentUser ? currentUser.displayName : ((state && state.profile && state.profile.name) || 'Gabriel'); }
// Só o que vai para a nuvem: sem fotos locais (data URL). Só URLs http(s)
// (ex.: capa de exemplo do Unsplash) são enviadas; foto local fica no navegador.
function stripLocalPhotos(p) {
  const isHttp = v => typeof v === 'string' && /^https?:\/\//.test(v);
  const copy = JSON.parse(JSON.stringify(p));
  if (!isHttp(copy.cover)) copy.cover = '';
  copy.gallery = (copy.gallery || []).filter(ph => isHttp(ph.src));
  (copy.diary || []).forEach(d => { if (!isHttp(d.photo)) d.photo = ''; });
  return copy;
}
function cloudProjectData(p) {
  const c = stripLocalPhotos(p);
  c.ownerId = currentUser ? currentUser.uid : (p.ownerId || 'local');
  c.visibility = c.visibility === 'public' ? 'public' : 'private';
  c.updatedAt = new Date().toISOString();
  return c;
}
// Perfil que vai para a nuvem: sem a foto local (data URL), igual às outras
// fotos — só vai uma foto com URL http(s), se houver.
function cloudProfile() {
  const prof = state.profile || freshProfile();
  const copy = { name: prof.name || '', city: prof.city || '', bio: prof.bio || '', interests: prof.interests || '' };
  if (typeof prof.photo === 'string' && /^https?:\/\//.test(prof.photo)) copy.photo = prof.photo;
  return copy;
}
async function syncToCloud() {
  if (!fb || !currentUser) return false;
  try {
    const batch = fb.db.batch();
    const userRef = fb.db.collection('users').doc(currentUser.uid);
    batch.set(userRef, { displayName: currentUser.displayName, email: currentUser.email, updatedAt: new Date().toISOString(), coverVotes: state.coverVotes || freshCoverVotes(), seenUpdateIds: state.seenUpdateIds || [], saved: state.saved || [], followedCategories: state.followedCategories || [], profile: cloudProfile(), coverHistory: state.coverHistory || [], achievements: state.achievements || {} }, { merge: true });
    projects().forEach(p => {
      if (p.ownerId && p.ownerId !== 'local' && p.ownerId !== currentUser.uid) return; // não reenvia projeto de outro usuário
      batch.set(fb.db.collection('projects').doc(p.id), cloudProjectData(p), { merge: true });
    });
    await batch.commit();
    lastSyncAt = Date.now();
    setSyncStatus('Sincronizado com a nuvem às ' + new Date(lastSyncAt).toLocaleTimeString('pt-BR') + '.');
    return true;
  } catch (e) { setSyncStatus('Falha ao sincronizar: ' + e.message); return false; }
}
function scheduleCloudSync() {
  if (!fb || !currentUser) return;
  clearTimeout(cloudSyncTimer);
  cloudSyncTimer = setTimeout(() => { syncToCloud(); }, 2000);
}
async function syncFromCloud() {
  if (!fb || !currentUser) return false;
  try {
    const ownSnap = await fb.db.collection('projects').where('ownerId', '==', currentUser.uid).get();
    const pubSnap = await fb.db.collection('projects').where('visibility', '==', 'public').limit(50).get();
    // Votos da capa, avisos lidos, salvos, categorias seguidas, perfil,
    // histórico de capas e conquistas do usuário (doc users/{uid})
    try {
      const userDoc = await fb.db.collection('users').doc(currentUser.uid).get();
      if (userDoc.exists) {
        const ud = userDoc.data();
        if (ud.coverVotes && ud.coverVotes.week === weekKey()) state.coverVotes = ud.coverVotes;
        if (Array.isArray(ud.seenUpdateIds)) state.seenUpdateIds = ud.seenUpdateIds;
        if (Array.isArray(ud.saved)) state.saved = ud.saved;
        if (Array.isArray(ud.followedCategories)) state.followedCategories = ud.followedCategories;
        if (Array.isArray(ud.coverHistory)) state.coverHistory = ud.coverHistory;
        if (ud.achievements && typeof ud.achievements === 'object') state.achievements = Object.assign({}, state.achievements || {}, ud.achievements);
        if (ud.profile && typeof ud.profile === 'object') {
          const localPhoto = state.profile && state.profile.photo;
          state.profile = Object.assign({}, freshProfile(), state.profile || {}, ud.profile);
          // foto de perfil local nunca é apagada pela nuvem (a nuvem não guarda data URL)
          if (localPhoto && localPhoto.indexOf('data:') === 0) state.profile.photo = localPhoto;
        }
      }
    } catch (e) { /* votos/avisos ficam só locais */ }
    const byIdMap = new Map(projects().map(p => [p.id, p]));
    const seen = new Set();
    [...ownSnap.docs, ...pubSnap.docs].forEach(doc => {
      const d = doc.data(); if (!d || seen.has(doc.id)) return; seen.add(doc.id);
      const local = byIdMap.get(doc.id);
      const cloudNewer = !local || (d.updatedAt && local.updatedAt && d.updatedAt > local.updatedAt) || (!local.updatedAt && d.updatedAt);
      if (!local || cloudNewer) {
        // fotos locais nunca são apagadas pela nuvem: preserva capa/galeria/diário locais
        const merged = Object.assign({}, d, { id: doc.id });
        if (local) {
          if (local.cover && local.cover.indexOf('data:') === 0) merged.cover = local.cover;
          if ((local.gallery || []).length) merged.gallery = local.gallery;
          (merged.diary || []).forEach(cd => { const ld = (local.diary || []).find(x => x.id === cd.id); if (ld && ld.photo && ld.photo.indexOf('data:') === 0) cd.photo = ld.photo; });
        }
        byIdMap.set(doc.id, merged);
      }
    });
    // projetos locais que ainda não estão na nuvem sobem na próxima sincronização
    applyingCloudData = true;
    state.projects = Array.from(byIdMap.values());
    if (!state.projects.length) state.projects = seed();
    save(state);
    applyingCloudData = false;
    await syncToCloud();
    return true;
  } catch (e) { setSyncStatus('Falha ao baixar da nuvem: ' + e.message); return false; }
}
async function authEmail(mode) {
  if (!fb) return alert('Firebase indisponível (sem internet). Tente de novo online.');
  const email = ($('#authEmail').value || '').trim();
  const pass = $('#authPass').value || '';
  if (!email || pass.length < 6) return alert('Digite um e-mail válido e uma senha com pelo menos 6 caracteres.');
  try {
    if (mode === 'signup') await fb.auth.createUserWithEmailAndPassword(email, pass);
    else await fb.auth.signInWithEmailAndPassword(email, pass);
  } catch (e) { alert('Login: ' + (e.message || e)); }
}
async function authGoogle() {
  if (!fb) return alert('Firebase indisponível (sem internet). Tente de novo online.');
  try { await fb.auth.signInWithPopup(new firebase.auth.GoogleAuthProvider()); }
  catch (e) { alert('Login com Google: ' + (e.message || e) + ' — no arquivo aberto direto (file://) o Google pode bloquear; use o site hospedado ou localhost.'); }
}
async function authLogout() { if (fb) await fb.auth.signOut(); }
function renderAuth() {
  const box = $('#authBox'); if (!box) return;
  if (currentUser) {
    box.innerHTML = `<p><b>Logado como:</b> ${esc(currentUser.displayName)} (${esc(currentUser.email)})</p>
      <p class="muted">Seus projetos são salvos na nuvem (Firestore) e neste navegador.</p>
      <p id="syncStatus" class="muted"></p><p id="lastSync" class="muted"></p>
      <div class="row"><button class="btn primary" id="syncNowBtn" type="button">Sincronizar agora</button>
      <button class="btn" id="logoutBtn" type="button">Sair</button></div>`;
    $('#syncNowBtn').addEventListener('click', async () => { setSyncStatus('Sincronizando...'); await syncFromCloud(); renderAll(); });
    $('#logoutBtn').addEventListener('click', authLogout);
  } else {
    box.innerHTML = `<p class="muted">Sem login, tudo fica só neste navegador. Com login (grátis, sem pagamento), seus projetos vão para a nuvem.</p>
      ${firebaseConfigMissing ? '<p class="muted"><b>Login desativado:</b> arquivo firebase-config.js não encontrado. Copie web/firebase-config.example.js para web/firebase-config.js e preencha a apiKey para ativar o login.</p>' : ''}
      <label>E-mail<input type="email" id="authEmail" placeholder="voce@exemplo.com"></label>
      <label>Senha<input type="password" id="authPass" placeholder="mínimo 6 caracteres"></label>
      <p id="syncStatus" class="muted"></p><p id="lastSync" class="muted"></p>
      <div class="row"><button class="btn primary" id="loginBtn" type="button">Entrar</button>
      <button class="btn" id="signupBtn" type="button">Criar conta</button></div>
      <button class="btn" id="googleBtn" type="button" style="margin-top:.6rem">Entrar com Google</button>`;
    $('#loginBtn').addEventListener('click', () => authEmail('login'));
    $('#signupBtn').addEventListener('click', () => authEmail('signup'));
    $('#googleBtn').addEventListener('click', authGoogle);
  }
  if (firebaseConfigMissing) setSyncStatus('Login desativado: arquivo firebase-config.js não encontrado — funcionando só localmente.');
  else setSyncStatus(currentUser ? 'Logado como ' + currentUser.email + '.' : 'Não logado — dados só neste navegador.');
}
// Visibilidade: projeto privado por padrão; público só se o dono escolher.
function isVisibleToMe(p) {
  if (!p.visibility || p.visibility === 'public') return true;
  if (!p.ownerId || p.ownerId === 'local') return true; // projeto local, meu
  return !!currentUser && p.ownerId === currentUser.uid;
}
function isMine(p) { return !p.ownerId || p.ownerId === 'local' || (!!currentUser && p.ownerId === currentUser.uid); }
function visibilityBadge(p) { return p.visibility === 'public' ? '<span class="chip">🌐 Público</span>' : '<span class="chip grey">🔒 Privado</span>'; }
const $ = (s, el) => (el || document).querySelector(s);
const $$ = (s, el) => Array.from((el || document).querySelectorAll(s));
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const today = () => new Date().toISOString().slice(0, 10);

function seed() {
  return [
    {
      id: 'seed-s15-real', name: 'Nissan Silvia S15 — restauração e stance',
      category: 'Automotivo', subcategory: 'JDM', status: 'Em andamento', progress: 45,
      description: 'Restauração de um Silvia S15 com pegada stance: suspensão, rodas e detalhes originais preservados, com o diário de cada etapa do projeto.',
      goal: 'Deixar o S15 pronto para encontros e fotos, com a stance certa.',
      cover: 'https://images.unsplash.com/photo-1502877338535-766e1452684a?w=1200&q=80&auto=format&fit=crop', visibility: 'public', ownerId: 'local', pinned: true, liked: false, likes: 12, followed: true,
      inGame: null, gallery: [],
      comments: [{ id: uid(), author: 'Gabriel', text: 'Projeto que começou tudo no REVORA.', date: '2026-12-10' }],
      diary: [
        { id: uid(), title: 'Chegada do S15', text: 'O carro chegou e já fiz a primeira avaliação: funilaria, suspensão e o que precisa de atenção primeiro.', date: '2026-11-20', milestone: true, photo: '' },
        { id: uid(), title: 'Primeiros ajustes de stance', text: 'Testei a altura nova e a postura do carro mudou completamente.', date: '2026-12-02', milestone: false, photo: '' }
      ],
      createdAt: '2026-11-20'
    },
    {
      id: 'seed-s15-fh6', name: 'Nissan Silvia S15 — tune de drift no Forza Horizon 6',
      category: 'Carros em jogos', subcategory: 'Drift', status: 'Em andamento', progress: 60,
      description: 'Projeto de carro tunado dentro do Forza Horizon 6: build de drift, ajustes finos de tune e um design novo a cada temporada.',
      goal: 'Um tune de drift estável, que segure o ângulo sem perder velocidade.',
      cover: 'https://images.unsplash.com/photo-1552519507-da3b142c6e3d?w=1200&q=80&auto=format&fit=crop', visibility: 'public', ownerId: 'local', pinned: false, liked: false, likes: 23, followed: false,
      inGame: { game: 'Forza Horizon 6', car: 'Nissan Silvia S15 1999', build: 'Turbo, suspensão mais firme, diferencial travado e pneus de drift. Ajuste fino de cambagem e pressão dos pneus.', design: 'Livery preta e laranja, rodas bronze.', tuneCode: '', designCode: '' },
      gallery: [],
      comments: [],
      diary: [
        { id: uid(), title: 'Primeira build de drift', text: 'Montei a primeira build de drift no FH6: turbo, suspensão firme e diferencial travado. O carro já segura o ângulo, mas ainda escapa na saída da curva.', date: '2026-12-08', milestone: true, photo: '' },
        { id: uid(), title: 'Novo design e ajuste fino do tune', text: 'Troquei a livery para preta e laranja com rodas bronze e afinei a cambagem. O drift ficou bem mais previsível.', date: '2026-12-10', milestone: false, photo: '' }
      ],
      createdAt: '2026-12-08'
    }
  ];
}

// Semana da votação da capa: segunda-feira da semana atual (ISO, formato AAAA-MM-DD).
// Um voto vale só para a semana dele; na segunda seguinte os votos zeram.
function weekKey(date) {
  const d = date ? new Date(date) : new Date();
  const day = (d.getDay() + 6) % 7; // segunda = 0
  d.setDate(d.getDate() - day);
  return d.toISOString().slice(0, 10);
}
function freshCoverVotes() { return { week: weekKey(), votes: {} }; }
function freshProfile() { return { name: 'Gabriel', city: 'Curitiba, PR', bio: 'Criador do REVORA', interests: '', photo: '' }; }
function freshState() {
  return { projects: seed(), coverVotes: freshCoverVotes(), seenUpdateIds: [], saved: [], followedCategories: [], profile: freshProfile(), coverHistory: [], achievements: {} };
}

let state = null;
state = load();
function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const d = JSON.parse(raw);
      if (Array.isArray(d.projects) && d.projects.length > 0) {
        // migração: projetos salvos antes do progresso ganham progress 0
        d.projects.forEach(p => { if (typeof p.progress !== 'number') p.progress = 0; if (p.visibility !== 'public' && p.visibility !== 'private') p.visibility = 'private'; if (!p.ownerId) p.ownerId = 'local'; });
        // migração: votos da capa da semana (um por categoria, por semana).
        // Se a semana virou, os votos antigos NÃO são apagados aqui: é o
        // closeCoverWeekIfNeeded() (na inicialização) que registra os
        // vencedores no histórico de capas e só depois zera os votos.
        if (!d.coverVotes || typeof d.coverVotes !== 'object') d.coverVotes = freshCoverVotes();
        if (!d.coverVotes.votes || typeof d.coverVotes.votes !== 'object') d.coverVotes.votes = {};
        // migração: avisos já lidos (ids de atualizações do diário)
        if (!Array.isArray(d.seenUpdateIds)) d.seenUpdateIds = [];
        // migração: projetos salvos, categorias seguidas, perfil, histórico
        // de capas e conquistas (estados salvos antes dessas funções)
        if (!Array.isArray(d.saved)) d.saved = [];
        if (!Array.isArray(d.followedCategories)) d.followedCategories = [];
        if (!d.profile || typeof d.profile !== 'object') d.profile = freshProfile();
        else d.profile = Object.assign(freshProfile(), d.profile);
        if (!Array.isArray(d.coverHistory)) d.coverHistory = [];
        if (!d.achievements || typeof d.achievements !== 'object') d.achievements = {};
        // conquistas ganhas antes desta versão, inferidas do estado real
        // (só projetos criados pelo usuário — os 2 de exemplo não contam)
        const userProjects = d.projects.filter(p => !(p.id || '').startsWith('seed-'));
        if (userProjects.length) d.achievements.firstProject = true;
        if (userProjects.some(p => (p.diary || []).length)) d.achievements.firstDiary = true;
        if (userProjects.some(p => (p.gallery || []).length || (p.diary || []).some(x => x.photo) || (p.cover || '').indexOf('data:') === 0)) d.achievements.firstPhoto = true;
        if (userProjects.some(p => p.followed)) d.achievements.firstFollow = true;
        return d;
      }
      // estado salvo vazio (ex.: salvo sem projetos): não devolve feed vazio,
      // cai para o re-seed abaixo com os 2 projetos de exemplo.
    }
  } catch (e) { /* dados corrompidos: recomeça com os exemplos */ }
  const d = freshState();
  save(d); return d;
}
function save(d) { state = d; try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) { alert('Não consegui salvar (localStorage cheio ou bloqueado).'); } if (!applyingCloudData) scheduleCloudSync(); }
const projects = () => state.projects;
const byId = id => projects().find(p => p.id === id);

// ---- Revista / Capa da semana ----
// Um voto por categoria por semana. Votar em outro projeto da mesma categoria
// move o voto; votar de novo no mesmo projeto remove o voto.
// Quando a semana vira (segunda-feira), os vencedores da semana anterior
// entram no histórico de capas antes de os votos zerarem.
function closeCoverWeekIfNeeded() {
  if (!state.coverVotes || typeof state.coverVotes !== 'object') { state.coverVotes = freshCoverVotes(); return; }
  if (!state.coverVotes.votes || typeof state.coverVotes.votes !== 'object') state.coverVotes.votes = {};
  if (state.coverVotes.week === weekKey()) return;
  const oldWeek = state.coverVotes.week;
  if (!Array.isArray(state.coverHistory)) state.coverHistory = [];
  Object.keys(state.coverVotes.votes).forEach(cat => {
    const pid = state.coverVotes.votes[cat];
    const p = byId(pid);
    if (!p) return;
    // não duplica a mesma semana + categoria no histórico
    if (state.coverHistory.some(h => h.week === oldWeek && h.category === cat)) return;
    state.coverHistory.unshift({ week: oldWeek, category: cat, projectId: pid, title: p.name });
  });
  state.coverVotes = freshCoverVotes();
  save(state);
}
// "2026-12-07" -> "Semana de 07/12/2026" (segunda-feira daquela semana)
function formatWeekLabel(week) {
  const parts = String(week || '').split('-');
  if (parts.length !== 3) return week;
  return 'Semana de ' + parts[2] + '/' + parts[1] + '/' + parts[0];
}
function coverVoteFor(category) {
  closeCoverWeekIfNeeded();
  return state.coverVotes.votes[category] || null;
}
function isCoverOfWeek(p) { return coverVoteFor(p.category) === p.id; }
function toggleCoverVote(p) {
  closeCoverWeekIfNeeded();
  if (state.coverVotes.votes[p.category] === p.id) delete state.coverVotes.votes[p.category];
  else state.coverVotes.votes[p.category] = p.id;
  save(state);
}
function coverWinnerFor(category) {
  const id = coverVoteFor(category);
  return id ? byId(id) || null : null;
}

// ---- Projetos salvos ----
// Salvos ficam em state.saved (ids dos projetos); vão para a nuvem no
// documento do usuário (users/{uid}), junto com os votos da capa.
function isSaved(p) { return (state.saved || []).includes(p.id); }
function toggleSave(p) {
  if (!Array.isArray(state.saved)) state.saved = [];
  const i = state.saved.indexOf(p.id);
  if (i >= 0) state.saved.splice(i, 1);
  else state.saved.push(p.id);
  save(state);
}

// ---- Categorias seguidas ----
// Segue-se a categoria principal do projeto (a mesma usada nos filtros):
// Automotivo, Carros em jogos ou Outra.
const MAIN_CATEGORIES = ['Automotivo', 'Carros em jogos', 'Outra'];
function toggleFollowCategory(cat) {
  if (!MAIN_CATEGORIES.includes(cat)) return;
  if (!Array.isArray(state.followedCategories)) state.followedCategories = [];
  const i = state.followedCategories.indexOf(cat);
  if (i >= 0) state.followedCategories.splice(i, 1);
  else state.followedCategories.push(cat);
  save(state);
}

// ---- Conquistas ----
// Ganhas só por atividade real, nunca inventadas: as 4 primeiras são
// marcadas no momento da ação; as 2 últimas são calculadas do estado.
function earnAchievement(id) {
  if (!state.achievements || typeof state.achievements !== 'object') state.achievements = {};
  if (!state.achievements[id]) { state.achievements[id] = true; save(state); }
}
function computeAchievements() {
  const a = state.achievements || {};
  return [
    { id: 'firstProject', title: 'Primeiro projeto', desc: 'Crie seu primeiro projeto', earned: !!a.firstProject },
    { id: 'firstDiary', title: 'Primeira atualização', desc: 'Publique a primeira atualização no diário de um projeto', earned: !!a.firstDiary },
    { id: 'firstPhoto', title: 'Primeira foto', desc: 'Adicione a primeira foto a um projeto (capa, galeria ou diário)', earned: !!a.firstPhoto },
    { id: 'firstFollow', title: 'Primeiro projeto seguido', desc: 'Siga um projeto', earned: !!a.firstFollow },
    { id: 'coverWinner', title: 'Capa da semana', desc: 'Tenha um projeto seu como capa da semana', earned: MAIN_CATEGORIES.some(cat => { const w = coverWinnerFor(cat); return w && isMine(w); }) },
    { id: 'completed', title: 'Projeto concluído', desc: 'Conclua um projeto (status Concluído)', earned: projects().some(p => p.status === 'Concluído') }
  ];
}

// ---- Avisos ----
// Não lidas = atualizações do diário de projetos seguidos cujo id ainda não
// foi marcado como visto. Abrir a aba Avisos marca todas as atuais como lidas.
function followedDiaryUpdates() {
  const updates = [];
  projects().filter(p => p.followed && isVisibleToMe(p)).forEach(p => p.diary.forEach(d => updates.push({ p, d })));
  updates.sort((a, b) => (b.d.date < a.d.date ? -1 : b.d.date > a.d.date ? 1 : 0));
  return updates;
}
function unreadAvisosCount() {
  const seen = new Set(state.seenUpdateIds || []);
  return followedDiaryUpdates().filter(({ d }) => !seen.has(d.id)).length;
}
function markAvisosSeen() {
  const seen = new Set(state.seenUpdateIds || []);
  followedDiaryUpdates().forEach(({ d }) => seen.add(d.id));
  state.seenUpdateIds = Array.from(seen);
  save(state);
}
function updateNoticesBadge() {
  const n = unreadAvisosCount();
  const badge = $('#noticesBadge');
  if (!badge) return;
  badge.textContent = n > 0 ? String(n) : '';
  badge.classList.toggle('hidden', n === 0);
}

// ---- navegação ----
let currentTab = 'home';
function showTab(name) {
  currentTab = name;
  if (name === 'notices') markAvisosSeen();
  $$('.tab').forEach(s => s.classList.remove('active'));
  const el = $('#tab-' + name) || $('#detail');
  if (name === 'detail') { $('#detail').classList.remove('hidden'); $('#detail').classList.add('active'); }
  else { $('#detail').classList.add('hidden'); el.classList.add('active'); }
  $$('#tabs button').forEach(b => b.classList.toggle('active', b.dataset.tab === name));
  window.scrollTo({ top: 0 });
  renderAll();
}
$('#tabs').addEventListener('click', e => { const b = e.target.closest('button[data-tab]'); if (b) showTab(b.dataset.tab); });
$('#restoreSeedsBtn').addEventListener('click', () => {
  if (!confirm('Restaurar os 2 projetos de exemplo? Isso apaga os projetos atuais salvos neste navegador.')) return;
  localStorage.removeItem(KEY);
  state = freshState();
  save(state); renderAll();
});
$('#backBtn').addEventListener('click', () => showTab(currentTab === 'detail' ? 'home' : currentTab));

// ---- cartões ----
function coverHtml(p) {
  return p.cover
    ? `<div class="cover"><img src="${p.cover}" alt="Foto de capa de ${esc(p.name)}"></div>`
    : `<div class="cover">${p.category === 'Carros em jogos' ? '🎮' : p.category === 'Automotivo' ? '🚗' : '✨'}</div>`;
}
function progressHtml(p) {
  const v = typeof p.progress === 'number' ? p.progress : 0;
  return `<div class="progress" title="Progresso do projeto: ${v}%"><div class="progress-bar" style="width:${v}%"></div><span class="progress-label">${v}%</span></div>`;
}
function cardHtml(p) {
  return `<article class="card project-card" data-id="${p.id}" tabindex="0">
    ${coverHtml(p)}
    <div class="body">
      <h3>${esc(p.name)} ${p.pinned ? '<span class="chip gold">📌 Fixado</span>' : ''} ${isCoverOfWeek(p) ? '<span class="chip gold">📰 Capa da semana</span>' : ''} ${isSaved(p) ? '<span class="chip gold">🔖 Salvo</span>' : ''}</h3>
      <div><span class="chip">${esc(p.category)}</span>${p.subcategory ? `<span class="chip">${esc(p.subcategory)}</span>` : ''}<span class="chip grey">${esc(p.status)}</span>${visibilityBadge(p)}</div>
      <p class="muted">${esc(p.description)}</p>
      ${progressHtml(p)}
      <p>❤️ ${p.likes} · 💬 ${p.comments.length} · ${p.followed ? '✅ Seguindo' : 'Seguir'}</p>
    </div>
  </article>`;
}
function bindCards(container) {
  $$('.project-card', container).forEach(card => {
    const open = () => openDetail(card.dataset.id);
    card.addEventListener('click', open);
    card.addEventListener('keydown', e => { if (e.key === 'Enter') open(); });
  });
}
function renderCoverOfWeek() {
  const categories = MAIN_CATEGORIES;
  $('#coverOfWeek').innerHTML = categories.map(cat => {
    const winner = coverWinnerFor(cat);
    if (!winner) return `<div class="card cover-winner empty"><h3>${esc(cat)}</h3><p class="muted">Ainda sem voto nesta semana. Abra um projeto da categoria e vote em "Votar capa da semana".</p></div>`;
    return `<article class="card project-card cover-winner" data-id="${winner.id}" tabindex="0">
      ${coverHtml(winner)}
      <div class="body">
        <h3>📰 Capa da semana — ${esc(cat)}</h3>
        <p><b>${esc(winner.name)}</b></p>
        <p class="muted">${esc(winner.description)}</p>
      </div>
    </article>`;
  }).join('');
  bindCards($('#coverOfWeek'));
}
function renderCoverHistory() {
  const el = $('#coverHistory'); if (!el) return;
  const h = state.coverHistory || [];
  if (!h.length) { el.innerHTML = '<p class="muted">Ainda não há capas anteriores. Quando a semana virar, a capa desta semana entra para o histórico.</p>'; return; }
  el.innerHTML = h.map(item => `<div class="update-item" data-id="${item.projectId}" tabindex="0">
      <div><b>${esc(item.title)}</b> <span class="chip gold">📰 Capa da semana</span>
      <span class="muted">${esc(formatWeekLabel(item.week))} · ${esc(item.category)}</span></div>
    </div>`).join('');
  $$('.update-item', el).forEach(itemEl => {
    if (!byId(itemEl.dataset.id)) return;
    const open = () => openDetail(itemEl.dataset.id);
    itemEl.addEventListener('click', open);
    itemEl.addEventListener('keydown', e => { if (e.key === 'Enter') open(); });
  });
}
function renderNotices() {
  const updates = followedDiaryUpdates();
  $('#noticesList').innerHTML = updates.map(({ p, d }) => `<div class="update-item" data-id="${p.id}" tabindex="0">
      ${d.photo ? `<img src="${d.photo}" alt="Foto da atualização ${esc(d.title)}">` : ''}
      <div><b>${esc(d.title)}</b> ${d.milestone ? '<span class="chip gold">⭐ Marco</span>' : ''}
      <span class="muted">${esc(d.date)} · ${esc(p.name)}</span>
      <p class="muted">${esc(d.text)}</p></div>
    </div>`).join('') || '<p class="muted">Nenhum aviso ainda. Siga um projeto para receber as atualizações do diário dele aqui.</p>';
  $$('.update-item', $('#noticesList')).forEach(el => {
    const open = () => openDetail(el.dataset.id);
    el.addEventListener('click', open);
    el.addEventListener('keydown', e => { if (e.key === 'Enter') open(); });
  });
  updateNoticesBadge();
}
function renderFeed() {
  const list = [...projects()].filter(isVisibleToMe).sort((a, b) => (b.pinned - a.pinned) || (b.createdAt < a.createdAt ? -1 : 1));
  $('#feed').innerHTML = list.map(cardHtml).join('') || '<p class="muted">Nenhum projeto ainda. Crie o primeiro na aba Criar.</p>';
  bindCards($('#feed'));
  renderCoverOfWeek();
  renderCoverHistory();
  renderLatestUpdates();
}
function renderLatestUpdates() {
  const updates = [];
  projects().filter(isVisibleToMe).forEach(p => p.diary.forEach(d => updates.push({ p, d })));
  updates.sort((a, b) => (b.d.date < a.d.date ? -1 : b.d.date > a.d.date ? 1 : 0));
  const top = updates.slice(0, 8);
  $('#latestUpdates').innerHTML = top.map(({ p, d }) => `<div class="update-item" data-id="${p.id}" tabindex="0">
      ${d.photo ? `<img src="${d.photo}" alt="Foto da atualização ${esc(d.title)}">` : ''}
      <div><b>${esc(d.title)}</b> ${d.milestone ? '<span class="chip gold">⭐ Marco</span>' : ''}
      <span class="muted">${esc(d.date)} · ${esc(p.name)}</span>
      <p class="muted">${esc(d.text)}</p></div>
    </div>`).join('') || '<p class="muted">Nenhuma atualização ainda.</p>';
  $$('.update-item', $('#latestUpdates')).forEach(el => {
    const open = () => openDetail(el.dataset.id);
    el.addEventListener('click', open);
    el.addEventListener('keydown', e => { if (e.key === 'Enter') open(); });
  });
}
function renderProjects() {
  const list = [...projects()].filter(isVisibleToMe).sort((a, b) => b.createdAt < a.createdAt ? -1 : 1);
  $('#projectList').innerHTML = list.map(cardHtml).join('');
  bindCards($('#projectList'));
}

// ---- explorar ----
function renderExplore() {
  const q = ($('#q').value || '').toLowerCase();
  const cat = $('#filterCategory').value, sub = $('#filterSub').value, st = $('#filterStatus').value;
  const foll = $('#filterFollowed').checked, miles = $('#filterMilestones').checked;
  const savedOnly = $('#filterSaved').checked, followedCats = $('#filterFollowedCats').checked;
  const list = projects().filter(p => isVisibleToMe(p)).filter(p => {
    if (cat && p.category !== cat) return false;
    if (sub && p.subcategory !== sub) return false;
    if (st && p.status !== st) return false;
    if (foll && !p.followed) return false;
    if (miles && !p.diary.some(d => d.milestone)) return false;
    if (savedOnly && !isSaved(p)) return false;
    if (followedCats && !(state.followedCategories || []).includes(p.category)) return false;
    if (q && !(p.name + ' ' + p.description + ' ' + (p.inGame ? p.inGame.game + ' ' + p.inGame.car : '')).toLowerCase().includes(q)) return false;
    return true;
  });
  const sort = $('#sortBy').value || 'recent';
  if (sort === 'likes') list.sort((a, b) => b.likes - a.likes);
  else if (sort === 'comments') list.sort((a, b) => b.comments.length - a.comments.length);
  else if (sort === 'updates') list.sort((a, b) => b.diary.length - a.diary.length);
  else list.sort((a, b) => b.createdAt < a.createdAt ? -1 : 1);
  $('#exploreList').innerHTML = list.map(cardHtml).join('') || '<p class="muted">Nenhum projeto bate com esses filtros.</p>';
  bindCards($('#exploreList'));
}
['q', 'filterCategory', 'filterSub', 'filterStatus', 'filterFollowed', 'filterMilestones', 'filterSaved', 'filterFollowedCats', 'sortBy'].forEach(id => {
  $('#' + id).addEventListener('input', renderExplore);
  $('#' + id).addEventListener('change', renderExplore);
});

// ---- perfil ----
function renderProfile() {
  renderAuth();
  const prof = state.profile || freshProfile();
  const initial = ((prof.name || 'Gabriel').trim().charAt(0) || 'G').toUpperCase();
  $('#profileView').innerHTML = `<div class="card profile-card">
      ${prof.photo ? `<div class="avatar avatar-photo"><img src="${prof.photo}" alt="Foto de perfil de ${esc(prof.name)}"></div>` : `<div class="avatar">${esc(initial)}</div>`}
      <div><h2>${esc(prof.name || 'Gabriel')}</h2>
      <p class="muted">${esc(prof.city || '')}${prof.city && prof.bio ? ' · ' : ''}${esc(prof.bio || '')}</p>
      ${prof.interests ? `<p class="muted">Interesses: ${esc(prof.interests)}</p>` : ''}</div>
      <button class="btn" id="editProfileBtn" type="button">✏️ Editar perfil</button>
    </div>`;
  $('#editProfileBtn').addEventListener('click', showProfileForm);
  // Categorias que você segue (categoria principal do projeto)
  const followedCats = state.followedCategories || [];
  $('#categoryFollow').innerHTML = MAIN_CATEGORIES.map(c => {
    const on = followedCats.includes(c);
    return `<button class="btn ${on ? 'active' : ''}" data-cat="${esc(c)}" type="button">${on ? '✅ ' : '＋ '}${esc(c)}</button>`;
  }).join('');
  $$('#categoryFollow [data-cat]').forEach(b => b.addEventListener('click', () => { toggleFollowCategory(b.dataset.cat); renderAll(); }));
  // Conquistas (só atividade real — ver computeAchievements)
  $('#achievements').innerHTML = computeAchievements().map(a => `<div class="achievement ${a.earned ? 'earned' : 'locked'}">
      <span class="ach-icon">${a.earned ? '🏆' : '🔒'}</span>
      <div><b>${esc(a.title)}</b><p class="muted">${esc(a.desc)}</p></div>
    </div>`).join('');
  const all = projects();
  const likes = all.reduce((s, p) => s + p.likes, 0);
  const comments = all.reduce((s, p) => s + p.comments.length, 0);
  const photos = all.reduce((s, p) => s + p.gallery.length + p.diary.filter(d => d.photo).length, 0);
  $('#stats').innerHTML = [
    [all.length, 'projetos'], [all.filter(p => p.status === 'Concluído').length, 'concluídos'],
    [likes, 'curtidas'], [comments, 'comentários'],
    [all.filter(p => p.followed).length, 'seguindo'], [photos, 'fotos na galeria']
  ].map(([n, l]) => `<div class="stat"><b>${n}</b>${l}</div>`).join('');
  const saved = all.filter(p => isSaved(p) && isVisibleToMe(p));
  $('#savedList').innerHTML = saved.map(cardHtml).join('') || '<p class="muted">Nenhum projeto salvo ainda. Abra um projeto e toque em "Salvar".</p>';
  bindCards($('#savedList'));
  const foll = all.filter(p => p.followed);
  $('#followedList').innerHTML = foll.map(cardHtml).join('') || '<p class="muted">Você ainda não segue nenhum projeto.</p>';
  bindCards($('#followedList'));
  $('#myProjects').innerHTML = all.filter(isMine).map(cardHtml).join('') || '<p class="muted">Você ainda não criou nenhum projeto.</p>';
  bindCards($('#myProjects'));
}

// ---- editar perfil ----
let pendingProfilePhoto = '';
function showProfileForm() {
  const prof = state.profile || freshProfile();
  pendingProfilePhoto = prof.photo || '';
  $('#pfName').value = prof.name || '';
  $('#pfCity').value = prof.city || '';
  $('#pfBio').value = prof.bio || '';
  $('#pfInterests').value = prof.interests || '';
  const pv = $('#profilePhotoPreview');
  if (pendingProfilePhoto) { pv.innerHTML = `<img src="${pendingProfilePhoto}" alt="Foto de perfil atual"> <button type="button" class="btn small" id="removeProfilePhoto">Remover foto</button>`; pv.classList.remove('hidden'); bindRemoveProfilePhoto(); }
  else { pv.classList.add('hidden'); pv.innerHTML = ''; }
  $('#profileFormCard').classList.remove('hidden');
  $('#profileFormCard').scrollIntoView({ behavior: 'smooth', block: 'start' });
}
function bindRemoveProfilePhoto() {
  const b = $('#removeProfilePhoto');
  if (b) b.addEventListener('click', () => { pendingProfilePhoto = ''; const pf = $('#pfPhoto'); if (pf) pf.value = ''; const pv = $('#profilePhotoPreview'); pv.classList.add('hidden'); pv.innerHTML = ''; });
}
// Foto de perfil: mesmo padrão das outras fotos — clicar para escolher ou
// arrastar e soltar; só a prévia, a foto entra ao clicar em "Salvar perfil".
function stageProfilePhoto(file) {
  const input = $('#pfPhoto');
  if (!input) return false;
  if (!isImageFile(file)) { showDropError($('#profilePhotoDropError'), 'Só dá para enviar fotos (imagem). Esse arquivo não é uma imagem.'); return false; }
  clearDropError($('#profilePhotoDropError'));
  stageFileIntoInput(input, file);
  readFile(file, src => {
    pendingProfilePhoto = src;
    const pv = $('#profilePhotoPreview');
    if (pv) { pv.innerHTML = `<img src="${src}" alt="Pré-visualização da foto de perfil"> <button type="button" class="btn small" id="removeProfilePhoto">Remover foto</button>`; pv.classList.remove('hidden'); bindRemoveProfilePhoto(); }
  });
  return true;
}

// ---- detalhe do projeto ----
let detailId = null;
function openDetail(id) {
  detailId = id; showTab('detail'); renderDetail();
}
function renderDetail() {
  const p = byId(detailId); if (!p) { showTab('home'); return; }
  const g = p.inGame;
  $('#detailContent').innerHTML = `
    <div class="card">
      ${coverHtml(p)}
      <h1>${esc(p.name)}</h1>
      <div><span class="chip">${esc(p.category)}</span>${p.subcategory ? `<span class="chip">${esc(p.subcategory)}</span>` : ''}<span class="chip grey">${esc(p.status)}</span>${p.pinned ? '<span class="chip gold">📌 Fixado</span>' : ''}${isCoverOfWeek(p) ? '<span class="chip gold">📰 Capa da semana</span>' : ''}</div>
      <p>${esc(p.description)}</p>
      ${progressHtml(p)}
      ${p.goal ? `<p><b>Objetivo:</b> ${esc(p.goal)}</p>` : ''}
      ${g ? `<h2>Ficha do carro no jogo</h2>
        <p><b>Jogo:</b> ${esc(g.game)}<br><b>Carro:</b> ${esc(g.car)}</p>
        ${g.build ? `<p><b>Build / Tunagem:</b> ${esc(g.build)}</p>` : ''}
        ${g.design ? `<p><b>Design / Livery:</b> ${esc(g.design)}</p>` : ''}
        ${g.tuneCode ? `<p><b>Código do tune:</b> ${esc(g.tuneCode)}</p>` : ''}
        ${g.designCode ? `<p><b>Código do design:</b> ${esc(g.designCode)}</p>` : ''}` : ''}
      <div class="row">
        <button class="btn ${p.liked ? 'active' : ''}" id="likeBtn">❤️ Curtir (${p.likes})</button>
        <button class="btn ${p.followed ? 'active' : ''}" id="followBtn">${p.followed ? '✅ Seguindo' : '＋ Seguir projeto'}</button>
        <button class="btn ${isSaved(p) ? 'active' : ''}" id="saveBtn">${isSaved(p) ? '🔖 Salvo' : '🔖 Salvar'}</button>
        <button class="btn" id="pinBtn">${p.pinned ? '📌 Fixado' : '📍 Fixar'}</button>
        <button class="btn" id="editBtn">✏️ Editar</button>
      </div>
      <div class="row" style="margin-top:.6rem">
        <button class="btn ${isCoverOfWeek(p) ? 'active' : ''}" id="coverVoteBtn">${isCoverOfWeek(p) ? '📰 Capa da semana — remover voto' : '📰 Votar capa da semana'}</button>
      </div>
      ${(() => { const w = coverWinnerFor(p.category); return (w && w.id !== p.id) ? `<p class="muted">Você já votou em <b>${esc(w.name)}</b> nesta categoria nesta semana — votar aqui move seu voto para este projeto.</p>` : `<p class="muted">Um voto por categoria por semana. Votar de novo no mesmo projeto remove o voto.</p>`; })()}
    </div>

    <h2>Galeria</h2>
    <div class="gallery" id="gallery">${p.gallery.map((ph, i) => `<figure><img src="${ph.src}" alt="${esc(ph.caption || 'Foto do projeto')}"><figcaption><span>${esc(ph.caption || '')}</span><span class="gallery-actions"><button class="btn small" data-cover-photo="${i}">Usar como capa</button><button class="btn small" data-del-photo="${i}">Excluir</button></span></figcaption></figure>`).join('')}</div>
    <div class="card form dropzone" id="galleryDropzone" style="margin-top:.7rem">
      <label>Adicionar foto à galeria — arraste a foto aqui ou clique para escolher<input type="file" id="galleryFile" accept="image/*"></label>
      <p class="drop-hint">Você pode arrastar uma foto do seu computador para cá, ou clicar para escolher.</p>
      <p class="drop-error hidden" id="galleryDropError"></p>
      <div id="galleryPhotoPreview" class="cover-preview hidden"></div>
      <label>Legenda<input id="galleryCaption" maxlength="120" placeholder="Ex.: traseira depois do ajuste"></label>
      <button class="btn primary" id="addPhotoBtn">Adicionar foto</button>
    </div>

    <h2>Diário <button class="btn small" id="milestonesBtn">Só os marcos</button></h2>
    <div class="diary" id="diary"></div>
    <div class="card form dropzone" id="diaryDropzone">
      <h3>Nova atualização do diário</h3>
      <label>Título *<input id="dTitle" maxlength="120" required></label>
      <label>O que aconteceu?<textarea id="dText" rows="3"></textarea></label>
      <label class="check"><input type="checkbox" id="dMilestone"> É um marco (atualização importante)</label>
      <label>Foto (opcional) — arraste a foto aqui ou clique para escolher<input type="file" id="dPhoto" accept="image/*"></label>
      <p class="drop-hint">Você pode arrastar uma foto do seu computador para cá, ou clicar para escolher.</p>
      <p class="drop-error hidden" id="diaryDropError"></p>
      <div id="diaryPhotoPreview" class="cover-preview hidden"></div>
      <button class="btn primary" id="addDiaryBtn">Publicar atualização</button>
    </div>

    <h2>Comentários (${p.comments.length})</h2>
    <div id="comments">${p.comments.map(c => `<div class="comment"><b>${esc(c.author)}</b> <span class="muted">${esc(c.date)}</span><br>${esc(c.text)} <button class="btn small" data-del-comment="${c.id}">Excluir</button></div>`).join('') || '<p class="muted">Sem comentários ainda.</p>'}</div>
    <div class="card form" style="margin-top:.7rem">
      <label>Comentar<textarea id="commentText" rows="2" placeholder="Escreva um comentário..."></textarea></label>
      <button class="btn primary" id="addCommentBtn">Comentar</button>
    </div>`;

  const refresh = () => { save(state); renderDetail(); renderAll(); };
  let onlyMilestones = false;
  let editingDiaryId = null;
  const drawDiary = () => {
    const list = p.diary.filter(d => !onlyMilestones || d.milestone);
    $('#diary').innerHTML = list.map(d => {
      if (d.id === editingDiaryId) {
        return `<div class="diary-entry ${d.milestone ? 'milestone' : ''}">
          <label>Título<input id="editDiaryTitle" maxlength="120" value="${esc(d.title)}"></label>
          <label>O que aconteceu?<textarea id="editDiaryText" rows="3">${esc(d.text)}</textarea></label>
          <label class="check"><input type="checkbox" id="editDiaryMilestone" ${d.milestone ? 'checked' : ''}> É um marco (atualização importante)</label>
          <div class="row"><button class="btn primary" data-save-diary="${d.id}">Salvar</button><button class="btn" data-cancel-diary>Cancelar</button></div>
          ${d.photo ? `<img src="${d.photo}" alt="Foto da atualização ${esc(d.title)}">` : ''}</div>`;
      }
      return `<div class="diary-entry ${d.milestone ? 'milestone' : ''}">
      <b>${esc(d.title)}</b> ${d.milestone ? '<span class="chip gold">⭐ Marco</span>' : ''} <span class="muted">${esc(d.date)}</span>
      <button class="btn small" data-edit-diary="${d.id}">Editar</button>
      <p>${esc(d.text)}</p>${d.photo ? `<img src="${d.photo}" alt="Foto da atualização ${esc(d.title)}">` : ''}</div>`;
    }).join('') || '<p class="muted">Nenhuma atualização aqui.</p>';
    $$('#diary [data-edit-diary]').forEach(b => b.addEventListener('click', () => { editingDiaryId = b.dataset.editDiary; drawDiary(); }));
    $$('#diary [data-cancel-diary]').forEach(b => b.addEventListener('click', () => { editingDiaryId = null; drawDiary(); }));
    $$('#diary [data-save-diary]').forEach(b => b.addEventListener('click', () => {
      const d = p.diary.find(x => x.id === b.dataset.saveDiary); if (!d) return;
      const title = $('#editDiaryTitle').value.trim(); if (!title) return alert('Dê um título para a atualização.');
      d.title = title; d.text = $('#editDiaryText').value.trim(); d.milestone = $('#editDiaryMilestone').checked;
      editingDiaryId = null; refresh();
    }));
  };
  drawDiary();
  $('#milestonesBtn').addEventListener('click', () => { onlyMilestones = !onlyMilestones; $('#milestonesBtn').textContent = onlyMilestones ? 'Mostrar todas' : 'Só os marcos'; drawDiary(); });
  $('#likeBtn').addEventListener('click', () => { p.liked = !p.liked; p.likes += p.liked ? 1 : -1; refresh(); });
  $('#coverVoteBtn').addEventListener('click', () => { toggleCoverVote(p); refresh(); });
  $('#followBtn').addEventListener('click', () => { p.followed = !p.followed; if (p.followed) earnAchievement('firstFollow'); refresh(); });
  $('#saveBtn').addEventListener('click', () => { toggleSave(p); refresh(); });
  $('#pinBtn').addEventListener('click', () => { p.pinned = !p.pinned; refresh(); });
  $('#editBtn').addEventListener('click', () => startEdit(p));
  $$('#gallery [data-del-photo]').forEach(b => b.addEventListener('click', () => { p.gallery.splice(+b.dataset.delPhoto, 1); refresh(); }));
  $$('#gallery [data-cover-photo]').forEach(b => b.addEventListener('click', () => { p.cover = p.gallery[+b.dataset.coverPhoto].src; refresh(); }));
  $$('#comments [data-del-comment]').forEach(b => b.addEventListener('click', () => { p.comments = p.comments.filter(c => c.id !== b.dataset.delComment); refresh(); }));
  attachDropZone($('#galleryDropzone'), stageGalleryFile, $('#galleryDropError'));
  attachDropZone($('#diaryDropzone'), stageDiaryFile, $('#diaryDropError'));

  $('#addPhotoBtn').addEventListener('click', () => {
    const f = $('#galleryFile').files[0]; if (!f) return alert('Escolha uma foto primeiro.');
    readFile(f, src => { p.gallery.push({ src, caption: $('#galleryCaption').value.trim() }); earnAchievement('firstPhoto'); refresh(); });
  });
  $('#addDiaryBtn').addEventListener('click', () => {
    const title = $('#dTitle').value.trim(); if (!title) return alert('Dê um título para a atualização.');
    const entry = { id: uid(), title, text: $('#dText').value.trim(), date: today(), milestone: $('#dMilestone').checked, photo: '' };
    const f = $('#dPhoto').files[0];
    const done = () => { p.diary.unshift(entry); (state.seenUpdateIds = state.seenUpdateIds || []).push(entry.id); earnAchievement('firstDiary'); if (entry.photo) earnAchievement('firstPhoto'); refresh(); };
    if (f) readFile(f, src => { entry.photo = src; done(); }); else done();
  });
  $('#addCommentBtn').addEventListener('click', () => {
    const text = $('#commentText').value.trim(); if (!text) return;
    p.comments.push({ id: uid(), author: displayName(), text, date: today() }); refresh();
  });
}
function readFile(file, cb) {
  const r = new FileReader(); r.onload = () => cb(r.result); r.readAsDataURL(file);
}

// ---- arrastar e soltar fotos (drag-and-drop) ----
// Funciona junto com clicar para escolher: soltar um arquivo só preenche
// o mesmo campo que o clique preencheria, sem mudar o fluxo de salvar.
function isImageFile(f) { return !!(f && f.type && f.type.indexOf('image/') === 0); }
function stageFileIntoInput(input, file) {
  const dt = new DataTransfer();
  dt.items.add(file);
  input.files = dt.files;
}
function showDropError(el, msg) { if (!el) return; el.textContent = msg; el.classList.remove('hidden'); }
function clearDropError(el) { if (!el) return; el.textContent = ''; el.classList.add('hidden'); }
function attachDropZone(el, onFile, errorEl) {
  if (!el) return;
  el.addEventListener('dragenter', e => { e.preventDefault(); el.classList.add('drag-over'); });
  el.addEventListener('dragover', e => { e.preventDefault(); el.classList.add('drag-over'); });
  el.addEventListener('dragleave', e => { if (!el.contains(e.relatedTarget)) el.classList.remove('drag-over'); });
  el.addEventListener('drop', e => {
    e.preventDefault(); e.stopPropagation();
    el.classList.remove('drag-over');
    const file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
    if (!file) return;
    if (!isImageFile(file)) { showDropError(errorEl, 'Só dá para enviar fotos (imagem). Esse arquivo não é uma imagem.'); return; }
    clearDropError(errorEl);
    onFile(file);
  });
}
// Foto de capa (aba Criar/Editar): usa a mesma pré-visualização do clique.
function handleCoverFile(file) {
  if (!isImageFile(file)) { showDropError($('#coverDropError'), 'Só dá para enviar fotos (imagem). Esse arquivo não é uma imagem.'); return; }
  clearDropError($('#coverDropError'));
  const input = $('#fCover');
  if (input) stageFileIntoInput(input, file);
  readFile(file, src => {
    pendingCover = src;
    $('#coverPreview').innerHTML = `<img src="${src}" alt="Pré-visualização da capa"> <button type="button" class="btn small" id="removeCover">Remover foto</button>`;
    $('#coverPreview').classList.remove('hidden');
    $('#removeCover').addEventListener('click', () => { pendingCover = ''; $('#fCover').value = ''; $('#coverPreview').classList.add('hidden'); $('#coverPreview').innerHTML = ''; });
  });
}
// Galeria do projeto (página do projeto): soltar preenche o campo e mostra
// a prévia; a foto só entra na galeria ao clicar em "Adicionar foto".
function stageGalleryFile(file) {
  const input = $('#galleryFile');
  if (!input) return false;
  if (!isImageFile(file)) { showDropError($('#galleryDropError'), 'Só dá para enviar fotos (imagem). Esse arquivo não é uma imagem.'); return false; }
  clearDropError($('#galleryDropError'));
  stageFileIntoInput(input, file);
  readFile(file, src => {
    const pv = $('#galleryPhotoPreview');
    if (pv) { pv.innerHTML = `<img src="${src}" alt="Pré-visualização da foto da galeria">`; pv.classList.remove('hidden'); }
  });
  return true;
}
// Foto da atualização do diário: igual à galeria, entra ao clicar em "Publicar atualização".
function stageDiaryFile(file) {
  const input = $('#dPhoto');
  if (!input) return false;
  if (!isImageFile(file)) { showDropError($('#diaryDropError'), 'Só dá para enviar fotos (imagem). Esse arquivo não é uma imagem.'); return false; }
  clearDropError($('#diaryDropError'));
  stageFileIntoInput(input, file);
  readFile(file, src => {
    const pv = $('#diaryPhotoPreview');
    if (pv) { pv.innerHTML = `<img src="${src}" alt="Pré-visualização da foto do diário">`; pv.classList.remove('hidden'); }
  });
  return true;
}
// Campo de foto ativo na página: capa (aba Criar), galeria (página do
// projeto) ou foto de perfil (aba Perfil, com o formulário aberto).
function activePhotoTarget() {
  if (detailId && !$('#detail').classList.contains('hidden')) return { kind: 'gallery', label: ' — ela vai para a galeria do projeto' };
  if (currentTab === 'create') return { kind: 'cover', label: ' — ela vai para a foto de capa' };
  if (currentTab === 'profile') return { kind: 'profile', label: ' — ela vai para a sua foto de perfil' };
  return null;
}
// Soltar em qualquer outro lugar da página: mostra o overlay e a foto vai
// para o campo de foto ativo. O navegador nunca abre o arquivo solto.
let dragDepth = 0;
window.addEventListener('dragenter', e => {
  if (!e.dataTransfer || !Array.from(e.dataTransfer.types || []).includes('Files')) return;
  e.preventDefault();
  dragDepth++;
  const t = activePhotoTarget();
  if (t) { $('#dropOverlayTarget').textContent = t.label; $('#dropOverlay').classList.remove('hidden'); }
});
window.addEventListener('dragover', e => { e.preventDefault(); });
window.addEventListener('dragleave', e => {
  dragDepth = Math.max(0, dragDepth - 1);
  if (dragDepth === 0) $('#dropOverlay').classList.add('hidden');
});
window.addEventListener('dragend', () => { dragDepth = 0; $('#dropOverlay').classList.add('hidden'); });
window.addEventListener('drop', e => {
  e.preventDefault();
  dragDepth = 0;
  $('#dropOverlay').classList.add('hidden');
  const file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
  if (!file) return;
  const t = activePhotoTarget();
  if (!t) return;
  if (t.kind === 'cover') handleCoverFile(file);
  else if (t.kind === 'gallery') stageGalleryFile(file);
  else if (t.kind === 'profile') { showProfileForm(); stageProfilePhoto(file); }
});

// ---- criar / editar ----
let pendingCover = '';
function subcategoryValue() {
  return $('#fSubcategory').value === 'Outro' ? $('#fCustomSub').value.trim() : $('#fSubcategory').value;
}
function toggleInGame() { $('#inGameFields').classList.toggle('hidden', $('#fCategory').value !== 'Carros em jogos'); }
function toggleCustomSub() {
  const show = $('#fSubcategory').value === 'Outro';
  $('#customSubWrap').classList.toggle('hidden', !show);
  $('#fCustomSub').required = show;
}
$('#fProgress').addEventListener('input', () => { $('#fProgressLabel').textContent = $('#fProgress').value + '%'; });
$('#fCategory').addEventListener('change', toggleInGame);
$('#fSubcategory').addEventListener('change', toggleCustomSub);
$('#fCover').addEventListener('change', e => {
  const f = e.target.files[0]; if (!f) return;
  handleCoverFile(f);
});
attachDropZone($('#coverDropzone'), handleCoverFile, $('#coverDropError'));

$('#projectForm').addEventListener('submit', e => {
  e.preventDefault();
  const isGame = $('#fCategory').value === 'Carros em jogos';
  if (isGame && (!$('#fGame').value.trim() || !$('#fCar').value.trim())) return alert('Para Carros em jogos, preencha o jogo e o carro.');
  const editId = $('#editId').value;
  const data = {
    name: $('#fName').value.trim(), category: $('#fCategory').value, subcategory: subcategoryValue(),
    description: $('#fDesc').value.trim(), goal: $('#fGoal').value.trim(), status: $('#fStatus').value,
    progress: parseInt($('#fProgress').value, 10) || 0,
    cover: pendingCover, visibility: $('#fVisibility').value === 'public' ? 'public' : 'private', ownerId: currentUser ? currentUser.uid : (editId && byId(editId) ? byId(editId).ownerId || 'local' : 'local'),
    inGame: isGame ? { game: $('#fGame').value.trim(), car: $('#fCar').value.trim(), build: $('#fBuild').value.trim(), design: $('#fDesign').value.trim(), tuneCode: $('#fTuneCode').value.trim(), designCode: $('#fDesignCode').value.trim() } : null
  };
  if (editId) {
    Object.assign(byId(editId), data);
  } else {
    state.projects.unshift({ id: uid(), ...data, pinned: false, liked: false, likes: 0, followed: false, gallery: [], comments: [], diary: [], createdAt: today() });
    earnAchievement('firstProject');
    if (data.cover) earnAchievement('firstPhoto');
  }
  save(state); resetForm(); showTab('projects');
});
function startEdit(p) {
  $('#editId').value = p.id; $('#formTitle').textContent = 'Editar projeto'; $('#submitBtn').textContent = 'Salvar alterações';
  $('#cancelEditBtn').hidden = false;
  $('#fName').value = p.name; $('#fCategory').value = p.category; $('#fDesc').value = p.description;
  $('#fGoal').value = p.goal || ''; $('#fStatus').value = p.status;
  $('#fProgress').value = typeof p.progress === 'number' ? p.progress : 0;
  const vis = $('#fVisibility'); if (vis) vis.value = p.visibility === 'public' ? 'public' : 'private';
  $('#fProgressLabel').textContent = $('#fProgress').value + '%';
  const known = ['JDM', 'Stance', 'Drift', 'Drag', 'Rally', 'Track / Time Attack', 'Restomod', 'Clássico', 'Off-road'];
  if (p.subcategory && !known.includes(p.subcategory)) { $('#fSubcategory').value = 'Outro'; $('#fCustomSub').value = p.subcategory; }
  else $('#fSubcategory').value = p.subcategory || '';
  pendingCover = p.cover || '';
  if (pendingCover) { $('#coverPreview').innerHTML = `<img src="${pendingCover}" alt="Capa atual">`; $('#coverPreview').classList.remove('hidden'); }
  if (p.inGame) { $('#fGame').value = p.inGame.game; $('#fCar').value = p.inGame.car; $('#fBuild').value = p.inGame.build || ''; $('#fDesign').value = p.inGame.design || ''; $('#fTuneCode').value = p.inGame.tuneCode || ''; $('#fDesignCode').value = p.inGame.designCode || ''; }
  toggleInGame(); toggleCustomSub(); showTab('create');
}
function resetForm() {
  $('#projectForm').reset(); $('#editId').value = ''; $('#formTitle').textContent = 'Criar projeto';
  $('#submitBtn').textContent = 'Criar projeto'; $('#cancelEditBtn').hidden = true;
  pendingCover = ''; $('#coverPreview').classList.add('hidden'); $('#coverPreview').innerHTML = '';
  $('#fProgressLabel').textContent = '0%';
  toggleInGame(); toggleCustomSub();
}
$('#cancelEditBtn').addEventListener('click', resetForm);

// ---- editar perfil: formulário (HTML estático na aba Perfil) ----
$('#profileForm').addEventListener('submit', e => {
  e.preventDefault();
  const name = $('#pfName').value.trim();
  if (!name) return alert('Dê um nome para o seu perfil.');
  state.profile = Object.assign(freshProfile(), state.profile || {}, {
    name, city: $('#pfCity').value.trim(), bio: $('#pfBio').value.trim(),
    interests: $('#pfInterests').value.trim(), photo: pendingProfilePhoto || ''
  });
  save(state);
  $('#profileFormCard').classList.add('hidden');
  renderAll();
});
$('#cancelProfileBtn').addEventListener('click', () => { pendingProfilePhoto = ''; $('#profileFormCard').classList.add('hidden'); });
$('#pfPhoto').addEventListener('change', e => {
  const f = e.target.files[0]; if (!f) return;
  stageProfilePhoto(f);
});
attachDropZone($('#profilePhotoDropzone'), stageProfilePhoto, $('#profilePhotoDropError'));

// ---- render geral ----
function renderAll() {
  renderFeed(); renderProjects(); renderExplore(); renderNotices(); renderProfile();
  updateNoticesBadge();
  if (detailId) renderDetail();
}
toggleInGame(); toggleCustomSub(); initFirebase(); renderAuth();
closeCoverWeekIfNeeded(); // semana virou? vencedores antigos vão para o histórico
renderAll();
