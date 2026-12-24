// Main App Router · Responsive Navigation · AI Tutor Drawer · Take Note Drawer
import '../css/styles.css';
import { createIcons, icons } from 'lucide';
import { getState, saveState, subscribe, applyHighlightColors, getDueCards, getDueWrongQuestions, getDisplayStreak, toggleQuestionNote } from './store.js';
import { initCloud, onCloudStatus, getCloudStatus } from './cloud.js';
import { initHighlighter } from './highlighter.js';
import { askTutorAboutQuestion, hasAiKey, localTutorFallback } from './ai.js';
import { renderTodayView } from './views/today.js';
import { renderLibraryView, setLibraryTab } from './views/library.js';
import { renderPracticeView, configurePractice, setOpenTutorHandler } from './views/practice.js';
import { renderVocabLabView, configureVocabLab, handleVocabKeydown } from './views/vocabLab.js';
import { renderSocialView } from './views/social.js';
import { renderSettingsView } from './views/settings.js';
import { esc, copyText, toast, closeModal } from './utils.js';

const VIEW_TITLES = {
  today: 'Hôm nay',
  library: 'Kệ sách & Nạp tài liệu',
  practice: 'Luyện bài & Giải thích sâu',
  vocab: 'Kho từ · OpenQuiz Lab',
  social: 'Chuỗi & Bảng xếp hạng',
  settings: 'Cài đặt & Tài khoản'
};

let currentView = 'today';
let activeTutorContext = null; // { question, passageText, userAnswer, history: [] }
let activeNotesTab = 'notes';

// Expose icon refresher globally so dynamic popovers/modals can update icons
window.__refreshIcons = () => {
  try { createIcons({ icons }); } catch {}
};

const navApi = {
  go(view) {
    currentView = view;
    renderCurrentView();
  },
  goLibrary(tab, srcId) {
    setLibraryTab(tab, srcId);
    currentView = 'library';
    renderCurrentView();
  },
  goPractice(opts = {}) {
    configurePractice(opts);
    currentView = 'practice';
    renderCurrentView();
  },
  goVocab(opts = {}) {
    configureVocabLab(opts);
    currentView = 'vocab';
    renderCurrentView();
  }
};

function updateHeaderAndBadges() {
  const st = getState();
  const wrongN = getDueWrongQuestions(st).length;
  const dueN = getDueCards(st).length;
  const streak = getDisplayStreak(st);
  const hlCount = Object.values(st.highlights || {}).reduce((sum, arr) => sum + (arr?.length || 0), 0);

  document.getElementById('top-streak').textContent = streak;
  document.getElementById('top-xp').textContent = `${st.xpTotal || 0} XP`;
  document.getElementById('top-notes-count').textContent = (st.savedNotes?.length || 0) + hlCount;

  const bw = document.getElementById('badge-wrong');
  const mbw = document.getElementById('mbadge-wrong');
  bw.textContent = wrongN;
  bw.classList.toggle('hidden', wrongN === 0);
  mbw.classList.toggle('hidden', wrongN === 0);

  const bd = document.getElementById('badge-due');
  const mbd = document.getElementById('mbadge-due');
  bd.textContent = dueN;
  bd.classList.toggle('hidden', dueN === 0);
  mbd.classList.toggle('hidden', dueN === 0);

  document.getElementById('side-avatar').textContent = st.profile.avatar || '🌿';
  document.getElementById('side-name').textContent = st.profile.name || 'Bạn';

  const { status, user } = getCloudStatus();
  const syncEl = document.getElementById('side-sync-label');
  if (user) {
    syncEl.textContent = status === 'syncing' ? 'Đang đồng bộ…' : status === 'error' ? 'Lỗi đồng bộ' : 'Đã đồng bộ Cloud';
  } else {
    syncEl.textContent = 'Lưu trên máy';
  }
}

function renderCurrentView() {
  const root = document.getElementById('view-root');
  document.getElementById('topbar-title').textContent = VIEW_TITLES[currentView] || 'EngFlow 9+';
  document.getElementById('desktop-title').textContent = VIEW_TITLES[currentView] || 'EngFlow 9+';

  document.querySelectorAll('#side-nav .nav-item').forEach(b => b.classList.toggle('active', b.dataset.view === currentView));
  document.querySelectorAll('#bottom-nav .bnav-item').forEach(b => b.classList.toggle('active', b.dataset.view === currentView));

  if (currentView === 'today') renderTodayView(root, navApi);
  else if (currentView === 'library') renderLibraryView(root, navApi);
  else if (currentView === 'practice') renderPracticeView(root, navApi);
  else if (currentView === 'vocab') renderVocabLabView(root, navApi);
  else if (currentView === 'social') renderSocialView(root, navApi);
  else if (currentView === 'settings') renderSettingsView(root, navApi);

  updateHeaderAndBadges();
  window.__refreshIcons();
  window.scrollTo({ top: 0, behavior: 'instant' });
}

