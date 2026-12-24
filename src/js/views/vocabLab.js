// OpenQuiz Lab — Multi-mode Vocabulary, Phrasal Verb, Collocation, Word Family & Confusable Pairs Trainer
import { getState, getAllCards, gradeCardSRS, addCustomCard, awardXP } from '../store.js';
import { esc, norm, shuffle, speakText, toast, openModal } from '../utils.js';

let categoryFilter = 'all'; // 'all' | 'vocab' | 'phrasal_verb' | 'collocation' | 'word_family' | 'word_form' | 'confusable'
let sourceFilter = 'all';
let mode = 'mix'; // 'mix' | 'flip' | 'openquiz' | 'pv_prep' | 'colloc_type' | 'wf_family' | 'match' | 'quiz'
let dueOnly = false;
let searchText = '';

let deckIdx = 0;
let isFlipped = false;
let answered = null;
let wfResult = null;
let mixResolvedMode = null;

// Match game state
let matchRound = null; // { pairs, left, right, selLeft, selRight, matchedIds, wrongFlash }

export function configureVocabLab(opts = {}) {
  if (opts.mode) mode = opts.mode;
  if (opts.category) categoryFilter = opts.category;
  if (opts.sourceId) sourceFilter = opts.sourceId;
  if (opts.dueOnly !== undefined) dueOnly = opts.dueOnly;
  deckIdx = 0; isFlipped = false; answered = null; wfResult = null; mixResolvedMode = null; matchRound = null;
}

function getDeckCards(st = getState()) {
  const now = Date.now();
  let cards = getAllCards(st);

  if (sourceFilter !== 'all') cards = cards.filter(c => c.sourceId === sourceFilter);
  if (categoryFilter !== 'all') cards = cards.filter(c => c.kind === categoryFilter);
  if (dueOnly) {
    cards = cards.filter(c => (st.srsDue?.[c.id] && st.srsDue[c.id] <= now) || st.srsStatus?.[c.id] === 'review');
  }

  // Filter compatible cards when user picks a specialized single mode
  if (mode === 'pv_prep') cards = cards.filter(c => c.kind === 'phrasal_verb' && c.base && c.particle);
  else if (mode === 'colloc_type') cards = cards.filter(c => c.kind === 'collocation');
  else if (mode === 'wf_family') cards = cards.filter(c => c.kind === 'word_family');
  else if (mode === 'match') cards = cards.filter(c => c.kind === 'confusable');

  return cards;
}

function pickModeForCard(card) {
  if (mode !== 'mix') return mode;
  if (card.kind === 'phrasal_verb' && card.base && card.particle) return Math.random() < 0.6 ? 'pv_prep' : 'openquiz';
  if (card.kind === 'collocation') return Math.random() < 0.6 ? 'colloc_type' : 'quiz';
  if (card.kind === 'word_family') return 'wf_family';
  if (card.kind === 'confusable') return 'match';
  const r = Math.random();
  return r < 0.36 ? 'flip' : r < 0.7 ? 'openquiz' : 'quiz';
}

