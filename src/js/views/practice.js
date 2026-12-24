// Practice & Mock Exam View
// Features:
// - Adaptive drills (Wrong answers rescue, Weakest topic, Mix 40, Custom/School/Book filters)
// - Split Reading & Cloze view with live persistent multi-color Highlighting!
// - 3-layer feedback + Inline Take Note editor + "Hỏi kỹ lại câu hỏi" AI Tutor drawer button
// - Exam Simulator: TNTHPTQG (40Q/50m), V-ACT (20Q/20m), School Exam (50Q/50m)

import { getState, saveState, getAllQuestions, getAllPassages, getDueWrongQuestions, recordQuestionAttempt, toggleQuestionNote, awardXP, CAT_LABELS } from '../store.js';
import { renderHighlightedText, setOnHighlightChange } from '../highlighter.js';
import { esc, allowUnderline, norm, shuffle, shuffleMcq, toast } from '../utils.js';

let subMode = 'drill'; // 'drill' | 'reading' | 'exam'
let filterCat = 'wrong'; // 'wrong' | 'mix40' | 'custom' | 'all' | specific cat
let filterSourceId = 'all';
let queue = [];
let qIdx = 0;
let activePassageId = null;
let examSession = null;
let examTimer = null;
let openTutorCb = null;

export function setOpenTutorHandler(cb) {
  openTutorCb = cb;
}

export function configurePractice(opts = {}) {
  if (opts.mode === 'reading') {
    subMode = 'reading';
    if (opts.passageId) activePassageId = opts.passageId;
  } else if (opts.mode === 'exam') {
    subMode = 'exam';
  } else if (opts.mode) {
    subMode = 'drill';
    filterCat = opts.mode;
    filterSourceId = opts.sourceId || 'all';
    queue = buildQueue();
    qIdx = 0;
  }
}

function buildQueue() {
  const st = getState();
  const all = getAllQuestions(st);
  if (filterCat === 'wrong') return getDueWrongQuestions(st).map(shuffleMcq);
  if (filterCat === 'custom') {
    const filtered = all.filter(q => (filterSourceId === 'all' ? q.sourceId !== 'src_sample' : q.sourceId === filterSourceId));
    return filtered.length ? shuffle(filtered) : [];
  }
  if (filterCat === 'weak') {
    const ranked = Object.entries(st.stats || {})
      .filter(([, s]) => s.right + s.wrong >= 2)
      .sort((a, b) => (a[1].right / (a[1].right + a[1].wrong)) - (b[1].right / (b[1].right + b[1].wrong)));
    const cat = ranked[0]?.[0] || 'grammar_prep';
    return shuffle(all.filter(q => q.cat === cat)).slice(0, 15).map(shuffleMcq);
  }
  if (filterCat === 'mix40') return shuffle(all).slice(0, 40).map(shuffleMcq);
  return shuffle(all.filter(q => q.cat === filterCat)).slice(0, 30).map(shuffleMcq);
}

export function renderPracticeView(root) {
  setOnHighlightChange(() => renderPracticeView(root));
  const st = getState();
  const wrongCount = getDueWrongQuestions(st).length;

  root.innerHTML = `
    <div class="stack">
      <div class="section-head">
        <div>
          <h1>Luyện bài &amp; Giải thích sâu</h1>
          <p>Bôi đen trực tiếp từ chưa hiểu trên bài đọc/câu hỏi để highlight đa màu &amp; đẩy vào Kho từ SRS</p>
        </div>
        <div class="segmented" id="pr-tabs">
          <button class="${subMode === 'drill' ? 'active' : ''}" data-ptab="drill">🎯 Câu hỏi (${wrongCount} sai)</button>
          <button class="${subMode === 'reading' ? 'active' : ''}" data-ptab="reading">📖 Đọc hiểu &amp; Highlight</button>
          <button class="${subMode === 'exam' ? 'active' : ''}" data-ptab="exam">⏱️ Đề thực chiến</button>
        </div>
      </div>
      <div id="pr-body"></div>
    </div>
  `;

  root.querySelectorAll('[data-ptab]').forEach(b => {
    b.onclick = () => {
      subMode = b.dataset.ptab;
      if (subMode === 'drill' && !queue.length) { queue = buildQueue(); qIdx = 0; }
      renderPracticeView(root);
    };
  });

  const body = root.querySelector('#pr-body');
  if (subMode === 'drill') renderDrill(body, st, root);
  else if (subMode === 'reading') renderReading(body, st, root);
  else renderExam(body, st, root);
}

