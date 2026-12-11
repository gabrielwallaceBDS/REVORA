// REVORA — web standalone (sem Flutter, sem backend)
// Dados salvos em localStorage, chave revora_web_v1.
const KEY = 'revora_web_v1';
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
      cover: 'https://images.unsplash.com/photo-1502877338535-766e1452684a?w=1200&q=80&auto=format&fit=crop', pinned: true, liked: false, likes: 12, followed: true,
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
      cover: 'https://images.unsplash.com/photo-1552519507-da3b142c6e3d?w=1200&q=80&auto=format&fit=crop', pinned: false, liked: false, likes: 23, followed: false,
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

let state = null;
state = load();
function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const d = JSON.parse(raw);
      if (Array.isArray(d.projects) && d.projects.length > 0) {
        // migração: projetos salvos antes do progresso ganham progress 0
        d.projects.forEach(p => { if (typeof p.progress !== 'number') p.progress = 0; });
        // migração: votos da capa da semana (um por categoria, por semana)
        if (!d.coverVotes || typeof d.coverVotes !== 'object') d.coverVotes = freshCoverVotes();
        if (d.coverVotes.week !== weekKey()) d.coverVotes = freshCoverVotes();
        if (!d.coverVotes.votes || typeof d.coverVotes.votes !== 'object') d.coverVotes.votes = {};
        // migração: avisos já lidos (ids de atualizações do diário)
        if (!Array.isArray(d.seenUpdateIds)) d.seenUpdateIds = [];
        return d;
      }
      // estado salvo vazio (ex.: salvo sem projetos): não devolve feed vazio,
      // cai para o re-seed abaixo com os 2 projetos de exemplo.
    }
  } catch (e) { /* dados corrompidos: recomeça com os exemplos */ }
  const d = { projects: seed(), coverVotes: freshCoverVotes(), seenUpdateIds: [] };
  save(d); return d;
}
function save(d) { state = d; try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) { alert('Não consegui salvar (localStorage cheio ou bloqueado).'); } }
const projects = () => state.projects;
const byId = id => projects().find(p => p.id === id);

// ---- Revista / Capa da semana ----
// Um voto por categoria por semana. Votar em outro projeto da mesma categoria
// move o voto; votar de novo no mesmo projeto remove o voto.
function coverVoteFor(category) {
  if (!state.coverVotes || state.coverVotes.week !== weekKey()) state.coverVotes = freshCoverVotes();
  return state.coverVotes.votes[category] || null;
}
function isCoverOfWeek(p) { return coverVoteFor(p.category) === p.id; }
function toggleCoverVote(p) {
  if (!state.coverVotes || state.coverVotes.week !== weekKey()) state.coverVotes = freshCoverVotes();
  if (state.coverVotes.votes[p.category] === p.id) delete state.coverVotes.votes[p.category];
  else state.coverVotes.votes[p.category] = p.id;
  save(state);
}
function coverWinnerFor(category) {
  const id = coverVoteFor(category);
  return id ? byId(id) || null : null;
}

// ---- Avisos ----
// Não lidas = atualizações do diário de projetos seguidos cujo id ainda não
// foi marcado como visto. Abrir a aba Avisos marca todas as atuais como lidas.
function followedDiaryUpdates() {
  const updates = [];
  projects().filter(p => p.followed).forEach(p => p.diary.forEach(d => updates.push({ p, d })));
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
  state = { projects: seed(), coverVotes: freshCoverVotes(), seenUpdateIds: [] };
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
      <h3>${esc(p.name)} ${p.pinned ? '<span class="chip gold">📌 Fixado</span>' : ''} ${isCoverOfWeek(p) ? '<span class="chip gold">📰 Capa da semana</span>' : ''}</h3>
      <div><span class="chip">${esc(p.category)}</span>${p.subcategory ? `<span class="chip">${esc(p.subcategory)}</span>` : ''}<span class="chip grey">${esc(p.status)}</span></div>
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
  const categories = ['Automotivo', 'Carros em jogos', 'Outra'];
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
  const list = [...projects()].sort((a, b) => (b.pinned - a.pinned) || (b.createdAt < a.createdAt ? -1 : 1));
  $('#feed').innerHTML = list.map(cardHtml).join('') || '<p class="muted">Nenhum projeto ainda. Crie o primeiro na aba Criar.</p>';
  bindCards($('#feed'));
  renderCoverOfWeek();
  renderLatestUpdates();
}
function renderLatestUpdates() {
  const updates = [];
  projects().forEach(p => p.diary.forEach(d => updates.push({ p, d })));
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
  const list = [...projects()].sort((a, b) => b.createdAt < a.createdAt ? -1 : 1);
  $('#projectList').innerHTML = list.map(cardHtml).join('');
  bindCards($('#projectList'));
}