export function renderVocabLabView(root) {
  const st = getState();
  const allCards = getAllCards(st);
  const deck = getDeckCards(st);
  const knownCount = Object.values(st.srsStatus || {}).filter(v => v === 'known').length;
  const dueCount = allCards.filter(c => (st.srsDue?.[c.id] && st.srsDue[c.id] <= Date.now()) || st.srsStatus?.[c.id] === 'review').length;

  root.innerHTML = `
    <div class="stack">
      <div class="section-head">
        <div>
          <h1>Kho từ · OpenQuiz Lab</h1>
          <p>Đã thuộc vững <strong class="success-text">${knownCount}</strong>/${allCards.length} thẻ · Đến hạn SRS: <strong class="gold-text">${dueCount}</strong></p>
        </div>
        <div class="row-wrap">
          <button class="btn btn-outline btn-sm" id="vl-due-toggle" style="${dueOnly ? 'background:var(--gold-soft);border-color:var(--gold);color:var(--gold);' : ''}">
            <i data-lucide="clock"></i> ${dueOnly ? 'Đang lọc: Đến hạn' : 'Chỉ thẻ đến hạn'}
          </button>
          <button class="btn btn-primary btn-sm" id="vl-add-btn"><i data-lucide="plus"></i> Thêm thẻ mới</button>
        </div>
      </div>

      <!-- Category Filter Pills -->
      <div class="pill-tabs" id="vl-cats">
        ${[
          ['all', 'Tất cả'],
          ['vocab', 'Từ vựng'],
          ['phrasal_verb', 'Phrasal Verb'],
          ['collocation', 'Collocation'],
          ['word_family', 'Họ từ (Family)'],
          ['word_form', 'Word Form'],
          ['confusable', 'Từ dễ nhầm']
        ].map(([id, label]) => `<button class="pill-tab ${categoryFilter === id ? 'active' : ''}" data-cat="${id}">${label}</button>`).join('')}
      </div>

      <!-- Learning Mode Switcher -->
      <div class="card compact row-between" style="gap:10px;">
        <div class="pill-tabs" id="vl-modes" style="padding-bottom:0;">
          ${[
            ['mix', '🔀 Trộn thông minh'],
            ['flip', '🃏 Lật thẻ + IPA'],
            ['openquiz', '⌨️ OpenQuiz Gõ'],
            ['pv_prep', '🧩 PV thiếu giới từ'],
            ['colloc_type', '💬 Collocation ngữ cảnh'],
            ['wf_family', '🌳 Điền họ Word Family'],
            ['match', '🔗 Ghép cặp dễ nhầm'],
            ['quiz', '✅ Trắc nghiệm']
          ].map(([id, label]) => `<button class="pill-tab ${mode === id ? 'active' : ''}" data-mode="${id}">${label}</button>`).join('')}
        </div>
      </div>

      <!-- Interactive Stage -->
      <div id="vl-stage" style="max-width:740px;width:100%;margin:0 auto;"></div>

      <!-- Searchable Table -->
      <div class="card stack-sm">
        <div class="row-between">
          <h3 style="margin:0;font-family:var(--font-serif);font-size:16.5px;">Tra cứu nhanh (${deck.length} thẻ)</h3>
          <input class="input" id="vl-search" value="${esc(searchText)}" placeholder="Tìm từ, nghĩa, collocation..." style="max-width:260px;padding:7px 11px;font-size:13px;" />
        </div>
        <div id="vl-table" class="grid-3" style="max-height:320px;overflow-y:auto;padding-right:4px;"></div>
      </div>
    </div>
  `;

  root.querySelector('#vl-due-toggle').onclick = () => {
    dueOnly = !dueOnly; deckIdx = 0; answered = null; wfResult = null;
    renderVocabLabView(root);
  };
  root.querySelector('#vl-add-btn').onclick = () => openAddCardModal(() => renderVocabLabView(root));

  root.querySelectorAll('[data-cat]').forEach(b => {
    b.onclick = () => {
      categoryFilter = b.dataset.cat;
      sourceFilter = 'all';
      deckIdx = 0; isFlipped = false; answered = null; wfResult = null; mixResolvedMode = null; matchRound = null;
      renderVocabLabView(root);
    };
  });
  root.querySelectorAll('[data-mode]').forEach(b => {
    b.onclick = () => {
      mode = b.dataset.mode;
      if (mode === 'pv_prep') categoryFilter = 'all';
      if (mode === 'colloc_type') categoryFilter = 'all';
      if (mode === 'wf_family') categoryFilter = 'all';
      if (mode === 'match') categoryFilter = 'all';
      deckIdx = 0; isFlipped = false; answered = null; wfResult = null; mixResolvedMode = null; matchRound = null;
      renderVocabLabView(root);
    };
  });

  const stage = root.querySelector('#vl-stage');
  renderStage(stage, deck, st, root);
  renderTable(root.querySelector('#vl-table'), deck);

  root.querySelector('#vl-search').oninput = (e) => {
    searchText = e.target.value;
    renderTable(root.querySelector('#vl-table'), deck);
  };
}

function nextCard(deck, root) {
  deckIdx = (deckIdx + 1) % Math.max(1, deck.length);
  isFlipped = false; answered = null; wfResult = null; mixResolvedMode = null;
  renderVocabLabView(root);
}

function kindBadge(kind) {
  const map = {
    vocab: ['Từ vựng', 'gold'],
    phrasal_verb: ['Phrasal Verb', 'danger'],
    collocation: ['Collocation', 'primary'],
    word_family: ['Word Family', 'purple'],
    word_form: ['Word Form', 'purple'],
    confusable: ['Từ dễ nhầm', 'blue']
  };
  const [lbl, cls] = map[kind] || ['Thẻ từ', ''];
  return `<span class="chip ${cls}">${lbl}</span>`;
}