function renderFeedback(q, rec, st) {
  const saved = st.savedNotes.find(n => n.qId === q.id);
  const ansStr = q.type === 'text' ? esc(q.model || '') : `${['A','B','C','D'][q.ans]}. ${esc(q.opts?.[q.ans] || '')}`;

  return `
    <div class="feedback-box ${rec.correct ? 'ok' : 'err'}">
      <div class="row-between">
        <strong class="${rec.correct ? 'success-text' : 'danger-text'}">
          ${rec.correct ? '✅ Chính xác!' : `❌ Chưa đúng — Đáp án: ${ansStr}`}
        </strong>
        <div class="row-wrap">
          <button class="btn btn-soft btn-sm" data-ask-ai="${esc(q.id)}"><i data-lucide="sparkles"></i> Hỏi kỹ lại câu này</button>
          <button class="btn ${saved ? 'btn-gold' : 'btn-outline'} btn-sm" data-save-note="${esc(q.id)}"><i data-lucide="bookmark"></i> ${saved ? 'Đã lưu' : 'Take Note'}</button>
        </div>
      </div>
      <div class="fb-grid">
        <div class="fb-cell"><span class="fb-lbl">Bản chất &amp; Cách chọn</span>${esc(q.core || 'Xem lại ngữ cảnh và cấu trúc câu.')}</div>
        <div class="fb-cell"><span class="fb-lbl danger-text">Vì sao dễ sai / Bẫy</span>${esc(q.why || 'Cẩn thận phương án gần nghĩa hoặc sai dạng từ/giới từ.')}</div>
      </div>
      ${q.note ? `<div class="fb-note"><b>Take Note:</b> ${esc(q.note)}</div>` : ''}
      <div class="inline-note-editor">
        <input class="input" data-note-inp="${esc(q.id)}" value="${esc(saved?.text || '')}" placeholder="Tự ghi chú nhanh kiểu hiểu riêng của bạn lên câu này..." style="font-size:12.5px;padding:7px 10px;" />
        <button class="btn btn-outline btn-sm" data-note-save="${esc(q.id)}">Lưu</button>
      </div>
    </div>
  `;
}

function bindFeedbackActions(container, q, passageText, root) {
  container.querySelector(`[data-ask-ai="${q.id}"]`)?.addEventListener('click', () => {
    const rec = getState().answers[q.id];
    if (openTutorCb) openTutorCb(q, passageText, rec?.pickedText || rec?.userVal || '');
  });
  container.querySelector(`[data-save-note="${q.id}"]`)?.addEventListener('click', () => {
    const added = toggleQuestionNote(q);
    toast(added ? 'Đã lưu vào Sổ tay Take Note (+5 XP)!' : 'Đã bỏ lưu ghi chú.');
    renderPracticeView(root);
  });
  container.querySelector(`[data-note-save="${q.id}"]`)?.addEventListener('click', () => {
    const val = container.querySelector(`[data-note-inp="${q.id}"]`)?.value.trim();
    if (!val) return;
    toggleQuestionNote(q, val);
    toast('Đã ghim ghi chú riêng lên câu này!');
    renderPracticeView(root);
  });
}