// ---- explorar ----
function renderExplore() {
  const q = ($('#q').value || '').toLowerCase();
  const cat = $('#filterCategory').value, sub = $('#filterSub').value, st = $('#filterStatus').value;
  const foll = $('#filterFollowed').checked, miles = $('#filterMilestones').checked;
  const list = projects().filter(p => {
    if (cat && p.category !== cat) return false;
    if (sub && p.subcategory !== sub) return false;
    if (st && p.status !== st) return false;
    if (foll && !p.followed) return false;
    if (miles && !p.diary.some(d => d.milestone)) return false;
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
['q', 'filterCategory', 'filterSub', 'filterStatus', 'filterFollowed', 'filterMilestones', 'sortBy'].forEach(id => {
  $('#' + id).addEventListener('input', renderExplore);
  $('#' + id).addEventListener('change', renderExplore);
});

// ---- perfil ----
function renderProfile() {
  const all = projects();
  const likes = all.reduce((s, p) => s + p.likes, 0);
  const comments = all.reduce((s, p) => s + p.comments.length, 0);
  const photos = all.reduce((s, p) => s + p.gallery.length + p.diary.filter(d => d.photo).length, 0);
  $('#stats').innerHTML = [
    [all.length, 'projetos'], [all.filter(p => p.status === 'Concluído').length, 'concluídos'],
    [likes, 'curtidas'], [comments, 'comentários'],
    [all.filter(p => p.followed).length, 'seguindo'], [photos, 'fotos na galeria']
  ].map(([n, l]) => `<div class="stat"><b>${n}</b>${l}</div>`).join('');
  const foll = all.filter(p => p.followed);
  $('#followedList').innerHTML = foll.map(cardHtml).join('') || '<p class="muted">Você ainda não segue nenhum projeto.</p>';
  bindCards($('#followedList'));
  $('#myProjects').innerHTML = all.map(cardHtml).join('');
  bindCards($('#myProjects'));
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
      <label>Comentar como Gabriel<textarea id="commentText" rows="2" placeholder="Escreva um comentário..."></textarea></label>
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
  $('#followBtn').addEventListener('click', () => { p.followed = !p.followed; refresh(); });
  $('#pinBtn').addEventListener('click', () => { p.pinned = !p.pinned; refresh(); });
  $('#editBtn').addEventListener('click', () => startEdit(p));
  $$('#gallery [data-del-photo]').forEach(b => b.addEventListener('click', () => { p.gallery.splice(+b.dataset.delPhoto, 1); refresh(); }));
  $$('#gallery [data-cover-photo]').forEach(b => b.addEventListener('click', () => { p.cover = p.gallery[+b.dataset.coverPhoto].src; refresh(); }));
  $$('#comments [data-del-comment]').forEach(b => b.addEventListener('click', () => { p.comments = p.comments.filter(c => c.id !== b.dataset.delComment); refresh(); }));
  attachDropZone($('#galleryDropzone'), stageGalleryFile, $('#galleryDropError'));
  attachDropZone($('#diaryDropzone'), stageDiaryFile, $('#diaryDropError'));

  $('#addPhotoBtn').addEventListener('click', () => {
    const f = $('#galleryFile').files[0]; if (!f) return alert('Escolha uma foto primeiro.');
    readFile(f, src => { p.gallery.push({ src, caption: $('#galleryCaption').value.trim() }); refresh(); });
  });
  $('#addDiaryBtn').addEventListener('click', () => {
    const title = $('#dTitle').value.trim(); if (!title) return alert('Dê um título para a atualização.');
    const entry = { id: uid(), title, text: $('#dText').value.trim(), date: today(), milestone: $('#dMilestone').checked, photo: '' };
    const f = $('#dPhoto').files[0];
    const done = () => { p.diary.unshift(entry); (state.seenUpdateIds = state.seenUpdateIds || []).push(entry.id); refresh(); };
    if (f) readFile(f, src => { entry.photo = src; done(); }); else done();
  });
  $('#addCommentBtn').addEventListener('click', () => {
    const text = $('#commentText').value.trim(); if (!text) return;
    p.comments.push({ id: uid(), author: 'Gabriel', text, date: today() }); refresh();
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
// Campo de foto ativo na página: capa (aba Criar) ou galeria (página do projeto).
function activePhotoTarget() {
  if (detailId && !$('#detail').classList.contains('hidden')) return { kind: 'gallery', label: ' — ela vai para a galeria do projeto' };
  if (currentTab === 'create') return { kind: 'cover', label: ' — ela vai para a foto de capa' };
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
    cover: pendingCover,
    inGame: isGame ? { game: $('#fGame').value.trim(), car: $('#fCar').value.trim(), build: $('#fBuild').value.trim(), design: $('#fDesign').value.trim(), tuneCode: $('#fTuneCode').value.trim(), designCode: $('#fDesignCode').value.trim() } : null
  };
  if (editId) {
    Object.assign(byId(editId), data);
  } else {
    state.projects.unshift({ id: uid(), ...data, pinned: false, liked: false, likes: 0, followed: false, gallery: [], comments: [], diary: [], createdAt: today() });
  }
  save(state); resetForm(); showTab('projects');
});
function startEdit(p) {
  $('#editId').value = p.id; $('#formTitle').textContent = 'Editar projeto'; $('#submitBtn').textContent = 'Salvar alterações';
  $('#cancelEditBtn').hidden = false;
  $('#fName').value = p.name; $('#fCategory').value = p.category; $('#fDesc').value = p.description;
  $('#fGoal').value = p.goal || ''; $('#fStatus').value = p.status;
  $('#fProgress').value = typeof p.progress === 'number' ? p.progress : 0;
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

// ---- render geral ----
function renderAll() {
  renderFeed(); renderProjects(); renderExplore(); renderNotices(); renderProfile();
  updateNoticesBadge();
  if (detailId) renderDetail();
}
toggleInGame(); toggleCustomSub(); renderAll();