function renderStage(stage, deck, st, root) {
  if (!deck.length) {
    stage.innerHTML = `<div class="card" style="text-align:center;padding:36px 20px;">
      <p class="muted" style="margin:0 0 12px;">Chưa có thẻ phù hợp với bộ lọc này.</p>
      <button class="btn btn-primary btn-sm" id="vl-reset-filter">Hiện tất cả thẻ</button>
    </div>`;
    stage.querySelector('#vl-reset-filter').onclick = () => {
      categoryFilter = 'all'; sourceFilter = 'all'; dueOnly = false; mode = 'mix';
      renderVocabLabView(root);
    };
    return;
  }

  if (deckIdx >= deck.length) deckIdx = 0;
  const card = deck[deckIdx];
  const curMode = mixResolvedMode || pickModeForCard(card);
  mixResolvedMode = curMode;

  if (curMode === 'match') {
    renderMatchGame(stage, st, root);
    return;
  }
  if (curMode === 'wf_family' && card.kind === 'word_family') {
    renderWordFamilyBuilder(stage, card, deck, st, root);
    return;
  }
  if (curMode === 'pv_prep' && card.base && card.particle) {
    renderPvPrepMode(stage, card, deck, st, root);
    return;
  }
  if (curMode === 'colloc_type' && card.kind === 'collocation') {
    renderCollocMode(stage, card, deck, st, root);
    return;
  }
  if (curMode === 'quiz') {
    renderQuizMode(stage, card, deck, st, root);
    return;
  }
  if (curMode === 'openquiz') {
    renderOpenQuizMode(stage, card, deck, st, root);
    return;
  }
  renderFlipCard(stage, card, deck, st, root);
}

function srsButtonsHtml() {
  return `
    <div class="srs-btns">
      <button class="btn btn-danger-soft" data-srs="again">Quên (10 phút)</button>
      <button class="btn btn-outline" data-srs="good">Nhớ (SRS +1)</button>
      <button class="btn btn-primary" data-srs="easy">Thuộc rồi ✓</button>
    </div>
  `;
}

function bindSrsButtons(stage, card, deck, root) {
  stage.querySelectorAll('[data-srs]').forEach(b => {
    b.onclick = () => {
      gradeCardSRS(card.id, b.dataset.srs);
      toast(b.dataset.srs === 'again' ? 'Sẽ nhắc lại sớm sau 10 phút!' : 'Đã lên lịch ôn ngắt quãng (+XP)!');
      nextCard(deck, root);
    };
  });
}

function renderFlipCard(stage, card, deck, st, root) {
  const word = card.phrase || card.word || card.prompt || card.root;
  const sub = card.ipa || card.pos || card.target_pos || '';
  stage.innerHTML = `
    <div class="row-between small muted" style="margin-bottom:8px;">
      <span>Chạm thẻ hoặc nhấn <b>Space</b> để lật</span>
      <span class="mono"><b>${deckIdx + 1}</b> / ${deck.length}</span>
    </div>
    <div class="flip-scene">
      <div class="flip-card ${isFlipped ? 'flipped' : ''}" id="fc-el">
        <div class="flip-face flip-front">
          <div class="row-between">
            ${kindBadge(card.kind)}
            <button class="tts-btn" id="fc-speak"><i data-lucide="volume-2"></i>Nghe (${st.profile.accent === 'en-GB' ? 'UK' : 'US'})</button>
          </div>
          <div style="text-align:center;margin:auto 0;padding:18px 0;">
            <div class="fc-word">${esc(word)}</div>
            ${sub ? `<div class="muted small" style="margin-top:8px;">${esc(sub)}</div>` : ''}
          </div>
          <div class="xs muted" style="text-align:center;">Mặt trước · Chạm để xem nghĩa &amp; collocation ↻</div>
        </div>
        <div class="flip-face flip-back">
          <div class="row-between">
            <span class="xs" style="opacity:0.8;">${esc(word)}</span>
            <button class="tts-btn" id="fc-speak-b"><i data-lucide="volume-2"></i>Nghe</button>
          </div>
          <div class="stack-sm" style="margin:auto 0;">
            <div class="serif" style="font-size:24px;font-weight:700;">${esc(card.meaning || card.answer || '')}</div>
            ${card.example ? `<div style="font-size:13px;font-style:italic;opacity:0.92;">“${esc(card.example)}”</div>` : ''}
            <div class="grid-2" style="gap:7px;">
              ${card.syn ? `<div class="fc-back-box"><b>Đồng nghĩa:</b> ${esc(card.syn)}</div>` : ''}
              ${card.ant ? `<div class="fc-back-box"><b>Trái nghĩa:</b> ${esc(card.ant)}</div>` : ''}
            </div>
            ${card.colloc ? `<div class="fc-back-box"><b>Collocation:</b> ${esc(card.colloc)}</div>` : ''}
            ${card.note ? `<div class="fc-back-box" style="background:rgba(0,0,0,0.18);">💡 ${esc(card.note)}</div>` : ''}
          </div>
          <div class="xs" style="opacity:0.7;text-align:right;">Tự chấm độ nhớ bên dưới ↓</div>
        </div>
      </div>
    </div>
    ${srsButtonsHtml()}
  `;

  stage.querySelector('#fc-el').onclick = (e) => {
    if (e.target.closest('.tts-btn')) return;
    isFlipped = !isFlipped;
    stage.querySelector('#fc-el').classList.toggle('flipped', isFlipped);
  };
  stage.querySelector('#fc-speak').onclick = () => speakText(word, st.profile.accent);
  stage.querySelector('#fc-speak-b').onclick = () => speakText(word, st.profile.accent);
  bindSrsButtons(stage, card, deck, root);
}