function renderDrill(body, st, root) {
  if (!queue.length && filterCat === 'wrong') {
    queue = buildQueue();
  }

  const pills = [
    ['wrong', `🔥 Câu sai (${getDueWrongQuestions(st).length})`],
    ['weak', '⚡ Phần yếu nhất'],
    ['mix40', '🎲 Trộn 40 câu'],
    ['custom', '📁 Tài liệu tự nạp'],
    ['grammar_prep', 'Giới từ & PV'],
    ['grammar_tenses', 'Thì & Dạng ĐT'],
    ['grammar_rel', 'MĐQH'],
    ['arrangement', 'Sắp xếp câu'],
    ['adv_wordform', 'Word Form 9+']
  ];

  body.innerHTML = `
    <div class="stack">
      <div class="pill-tabs">
        ${pills.map(([id, lbl]) => `<button class="pill-tab ${filterCat === id ? 'active' : ''}" data-dcat="${id}">${lbl}</button>`).join('')}
      </div>
      <div id="drill-stage"></div>
    </div>
  `;

  body.querySelectorAll('[data-dcat]').forEach(b => {
    b.onclick = () => {
      filterCat = b.dataset.dcat;
      filterSourceId = 'all';
      queue = buildQueue();
      qIdx = 0;
      renderDrill(body, getState(), root);
    };
  });

  const stage = body.querySelector('#drill-stage');
  if (!queue.length) {
    stage.innerHTML = `
      <div class="card" style="text-align:center;padding:34px 18px;">
        <h3 class="serif" style="margin:0 0 6px;">Tuyệt vời — chưa có câu nào ở mục này!</h3>
        <p class="small muted" style="margin:0 0 14px;">Chọn <b>Trộn 40 câu</b> để làm thử hoặc nạp thêm đề từ sách 7–8đ / 8–9đ nhé.</p>
        <button class="btn btn-primary btn-sm" id="dr-start-mix">Làm thử 40 câu ngẫu nhiên</button>
      </div>`;
    stage.querySelector('#dr-start-mix').onclick = () => { filterCat = 'mix40'; queue = buildQueue(); qIdx = 0; renderDrill(body, getState(), root); };
    return;
  }

  if (qIdx >= queue.length) qIdx = 0;
  const q = queue[qIdx];
  const rec = st.answers[q.id];

  const optsHtml = q.type === 'text'
    ? `
      ${q.hint ? `<div class="chip gold" style="margin-top:10px;">Gợi ý: ${esc(q.hint)}</div>` : ''}
      <div class="row" style="margin-top:12px;gap:8px;">
        <input class="input" id="dr-txt" value="${rec ? esc(rec.userVal) : ''}" ${rec ? 'disabled' : ''} placeholder="Gõ đáp án rồi nhấn Enter..." />
        ${!rec ? `<button class="btn btn-primary" id="dr-chk-txt">Chấm</button>` : ''}
      </div>`
    : `<div class="opt-list">
        ${(q.opts || []).map((o, i) => {
          let cls = '';
          if (rec) {
            const isPicked = rec.pickedText ? o === rec.pickedText : i === rec.userVal;
            if (i === q.ans) cls = 'correct';
            else if (isPicked && !rec.correct) cls = 'wrong';
            else cls = 'dimmed';
          }
          return `<button class="opt-btn ${cls}" ${rec ? 'disabled' : ''} data-dopt="${i}"><span class="opt-key">${['A','B','C','D'][i]}</span><span>${esc(o)}</span></button>`;
        }).join('')}
      </div>`;

  stage.innerHTML = `
    <div class="split-view" style="grid-template-columns:1.65fr 0.75fr;">
      <div class="card stack-sm">
        <div class="row-between">
          <span class="chip">${esc(q.sub || CAT_LABELS[q.cat] || 'Câu hỏi')}</span>
          <span class="mono small muted">${qIdx + 1} / ${queue.length}</span>
        </div>
        <div class="q-stem" data-hl-target="q_${esc(q.id)}">${renderHighlightedText(q.q || '', `q_${q.id}`, { allowU: true })}</div>
        ${optsHtml}
        <div class="row-between" style="padding-top:12px;border-top:1px solid var(--border);margin-top:6px;">
          <button class="btn btn-outline btn-sm" id="dr-prev" ${qIdx === 0 ? 'disabled' : ''}>← Trước</button>
          <div class="row" style="gap:6px;">
            ${rec ? `<button class="btn btn-ghost btn-sm" id="dr-retry">Làm lại câu này</button>` : ''}
            <button class="btn btn-ink btn-sm" id="dr-next">${qIdx + 1 >= queue.length ? 'Về câu 1' : 'Câu tiếp →'}</button>
          </div>
        </div>
        ${rec ? renderFeedback(q, rec, st) : ''}
      </div>

      <aside class="card stack-sm">
        <div class="row-between">
          <strong class="small">Bảng câu hỏi</strong>
          <span class="xs muted">${qIdx + 1}/${queue.length}</span>
        </div>
        <div class="progress-track"><div class="progress-fill" style="width:${((qIdx + 1) / queue.length) * 100}%"></div></div>
        <div class="qgrid">
          ${queue.map((item, i) => {
            const r = st.answers[item.id];
            return `<button class="qgrid-btn ${r ? (r.correct ? 'ok' : 'err') : ''} ${i === qIdx ? 'cur' : ''}" data-go="${i}">${i + 1}</button>`;
          }).join('')}
        </div>
        <div class="xs muted" style="border-top:1px solid var(--border);padding-top:8px;">
          💡 <b>Bôi đen</b> bất kỳ từ/cụm nào trong câu hỏi để highlight đa màu &amp; đẩy vào Kho từ!
        </div>
      </aside>
    </div>
  `;

  stage.querySelectorAll('[data-dopt]').forEach(b => {
    b.onclick = () => {
      const idx = Number(b.dataset.dopt);
      const ok = idx === q.ans;
      recordQuestionAttempt(q, ok, idx, q.opts[idx]);
      renderPracticeView(root);
    };
  });
  stage.querySelector('#dr-chk-txt')?.addEventListener('click', () => {
    const val = stage.querySelector('#dr-txt').value.trim();
    if (!val) return;
    const ok = (q.ansList || [q.model]).some(a => norm(a) === norm(val));
    recordQuestionAttempt(q, ok, val, val);
    renderPracticeView(root);
  });
  stage.querySelector('#dr-txt')?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') stage.querySelector('#dr-chk-txt')?.click();
  });
  stage.querySelector('#dr-prev').onclick = () => { if (qIdx > 0) { qIdx--; renderDrill(body, getState(), root); } };
  stage.querySelector('#dr-next').onclick = () => { qIdx = (qIdx + 1) % queue.length; renderDrill(body, getState(), root); };
  stage.querySelector('#dr-retry')?.addEventListener('click', () => {
    saveState(s => { delete s.answers[q.id]; return s; });
    renderPracticeView(root);
  });
  stage.querySelectorAll('[data-go]').forEach(b => {
    b.onclick = () => { qIdx = Number(b.dataset.go); renderDrill(body, getState(), root); };
  });
  if (rec) bindFeedbackActions(stage, q, '', root);
}