// ==================== AI TUTOR DRAWER ("Hỏi kỹ lại câu hỏi") ====================
function openAiTutor(question, passageText = '', userAnswer = '') {
  activeTutorContext = { question, passageText, userAnswer, history: [] };
  const ansStr = question.type === 'text' ? question.model : `${['A','B','C','D'][question.ans]}. ${question.opts?.[question.ans] || ''}`;

  document.getElementById('ai-drawer-sub').textContent = hasAiKey()
    ? 'Gemini AI · Hỏi sâu mọi khía cạnh câu này'
    : 'Chế độ giải thích sẵn (thêm Gemini Key để chat tự do)';

  activeTutorContext.history.push({
    role: 'assistant',
    text: `Câu hỏi:\n"${(question.q || '').replace(/<[^>]+>/g, '').trim()}"\n\nĐáp án chuẩn: ${ansStr}${userAnswer ? `\nBạn đã chọn: ${userAnswer}` : ''}\n\nBạn muốn mình đào sâu phần nào? Bấm nhanh gợi ý bên dưới hoặc gõ câu hỏi nhé!`
  });
  renderAiMessages();
  document.getElementById('ai-backdrop').classList.remove('hidden');
  document.getElementById('ai-drawer').classList.remove('hidden');
  window.__refreshIcons();
}

function closeAiTutor() {
  document.getElementById('ai-backdrop').classList.add('hidden');
  document.getElementById('ai-drawer').classList.add('hidden');
}

function renderAiMessages() {
  const box = document.getElementById('ai-messages');
  if (!activeTutorContext) return;
  box.innerHTML = activeTutorContext.history.map((m, idx) => `
    <div class="ai-msg ${m.role}">
      ${esc(m.text)}
      ${m.role === 'assistant' && idx > 0 ? `<div style="margin-top:7px;"><button class="chip" data-save-ai="${idx}" style="cursor:pointer;">+ Lưu vào Take Note</button></div>` : ''}
    </div>
  `).join('');
  box.scrollTop = box.scrollHeight;
  box.querySelectorAll('[data-save-ai]').forEach(b => {
    b.onclick = () => {
      const msg = activeTutorContext.history[Number(b.dataset.saveAi)];
      if (msg) {
        toggleQuestionNote(activeTutorContext.question, msg.text.slice(0, 420));
        toast('Đã lưu giải thích vào Sổ tay Take Note!');
      }
    };
  });
}

async function sendAiMessage(promptText) {
  if (!activeTutorContext || !promptText.trim()) return;
  activeTutorContext.history.push({ role: 'user', text: promptText.trim() });
  activeTutorContext.history.push({ role: 'assistant', text: '⏳ Đang phân tích kỹ...' });
  renderAiMessages();

  try {
    let reply = '';
    if (hasAiKey()) {
      reply = await askTutorAboutQuestion({
        question: activeTutorContext.question,
        passageText: activeTutorContext.passageText,
        userAnswer: activeTutorContext.userAnswer,
        history: activeTutorContext.history.slice(0, -2),
        userPrompt: promptText
      });
    } else {
      reply = localTutorFallback(activeTutorContext.question, activeTutorContext.userAnswer, promptText);
    }
    activeTutorContext.history[activeTutorContext.history.length - 1] = { role: 'assistant', text: reply };
  } catch (err) {
    activeTutorContext.history[activeTutorContext.history.length - 1] = { role: 'assistant', text: `❌ ${err.message}` };
  }
  renderAiMessages();
}

// ==================== TAKE NOTE & HIGHLIGHT DRAWER ====================
function renderNotesDrawer() {
  const st = getState();
  const notes = st.savedNotes || [];
  const allHls = Object.entries(st.highlights || {}).flatMap(([key, arr]) => (arr || []).map(h => ({ ...h, key })));

  document.getElementById('ntab-notes-c').textContent = notes.length;
  document.getElementById('ntab-hl-c').textContent = allHls.length;
  document.querySelectorAll('#notes-tabs button').forEach(b => b.classList.toggle('active', b.dataset.ntab === activeNotesTab));

  const body = document.getElementById('notes-list');
  if (activeNotesTab === 'notes') {
    body.innerHTML = notes.length
      ? notes.map(n => `
          <div class="card soft compact stack-sm" style="gap:5px;background:var(--gold-soft);border-color:rgba(176,126,14,0.24);">
            <div class="row-between">
              <span class="xs gold-text" style="font-weight:800;text-transform:uppercase;">${esc(n.title)}</span>
              <button class="xs muted" data-del-note="${esc(n.id)}">Xoá</button>
            </div>
            <div class="small" style="white-space:pre-wrap;">${esc(n.text)}</div>
          </div>`).join('')
      : '<div class="muted small" style="text-align:center;padding:30px 10px;">Chưa có ghi chú nào. Bấm <b>Take Note</b> sau mỗi câu hỏi nhé!</div>';
    body.querySelectorAll('[data-del-note]').forEach(b => {
      b.onclick = () => {
        saveState(s => { s.savedNotes = s.savedNotes.filter(x => x.id !== b.dataset.delNote); return s; });
        renderNotesDrawer();
      };
    });
  } else {
    body.innerHTML = allHls.length
      ? allHls.map(h => `
          <div class="card soft compact stack-sm" style="gap:5px;">
            <div class="row-between">
              <mark class="ef-hl" data-hl-type="${esc(h.type)}">${esc(h.text)}</mark>
              <button class="xs muted" data-del-hl-key="${esc(h.key)}" data-del-hl-id="${esc(h.id)}">Xoá</button>
            </div>
            ${h.note ? `<div class="xs muted">${esc(h.note)}</div>` : ''}
          </div>`).join('')
      : '<div class="muted small" style="text-align:center;padding:30px 10px;">Chưa có highlight nào. Bôi đen trực tiếp trên bài đọc để đánh dấu nhé!</div>';
    body.querySelectorAll('[data-del-hl-id]').forEach(b => {
      b.onclick = () => {
        saveState(s => {
          const k = b.dataset.delHlKey;
          s.highlights[k] = (s.highlights[k] || []).filter(x => x.id !== b.dataset.delHlId);
          return s;
        });
        renderNotesDrawer();
      };
    });
  }
}