function renderOpenQuizMode(stage, card, deck, st, root) {
  const target = card.kind === 'word_form' ? card.answer : (card.phrase || card.word || '');
  const cue = card.kind === 'word_form' ? card.prompt : (card.meaning || '');
  const hint = target ? `${target.slice(0, 2)}${'_'.repeat(Math.max(1, Math.min(6, target.length - 2)))}` : '';

  stage.innerHTML = `
    <div class="card stack">
      <div class="row-between">
        <div class="row" style="gap:8px;">${kindBadge(card.kind)}<span class="xs muted">OpenQuiz Gõ đáp án</span></div>
        <span class="mono small muted">${deckIdx + 1}/${deck.length}</span>
      </div>
      <div>
        <div class="xs muted" style="font-weight:700;text-transform:uppercase;margin-bottom:4px;">Gõ từ / cụm tiếng Anh tương ứng</div>
        <div class="serif" style="font-size:22px;font-weight:700;line-height:1.3;">${esc(cue)}</div>
        <div class="xs muted" style="margin-top:6px;">Gợi ý đầu từ: <b>${esc(hint)}</b> ${card.pos ? `· (${esc(card.pos)})` : ''}</div>
      </div>
      <div class="row" style="gap:8px;">
        <input class="input" id="oq-inp" value="${answered ? esc(answered.val) : ''}" ${answered ? 'disabled' : ''} placeholder="Gõ đáp án rồi nhấn Enter..." autocomplete="off" />
        ${!answered
          ? `<button class="btn btn-primary" id="oq-check">Kiểm tra</button>`
          : `<button class="btn btn-ink" id="oq-next">Thẻ tiếp →</button>`}
      </div>
      ${answered ? `
        <div class="feedback-box ${answered.ok ? 'ok' : 'err'}" style="margin-top:0;">
          <div class="row-between">
            <strong>${answered.ok ? '✅ Chính xác tuyệt đối!' : `❌ Đáp án chuẩn: ${esc(target)}`}</strong>
            <button class="tts-btn" id="oq-speak"><i data-lucide="volume-2"></i>Nghe</button>
          </div>
          ${card.example ? `<div class="small" style="font-style:italic;">“${esc(card.example)}”</div>` : ''}
          ${card.note ? `<div class="xs muted">💡 ${esc(card.note)}</div>` : ''}
        </div>
      ` : ''}
    </div>
  `;

  if (!answered) {
    const inp = stage.querySelector('#oq-inp');
    const go = () => {
      const val = inp.value.trim();
      if (!val) return;
      const accepted = [target, ...String(card.syn || '').split(',')].map(norm).filter(Boolean);
      const ok = accepted.some(a => a === norm(val));
      gradeCardSRS(card.id, ok ? 'good' : 'again');
      answered = { val, ok };
      renderVocabLabView(root);
    };
    stage.querySelector('#oq-check').onclick = go;
    inp.onkeydown = (e) => { if (e.key === 'Enter') go(); };
    setTimeout(() => inp.focus(), 40);
  } else {
    stage.querySelector('#oq-speak').onclick = () => speakText(target, st.profile.accent);
    stage.querySelector('#oq-next').onclick = () => nextCard(deck, root);
  }
}