function renderReading(body, st, root) {
  const passages = getAllPassages(st);
  if (!passages.length) {
    body.innerHTML = `<div class="card">Chưa có bài đọc nào.</div>`;
    return;
  }
  const p = passages.find(x => x.id === activePassageId) || passages[0];
  activePassageId = p.id;
  const pKey = `p_${p.id}`;
  const rawText = p.text || (p.paragraphs || []).join('\n\n');
  const hlList = st.highlights[pKey] || [];
  const types = st.settings.highlightTypes || [];

  body.innerHTML = `
    <div class="stack">
      <div class="pill-tabs">
        ${passages.slice(0, 24).map((it, idx) => {
          const title = it.title || 'Bài đọc';
          const shortTitle = title.length > 24 ? title.slice(0, 24).trim() + '…' : title;
          return `<button class="pill-tab ${it.id === p.id ? 'active' : ''}" data-pid="${esc(it.id)}">${it.isSeed ? '' : '⭐ '}${idx + 1}. ${esc(shortTitle)}</button>`;
        }).join('')}
      </div>

      <div class="card compact row-wrap" style="gap:6px;">
        <span class="xs muted" style="font-weight:700;">Màu highlight của bạn:</span>
        ${types.map(t => `<span class="chip" style="background:${esc(t.color)};color:${esc(t.textColor || '#18212C')};">${esc(t.label)}</span>`).join('')}
      </div>

      <div class="split-view">
        <div class="sticky-pane stack-sm">
          <div class="passage-box" data-hl-target="${esc(pKey)}">
            <div class="xs success-text" style="font-weight:800;text-transform:uppercase;margin-bottom:4px;">${esc(p.topic || p.kind)}</div>
            <h2 class="serif" style="margin:0 0 12px;font-size:20px;">${esc(p.title)}</h2>
            <div>${renderHighlightedText(rawText, pKey)}</div>
          </div>
          ${hlList.length ? `
            <div class="card compact stack-sm">
              <strong class="xs muted" style="text-transform:uppercase;">Các cụm đã highlight trong bài (${hlList.length})</strong>
              <div class="row-wrap">
                ${hlList.map(h => `<mark class="ef-hl" data-hl-id="${esc(h.id)}" data-hl-key="${esc(pKey)}" data-hl-type="${esc(h.type)}">${esc(h.text)}</mark>`).join('')}
              </div>
            </div>` : ''}
        </div>

        <div class="stack-sm">
          ${(p.questions || []).length ? p.questions.map((q, qi) => {
            const fullQ = { ...q, cat: p.kind || 'reading', sub: p.topic || p.title, type: q.type || 'mcq' };
            const rec = st.answers[q.id];
            return `
              <div class="card compact stack-sm">
                <div class="q-stem" style="font-size:14.5px;" data-hl-target="q_${esc(q.id)}">${qi + 1}. ${renderHighlightedText(q.q || '', `q_${q.id}`, { allowU: true })}</div>
                <div class="opt-list single">
                  ${(q.opts || []).map((o, i) => {
                    let cls = '';
                    if (rec) {
                      if (i === q.ans) cls = 'correct';
                      else if (i === rec.userVal && !rec.correct) cls = 'wrong';
                      else cls = 'dimmed';
                    }
                    return `<button class="opt-btn ${cls}" ${rec ? 'disabled' : ''} data-rq="${esc(q.id)}" data-ri="${i}" style="padding:9px 12px;font-size:13.5px;"><span class="opt-key">${['A','B','C','D'][i]}</span><span>${esc(o)}</span></button>`;
                  }).join('')}
                </div>
                ${rec ? renderFeedback(fullQ, rec, st) : ''}
              </div>`;
          }).join('') : `<div class="card soft small muted">Bài đọc này chưa có câu hỏi — dùng để luyện đọc &amp; bôi đen từ vựng đưa vào Kho từ SRS nhé!</div>`}
        </div>
      </div>
    </div>
  `;

  body.querySelectorAll('[data-pid]').forEach(b => {
    b.onclick = () => { activePassageId = b.dataset.pid; renderReading(body, getState(), root); };
  });
  body.querySelectorAll('[data-rq]').forEach(b => {
    b.onclick = () => {
      const qid = b.dataset.rq;
      const pick = Number(b.dataset.ri);
      const q = p.questions.find(x => x.id === qid);
      if (!q) return;
      recordQuestionAttempt({ ...q, cat: p.kind || 'reading', sub: p.topic }, pick === q.ans, pick, q.opts[pick]);
      renderPracticeView(root);
    };
  });
  (p.questions || []).forEach(q => {
    if (st.answers[q.id]) bindFeedbackActions(body, { ...q, cat: p.kind || 'reading', sub: p.topic }, rawText, root);
  });
}