function openNotesDrawer() {
  renderNotesDrawer();
  document.getElementById('notes-backdrop').classList.remove('hidden');
  document.getElementById('notes-drawer').classList.remove('hidden');
}
function closeNotesDrawer() {
  document.getElementById('notes-backdrop').classList.add('hidden');
  document.getElementById('notes-drawer').classList.add('hidden');
}

// ==================== BOOT ====================
function boot() {
  applyHighlightColors(getState().settings.highlightTypes);
  initCloud();
  initHighlighter();
  setOpenTutorHandler(openAiTutor);

  // Navigation listeners
  document.querySelectorAll('#side-nav .nav-item, #bottom-nav .bnav-item').forEach(btn => {
    btn.addEventListener('click', () => navApi.go(btn.dataset.view));
  });
  document.getElementById('sidebar-profile-btn').onclick = () => navApi.go('settings');
  document.getElementById('topbar-settings-btn').onclick = () => navApi.go('settings');
  document.getElementById('topbar-streak-btn').onclick = () => navApi.go('social');

  // Notes Drawer listeners
  document.getElementById('open-notes-btn').onclick = openNotesDrawer;
  document.getElementById('notes-close-btn').onclick = closeNotesDrawer;
  document.getElementById('notes-backdrop').onclick = closeNotesDrawer;
  document.querySelectorAll('#notes-tabs button').forEach(b => {
    b.onclick = () => { activeNotesTab = b.dataset.ntab; renderNotesDrawer(); };
  });
  document.getElementById('notes-copy-btn').onclick = () => {
    const st = getState();
    const nTxt = (st.savedNotes || []).map(n => `[${n.title}] ${n.text}`).join('\n');
    const hTxt = Object.values(st.highlights || {}).flat().map(h => `(${h.type}) ${h.text}${h.note ? ' — ' + h.note : ''}`).join('\n');
    const all = [nTxt, hTxt].filter(Boolean).join('\n\n--- HIGHLIGHT ---\n');
    if (!all) { toast('Chưa có ghi chú nào!'); return; }
    copyText(all);
  };
  document.getElementById('notes-clear-btn').onclick = () => {
    saveState(s => { if (activeNotesTab === 'notes') s.savedNotes = []; else s.highlights = {}; return s; });
    renderNotesDrawer();
    toast('Đã xoá xong.');
  };

  // AI Tutor listeners
  document.getElementById('ai-close-btn').onclick = closeAiTutor;
  document.getElementById('ai-backdrop').onclick = closeAiTutor;
  document.getElementById('ai-chips').querySelectorAll('button').forEach(b => {
    b.onclick = () => sendAiMessage(b.dataset.prompt);
  });
  document.getElementById('ai-form').onsubmit = (e) => {
    e.preventDefault();
    const inp = document.getElementById('ai-input');
    const txt = inp.value.trim();
    if (!txt) return;
    inp.value = '';
    sendAiMessage(txt);
  };

  // Modal close
  document.getElementById('modal-close-btn').onclick = closeModal;
  document.getElementById('modal-root').addEventListener('click', (e) => {
    if (e.target.id === 'modal-root') closeModal();
  });

  // Global keyboard shortcuts
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { closeModal(); closeAiTutor(); closeNotesDrawer(); }
    if (currentView === 'vocab') handleVocabKeydown(e);
  });

  // Live header updates when store or cloud status changes
  subscribe((reason) => {
    updateHeaderAndBadges();
    if (reason === 'cloud' || reason === 'profile') renderCurrentView();
  });
  onCloudStatus(() => updateHeaderAndBadges());

  renderCurrentView();
}

boot();