function renderPvPrepMode(stage, card, deck, st, root) {
  stage.innerHTML = `
    <div class="card stack">
      <div class="row-between">
        <div class="row" style="gap:8px;">${kindBadge('phrasal_verb')}<span class="xs muted">Điền giới từ còn thiếu</span></div>
        <span class="mono small muted">${deckIdx + 1}/${deck.length}</span>
      </div>
      <div style="text-align:center;padding:12px 0;">
        <div class="serif" style="font-size:32px;font-weight:700;">
          ${esc(card.base)} <span style="color:var(--primary);border-bottom:3px dashed var(--primary);padding:0 14px;">${answered ? esc(card.particle) : '____'}</span>
        </div>
        <div style="font-size:15px;font-weight:600;color:var(--ink-soft);margin-top:10px;">Nghĩa: ${esc(card.meaning)}</div>
        ${card.example ? `<div class="xs muted" style="margin-top:6px;font-style:italic;">“${esc(card.example.replace(new RegExp(card.particle, 'i'), '___'))}”</div>` : ''}
      </div>
      <div class="row" style="gap:8px;">
        <input class="input" id="pv-inp" value="${answered ? esc(answered.val) : ''}" ${answered ? 'disabled' : ''} placeholder="Gõ giới từ (vd: across, down on, up with)..." autocomplete="off" />
        ${!answered
          ? `<button class="btn btn-primary" id="pv-check">Chấm</button>`
          : `<button class="btn btn-ink" id="pv-next">Câu tiếp →</button>`}
      </div>
      ${answered ? `
        <div class="feedback-box ${answered.ok ? 'ok' : 'err'}" style="margin-top:0;">
          <div class="row-between">
            <strong>${answered.ok ? `✅ Đúng rồi: ${esc(card.phrase)}!` : `❌ Phải là: ${esc(card.base)} <u>${esc(card.particle)}</u>`}</strong>
            <button class="tts-btn" id="pv-speak"><i data-lucide="volume-2"></i>Nghe</button>
          </div>
          ${card.note ? `<div class="small">💡 ${esc(card.note)}</div>` : ''}
        </div>
      ` : ''}
    </div>
  `;
  if (!answered) {
    const inp = stage.querySelector('#pv-inp');
    const go = () => {
      const val = inp.value.trim();
      if (!val) return;
      const ok = norm(val) === norm(card.particle) || norm(val) === norm(card.phrase);
      gradeCardSRS(card.id, ok ? 'good' : 'again');
      answered = { val, ok };
      renderVocabLabView(root);
    };
    stage.querySelector('#pv-check').onclick = go;
    inp.onkeydown = (e) => { if (e.key === 'Enter') go(); };
    setTimeout(() => inp.focus(), 40);
  } else {
    stage.querySelector('#pv-speak').onclick = () => speakText(card.phrase, st.profile.accent);
    stage.querySelector('#pv-next').onclick = () => nextCard(deck, root);
  }
}

function renderCollocMode(stage, card, deck, st, root) {
  stage.innerHTML = `
    <div class="card stack">
      <div class="row-between">
        <div class="row" style="gap:8px;">${kindBadge('collocation')}<span class="xs muted">Collocation theo ngữ cảnh</span></div>
        <span class="mono small muted">${deckIdx + 1}/${deck.length}</span>
      </div>
      <div>
        <div class="xs muted" style="font-weight:700;text-transform:uppercase;">Nghĩa tiếng Việt</div>
        <div class="serif" style="font-size:21px;font-weight:700;margin-top:3px;">${esc(card.cueVi || card.meaning)}</div>
        ${card.verbTrap ? `<div class="chip danger" style="margin-top:8px;">Cẩn thận bẫy động từ: ${esc(card.verbTrap)}</div>` : ''}
        ${card.example ? `<div class="card soft compact small" style="margin-top:10px;">${esc(card.example)}</div>` : ''}
      </div>
      <div class="row" style="gap:8px;">
        <input class="input" id="col-inp" value="${answered ? esc(answered.val) : ''}" ${answered ? 'disabled' : ''} placeholder="Gõ cả cụm collocation chuẩn..." autocomplete="off" />
        ${!answered
          ? `<button class="btn btn-primary" id="col-check">Kiểm tra</button>`
          : `<button class="btn btn-ink" id="col-next">Câu tiếp →</button>`}
      </div>
      ${answered ? `
        <div class="feedback-box ${answered.ok ? 'ok' : 'err'}" style="margin-top:0;">
          <div class="row-between">
            <strong>${answered.ok ? `✅ Chuẩn xác: ${esc(card.phrase)}` : `❌ Cụm đúng: ${esc(card.phrase)}`}</strong>
            <button class="tts-btn" id="col-speak"><i data-lucide="volume-2"></i>Nghe</button>
          </div>
          ${card.note ? `<div class="small">⚠️ ${esc(card.note)}</div>` : ''}
        </div>
      ` : ''}
    </div>
  `;
  if (!answered) {
    const inp = stage.querySelector('#col-inp');
    const go = () => {
      const val = inp.value.trim();
      if (!val) return;
      const ok = norm(val) === norm(card.phrase) || norm(val) === norm(card.phrase.split(' ')[0]);
      gradeCardSRS(card.id, ok ? 'good' : 'again');
      answered = { val, ok };
      renderVocabLabView(root);
    };
    stage.querySelector('#col-check').onclick = go;
    inp.onkeydown = (e) => { if (e.key === 'Enter') go(); };
    setTimeout(() => inp.focus(), 40);
  } else {
    stage.querySelector('#col-speak').onclick = () => speakText(card.phrase, st.profile.accent);
    stage.querySelector('#col-next').onclick = () => nextCard(deck, root);
  }
}