function renderExam(body, st, root) {
  if (examSession) {
    renderActiveExam(body, st, root);
    return;
  }

  body.innerHTML = `
    <div class="stack">
      <div class="grid-3">
        <div class="card stack-sm">
          <span class="chip primary">TNTHPTQG 2025+</span>
          <h3 class="serif" style="margin:0;font-size:20px;">Đề chuẩn 40 câu · 50 phút</h3>
          <p class="small muted" style="margin:0;">Trộn đọc điền, sắp xếp câu, mệnh đề/ngữ pháp, đọc hiểu &amp; từ vựng từ ngân hàng câu hỏi của bạn.</p>
          <button class="btn btn-primary btn-sm" data-start-exam="tnthpt">Bắt đầu 50 phút</button>
        </div>
        <div class="card stack-sm">
          <span class="chip blue">V-ACT (ĐGNL T3)</span>
          <h3 class="serif" style="margin:0;font-size:20px;">Tốc độ 20 câu · 20 phút</h3>
          <p class="small muted" style="margin:0;">Luyện tốc độ xử lý nhanh câu từ vựng, đồng/trái nghĩa, tìm lỗi sai &amp; đọc hiểu suy luận.</p>
          <button class="btn btn-ink btn-sm" data-start-exam="vact">Bắt đầu 20 phút</button>
        </div>
        <div class="card stack-sm">
          <span class="chip gold">Kiểm tra trên trường</span>
          <h3 class="serif" style="margin:0;font-size:20px;">Tổng hợp 30 câu · 40 phút</h3>
          <p class="small muted" style="margin:0;">Gồm phát âm/trọng âm, ngữ pháp, Word Form tự luận &amp; viết lại câu bám sát kiểm tra HK.</p>
          <button class="btn btn-gold btn-sm" data-start-exam="school">Bắt đầu 40 phút</button>
        </div>
      </div>

      <div class="card stack-sm">
        <h3 style="margin:0;font-family:var(--font-serif);font-size:17px;">Lịch sử đề thực chiến (${st.examHistory.length})</h3>
        ${st.examHistory.length ? st.examHistory.map(h => `
          <div class="card soft compact row-between">
            <div>
              <strong>${esc(h.title)}</strong>
              <div class="xs muted">${esc(h.date)} · Đúng ${h.right}/${h.total} câu</div>
            </div>
            <span class="serif" style="font-size:22px;font-weight:700;color:${h.score >= 8.5 ? 'var(--primary)' : h.score >= 6.5 ? 'var(--gold)' : 'var(--crimson)'};">${h.score.toFixed(2)}đ</span>
          </div>`).join('') : '<p class="small muted" style="margin:0;">Chưa có lượt làm đề nào.</p>'}
      </div>
    </div>
  `;

  body.querySelectorAll('[data-start-exam]').forEach(b => {
    b.onclick = () => startExam(b.dataset.startExam, root);
  });
}

function startExam(mode, root) {
  const all = getAllQuestions(getState());
  const pick = (fn, n) => shuffle(all.filter(fn)).slice(0, n).map(shuffleMcq);
  let items = [], mins = 50, title = 'Đề thực chiến';

  if (mode === 'tnthpt') {
    title = 'Đề chuẩn TNTHPTQG (40 câu · 50p)';
    mins = 50;
    items = [
      ...pick(q => q.cat === 'cloze', 6),
      ...pick(q => q.cat === 'arrangement', 5),
      ...pick(q => ['vocab_u4', 'vocab_u5', 'collocation', 'grammar_prep'].includes(q.cat), 10),
      ...pick(q => q.cat === 'grammar_tenses' || q.cat === 'grammar_rel' || q.cat === 'grammar_conj', 8),
      ...pick(q => q.cat === 'reading', 11)
    ];
    if (items.length < 40) items.push(...shuffle(all.filter(q => q.type !== 'text')).slice(0, 40 - items.length));
  } else if (mode === 'vact') {
    title = 'Luyện tốc độ V-ACT (20 câu · 20p)';
    mins = 20;
    items = [
      ...pick(q => q.type !== 'text' && q.cat === 'reading', 6),
      ...pick(q => q.type !== 'text' && ['vocab_u4', 'vocab_u5', 'grammar_prep', 'grammar_tenses'].includes(q.cat), 10),
      ...pick(q => q.type !== 'text' && q.cat === 'arrangement', 4)
    ];
  } else {
    title = 'Kiểm tra trên trường (30 câu · 40p)';
    mins = 40;
    items = [
      ...pick(q => q.cat === 'pron', 4),
      ...pick(q => ['vocab_u4', 'vocab_u5', 'grammar_tenses', 'grammar_rel', 'grammar_comp', 'grammar_articles'].includes(q.cat), 16),
      ...pick(q => q.cat === 'wordform' || q.cat === 'adv_wordform', 5),
      ...pick(q => q.cat === 'rewrite', 5)
    ];
  }

  examSession = { mode, title, items, answers: {}, secsLeft: mins * 60, finished: false };
  clearInterval(examTimer);
  examTimer = setInterval(() => {
    if (!examSession || examSession.finished) { clearInterval(examTimer); return; }
    examSession.secsLeft--;
    const tEl = document.getElementById('exam-clock');
    if (tEl) {
      const m = Math.floor(Math.max(0, examSession.secsLeft) / 60);
      const s = Math.max(0, examSession.secsLeft) % 60;
      tEl.textContent = `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    }
    if (examSession.secsLeft <= 0) finishExam(root);
  }, 1000);
  renderPracticeView(root);
}

function renderActiveExam(body, st, root) {
  const ex = examSession;
  const m = Math.floor(Math.max(0, ex.secsLeft) / 60);
  const s = Math.max(0, ex.secsLeft) % 60;

  body.innerHTML = `
    <div class="stack">
      <div class="card compact row-between" style="position:sticky;top:calc(var(--topbar-h) + 8px);z-index:20;">
        <div>
          <strong>${esc(ex.title)}</strong>
          <div class="xs muted">Đã làm ${Object.keys(ex.answers).length}/${ex.items.length} câu</div>
        </div>
        <div class="row" style="gap:8px;">
          <span class="chip ${ex.secsLeft < 300 ? 'danger' : 'primary'} mono" id="exam-clock">${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}</span>
          ${!ex.finished
            ? `<button class="btn btn-primary btn-sm" id="ex-submit">Nộp bài</button>`
            : `<button class="btn btn-outline btn-sm" id="ex-exit">Quay lại</button>`}
        </div>
      </div>

      ${ex.finished ? `
        <div class="card" style="text-align:center;background:var(--primary-soft);border-color:rgba(15,92,77,0.3);">
          <div class="small muted">Điểm của bạn</div>
          <div class="serif" style="font-size:44px;font-weight:700;color:var(--primary);">${ex.score.toFixed(2)} / 10</div>
          <div class="small">Đúng <b>${ex.right}</b>/${ex.items.length} câu · Câu sai đã tự động chuyển sang <b>Kho Câu sai</b> để ôn ngắt quãng!</div>
        </div>` : ''}

      <div class="stack-sm">
        ${ex.items.map((q, i) => {
          const ua = ex.answers[q.id];
          return `
            <div class="card compact stack-sm">
              <div class="small"><b>Câu ${i + 1}.</b> ${allowUnderline(q.q || '')}</div>
              ${q.type === 'text'
                ? `<input class="input" data-ex-txt="${esc(q.id)}" value="${esc(ua || '')}" ${ex.finished ? 'disabled' : ''} placeholder="Gõ đáp án..." />`
                : `<div class="opt-list">
                    ${(q.opts || []).map((o, idx) => {
                      let cls = '';
                      if (ex.finished) {
                        if (idx === q.ans) cls = 'correct';
                        else if (ua === idx && idx !== q.ans) cls = 'wrong';
                        else cls = 'dimmed';
                      } else if (ua === idx) cls = 'selected';
                      return `<button class="opt-btn ${cls}" style="${!ex.finished && ua === idx ? 'border-color:var(--primary);background:var(--primary-soft);' : ''}" ${ex.finished ? 'disabled' : ''} data-ex-q="${esc(q.id)}" data-ex-i="${idx}"><span class="opt-key">${['A','B','C','D'][idx]}</span><span>${esc(o)}</span></button>`;
                    }).join('')}
                  </div>`}
              ${ex.finished ? `<div class="xs muted">💡 ${esc(q.core || '')} ${q.model ? `| Đáp án: <b>${esc(q.model)}</b>` : ''}</div>` : ''}
            </div>`;
        }).join('')}
      </div>
    </div>
  `;

  body.querySelectorAll('[data-ex-q]').forEach(b => {
    b.onclick = () => {
      ex.answers[b.dataset.exQ] = Number(b.dataset.exI);
      renderActiveExam(body, st, root);
    };
  });
  body.querySelectorAll('[data-ex-txt]').forEach(inp => {
    inp.oninput = () => { ex.answers[inp.dataset.exTxt] = inp.value; };
  });
  body.querySelector('#ex-submit')?.addEventListener('click', () => finishExam(root));
  body.querySelector('#ex-exit')?.addEventListener('click', () => { examSession = null; renderPracticeView(root); });
}

function finishExam(root) {
  if (!examSession || examSession.finished) return;
  clearInterval(examTimer);
  const ex = examSession;
  let right = 0;
  ex.items.forEach(q => {
    const ua = ex.answers[q.id];
    const ok = q.type === 'text'
      ? (q.ansList || [q.model]).some(a => norm(a) === norm(ua))
      : ua === q.ans;
    if (ok) right++;
    if (ua !== undefined && ua !== '') recordQuestionAttempt(q, ok, ua, q.type === 'text' ? ua : q.opts?.[ua]);
  });
  ex.right = right;
  ex.score = (right / Math.max(1, ex.items.length)) * 10;
  ex.finished = true;

  saveState(s => {
    s.examHistory.unshift({
      id: `ex_${Date.now()}`,
      title: ex.title,
      mode: ex.mode,
      score: ex.score,
      right,
      total: ex.items.length,
      date: new Date().toLocaleDateString('vi-VN')
    });
    return s;
  });
  awardXP(35, { mins: 10 });
  toast(`Nộp bài thành công: ${ex.score.toFixed(2)}đ (+35 XP)!`);
  renderPracticeView(root);
}