function renderWordFamilyBuilder(stage, card, deck, st, root) {
  const slots = [
    ['n', 'Danh từ (N)'],
    ['v', 'Động từ (V)'],
    ['adj', 'Tính từ (Adj)'],
    ['adv', 'Trạng từ (Adv)']
  ].filter(([k]) => Boolean(card[k]));

  stage.innerHTML = `
    <div class="card stack">
      <div class="row-between">
        <div class="row" style="gap:8px;">${kindBadge('word_family')}<span class="xs muted">Điền cả họ từ</span></div>
        <span class="mono small muted">${deckIdx + 1}/${deck.length}</span>
      </div>
      <div>
        <div class="xs muted" style="font-weight:700;text-transform:uppercase;">Từ gốc</div>
        <div class="serif" style="font-size:30px;font-weight:700;color:var(--primary);">${esc(card.root)}</div>
        <div class="small muted">Nghĩa gốc: <b>${esc(card.meaning)}</b></div>
      </div>
      <div class="wf-builder-grid">
        ${slots.map(([k, lbl]) => {
          const r = wfResult?.[k];
          return `
            <div class="wf-slot ${r ? (r.ok ? 'ok' : 'err') : ''}">
              <label class="xs" style="font-weight:700;display:block;margin-bottom:4px;">${lbl}</label>
              <input class="input" data-wf="${k}" value="${r ? esc(r.val) : ''}" ${r ? 'disabled' : ''} placeholder="Gõ dạng ${k.toUpperCase()}..." autocomplete="off" />
              ${r && !r.ok ? `<div class="xs danger-text" style="margin-top:4px;">Đúng: <b>${esc(card[k])}</b></div>` : ''}
            </div>`;
        }).join('')}
      </div>
      ${wfResult ? `<div class="fb-note">💡 ${esc(card.note || '')}</div>` : ''}
      <div class="row-between">
        <button class="btn btn-outline btn-sm" id="wf-skip">Bỏ qua</button>
        ${!wfResult
          ? `<button class="btn btn-primary" id="wf-check">Chấm cả họ từ</button>`
          : `<button class="btn btn-ink" id="wf-next">Họ từ tiếp →</button>`}
      </div>
    </div>
  `;
  stage.querySelector('#wf-skip').onclick = () => nextCard(deck, root);
  if (!wfResult) {
    stage.querySelector('#wf-check').onclick = () => {
      let allOk = true;
      const res = {};
      slots.forEach(([k]) => {
        const val = stage.querySelector(`[data-wf="${k}"]`).value.trim();
        const opts = String(card[k]).split('/').map(norm);
        const ok = opts.some(o => o === norm(val));
        if (!ok) allOk = false;
        res[k] = { val, ok };
      });
      wfResult = res;
      gradeCardSRS(card.id, allOk ? 'good' : 'again');
      renderVocabLabView(root);
    };
  } else {
    stage.querySelector('#wf-next').onclick = () => nextCard(deck, root);
  }
}

function renderMatchGame(stage, st, root) {
  const pool = getAllCards(st).filter(c => c.kind === 'confusable');
  if (!matchRound) {
    const picked = shuffle(pool).slice(0, 4);
    const left = shuffle(picked.flatMap(p => [
      { id: `${p.id}_a`, pairKey: `${p.id}_a`, text: p.a },
      { id: `${p.id}_b`, pairKey: `${p.id}_b`, text: p.b }
    ]));
    const right = shuffle(picked.flatMap(p => [
      { id: `${p.id}_am`, pairKey: `${p.id}_a`, text: p.aMean, tip: p.tip },
      { id: `${p.id}_bm`, pairKey: `${p.id}_b`, text: p.bMean, tip: p.tip }
    ]));
    matchRound = { picked, left, right, selLeft: null, selRight: null, matched: [], wrongPair: null };
  }
  const done = matchRound.matched.length === matchRound.left.length;

  stage.innerHTML = `
    <div class="card stack">
      <div class="row-between">
        <div class="row" style="gap:8px;">${kindBadge('confusable')}<span class="xs muted">Chạm nối cặp từ dễ nhầm với nghĩa đúng</span></div>
        <button class="btn btn-outline btn-sm" id="mt-new">Ván mới</button>
      </div>
      <div class="match-grid">
        <div class="stack-sm">
          ${matchRound.left.map(item => {
            const isMatched = matchRound.matched.includes(item.pairKey);
            const isSel = matchRound.selLeft === item.pairKey;
            const isWrong = matchRound.wrongPair?.[0] === item.pairKey;
            return `<button class="match-tile ${isMatched ? 'matched' : ''} ${isSel ? 'selected' : ''} ${isWrong ? 'wrong' : ''}" ${isMatched ? 'disabled' : ''} data-ml="${esc(item.pairKey)}">${esc(item.text)}</button>`;
          }).join('')}
        </div>
        <div class="stack-sm">
          ${matchRound.right.map(item => {
            const isMatched = matchRound.matched.includes(item.pairKey);
            const isSel = matchRound.selRight === item.pairKey;
            const isWrong = matchRound.wrongPair?.[1] === item.pairKey;
            return `<button class="match-tile ${isMatched ? 'matched' : ''} ${isSel ? 'selected' : ''} ${isWrong ? 'wrong' : ''}" ${isMatched ? 'disabled' : ''} data-mr="${esc(item.pairKey)}" style="font-weight:500;font-size:13px;">${esc(item.text)}</button>`;
          }).join('')}
        </div>
      </div>
      ${done ? `
        <div class="feedback-box ok" style="margin-top:0;">
          <strong>🎉 Quét sạch cặp từ dễ nhầm! (+18 XP)</strong>
          <div class="stack-sm small">
            ${matchRound.picked.map(p => `<div>• <b>${esc(p.a)}</b> vs <b>${esc(p.b)}</b>: ${esc(p.tip)}</div>`).join('')}
          </div>
          <button class="btn btn-primary btn-sm" id="mt-next-btn" style="align-self:flex-start;">Chơi tiếp ván mới →</button>
        </div>` : ''}
    </div>
  `;

  const tryCheck = () => {
    if (!matchRound.selLeft || !matchRound.selRight) return;
    if (matchRound.selLeft === matchRound.selRight) {
      matchRound.matched.push(matchRound.selLeft);
      matchRound.selLeft = null; matchRound.selRight = null;
      if (matchRound.matched.length === matchRound.left.length) awardXP(18, { cards: 4 });
      renderMatchGame(stage, st, root);
    } else {
      matchRound.wrongPair = [matchRound.selLeft, matchRound.selRight];
      matchRound.selLeft = null; matchRound.selRight = null;
      renderMatchGame(stage, st, root);
      setTimeout(() => { matchRound.wrongPair = null; renderMatchGame(stage, st, root); }, 420);
    }
  };

  stage.querySelectorAll('[data-ml]').forEach(b => {
    b.onclick = () => { matchRound.selLeft = b.dataset.ml; tryCheck(); renderMatchGame(stage, st, root); };
  });
  stage.querySelectorAll('[data-mr]').forEach(b => {
    b.onclick = () => { matchRound.selRight = b.dataset.mr; tryCheck(); renderMatchGame(stage, st, root); };
  });
  stage.querySelector('#mt-new').onclick = () => { matchRound = null; renderMatchGame(stage, st, root); };
  stage.querySelector('#mt-next-btn')?.addEventListener('click', () => { matchRound = null; renderMatchGame(stage, st, root); });
}

function renderQuizMode(stage, card, deck, st, root) {
  const pool = getAllCards(st).filter(c => c.id !== card.id && (c.meaning || c.answer));
  if (!card._qOpts) {
    const distractors = shuffle(pool).slice(0, 3);
    card._qOpts = shuffle([card, ...distractors]).map(c => ({
      label: c.meaning || c.answer || c.phrase,
      ok: c.id === card.id
    }));
  }
  const prompt = card.phrase || card.word || card.prompt || card.root;

  stage.innerHTML = `
    <div class="card stack">
      <div class="row-between">
        <div class="row" style="gap:8px;">${kindBadge(card.kind)}<span class="xs muted">Trắc nghiệm nhanh</span></div>
        <span class="mono small muted">${deckIdx + 1}/${deck.length}</span>
      </div>
      <div class="row-between">
        <div class="serif" style="font-size:26px;font-weight:700;">${esc(prompt)}</div>
        <button class="tts-btn" id="qz-speak"><i data-lucide="volume-2"></i>Nghe</button>
      </div>
      <div class="opt-list">
        ${card._qOpts.map((o, i) => {
          let cls = '';
          if (answered) {
            if (o.ok) cls = 'correct';
            else if (answered.i === i) cls = 'wrong';
            else cls = 'dimmed';
          }
          return `<button class="opt-btn ${cls}" ${answered ? 'disabled' : ''} data-qi="${i}"><span class="opt-key">${['A','B','C','D'][i]}</span><span>${esc(o.label)}</span></button>`;
        }).join('')}
      </div>
      ${answered ? `
        <div class="row-between">
          <span class="small ${answered.ok ? 'success-text' : 'danger-text'}"><b>${answered.ok ? 'Chính xác!' : 'Chưa đúng — xem lại nhé!'}</b></span>
          <button class="btn btn-ink btn-sm" id="qz-next">Thẻ tiếp →</button>
        </div>` : ''}
    </div>
  `;
  stage.querySelector('#qz-speak').onclick = () => speakText(prompt, st.profile.accent);
  stage.querySelectorAll('[data-qi]').forEach(b => {
    b.onclick = () => {
      const i = Number(b.dataset.qi);
      const ok = card._qOpts[i].ok;
      gradeCardSRS(card.id, ok ? 'good' : 'again');
      answered = { i, ok };
      renderVocabLabView(root);
    };
  });
  stage.querySelector('#qz-next')?.addEventListener('click', () => { delete card._qOpts; nextCard(deck, root); });
}

function renderTable(box, deck) {
  const q = norm(searchText);
  const rows = deck.filter(c => !q || norm(`${c.phrase || ''} ${c.word || ''} ${c.meaning || ''} ${c.root || ''} ${c.prompt || ''}`).includes(q));
  box.innerHTML = rows.slice(0, 60).map(c => `
    <div class="card soft compact">
      <div class="row-between" style="margin-bottom:4px;">
        <strong style="font-size:13.5px;">${esc(c.phrase || c.word || c.root || c.prompt)}</strong>
        ${kindBadge(c.kind)}
      </div>
      <div class="xs muted">${esc(c.meaning || c.answer || `${c.aMean || ''} / ${c.bMean || ''}`)}</div>
    </div>
  `).join('') || '<div class="muted small">Không tìm thấy thẻ nào.</div>';
}

function openAddCardModal(onDone) {
  const st = getState();
  openModal({
    title: 'Thêm thẻ mới vào Kho từ SRS',
    bodyHtml: `
      <div class="grid-2">
        <div class="field">
          <label>Loại thẻ</label>
          <select class="select" id="ac-kind">
            <option value="vocab">Từ vựng</option>
            <option value="phrasal_verb">Phrasal Verb</option>
            <option value="collocation">Collocation</option>
            <option value="word_family">Word Family (N/V/Adj/Adv)</option>
          </select>
        </div>
        <div class="field">
          <label>Nguồn sách</label>
          <select class="select" id="ac-src">${st.sources.map(s => `<option value="${esc(s.id)}">${esc(s.name)}</option>`).join('')}</select>
        </div>
      </div>
      <div class="field"><label>Từ / Cụm tiếng Anh (hoặc từ gốc)</label><input class="input" id="ac-phrase" placeholder="VD: come across / make good use of" /></div>
      <div class="field"><label>Nghĩa tiếng Việt</label><input class="input" id="ac-mean" placeholder="VD: tình cờ bắt gặp" /></div>
      <div class="field"><label>Câu ví dụ (tuỳ chọn)</label><input class="input" id="ac-ex" placeholder="I came across..." /></div>
      <div class="field"><label>Ghi chú / Bẫy thi (tuỳ chọn)</label><input class="input" id="ac-note" placeholder="VD: + V-ing / hay nhầm với..." /></div>
    `,
    footerHtml: `<button class="btn btn-outline btn-sm" id="ac-cancel">Huỷ</button><button class="btn btn-primary btn-sm" id="ac-save">Lưu vào SRS</button>`,
    onMount: (m, close) => {
      m.querySelector('#ac-cancel').onclick = close;
      m.querySelector('#ac-save').onclick = () => {
        const kind = m.querySelector('#ac-kind').value;
        const phrase = m.querySelector('#ac-phrase').value.trim();
        const meaning = m.querySelector('#ac-mean').value.trim();
        if (!phrase || !meaning) { toast('Nhập đủ từ/cụm & nghĩa nhé!'); return; }
        const parts = phrase.split(/\s+/);
        const card = {
          kind, phrase, word: phrase, meaning,
          example: m.querySelector('#ac-ex').value.trim(),
          note: m.querySelector('#ac-note').value.trim(),
          sourceId: m.querySelector('#ac-src').value
        };
        if (kind === 'phrasal_verb') { card.base = parts[0]; card.particle = parts.slice(1).join(' '); }
        if (kind === 'collocation') { card.cueVi = meaning; }
        if (kind === 'word_family') { card.root = phrase.toUpperCase(); }
        addCustomCard(card);
        toast('Đã thêm thẻ mới (+6 XP)!');
        close();
        if (onDone) onDone();
      };
    }
  });
}

// Space shortcut flips active flashcard
export function handleVocabKeydown(e) {
  if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
  if (e.code === 'Space') {
    const el = document.getElementById('fc-el');
    if (el) { e.preventDefault(); el.click(); }
  }
}
