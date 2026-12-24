// Persistent Multi-color Highlighter + Sticky Note + 1-Tap AI Lookup -> OpenQuiz Deck
import { getState, saveState, addCustomCard } from './store.js';
import { lookupPhraseWithAi, hasAiKey } from './ai.js';
import { esc, uid, toast, openModal, speakText } from './utils.js';

let activeSelection = null; // { targetKey, text, context, rect }
let onHighlightChangeCb = null;

export function setOnHighlightChange(cb) {
  onHighlightChangeCb = cb;
}

// Render plain text (with optional <u> underline) injecting saved highlights cleanly
export function renderHighlightedText(rawText, targetKey, { allowU = false } = {}) {
  const list = getState().highlights?.[targetKey] || [];
  let html = allowU
    ? esc(rawText).replace(/&lt;u&gt;/g, '<u>').replace(/&lt;\/u&gt;/g, '</u>')
    : esc(rawText);

  // Sort longest phrase first so nested matches don't break cleanly
  const sorted = [...list].sort((a, b) => (b.text?.length || 0) - (a.text?.length || 0));
  const used = new Set();

  sorted.forEach(h => {
    const phrase = h.text?.trim();
    if (!phrase || used.has(phrase.toLowerCase())) return;
    used.add(phrase.toLowerCase());
    const escapedPhrase = esc(phrase).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const re = new RegExp(`(?<!<[^>]*)(${escapedPhrase})`, 'i');
    const noteCls = h.note ? ' has-note' : '';
    const titleAttr = h.note ? esc(h.note) : 'Chạm để xem / ghi chú / thêm vào Kho từ';
    html = html.replace(
      re,
      `<mark class="ef-hl${noteCls}" data-hl-id="${esc(h.id)}" data-hl-key="${esc(targetKey)}" data-hl-type="${esc(h.type)}" title="${titleAttr}">$1</mark>`
    );
  });

  return html.replace(/\n/g, '<br>');
}

export function initHighlighter() {
  const toolbar = document.getElementById('hl-toolbar');
  const swatches = document.getElementById('hl-swatches');
  const editPop = document.getElementById('hl-edit-popover');

  const hideToolbar = () => toolbar.classList.add('hidden');
  const hideEditPop = () => editPop.classList.add('hidden');

  const renderSwatches = () => {
    const types = getState().settings.highlightTypes || [];
    swatches.innerHTML = types.map(t =>
      `<button type="button" class="hl-swatch" data-type="${esc(t.id)}" title="${esc(t.label)}" style="background:${esc(t.color)}"></button>`
    ).join('');
    swatches.querySelectorAll('.hl-swatch').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (!activeSelection) return;
        saveHighlight(activeSelection.targetKey, activeSelection.text, btn.dataset.type, '', activeSelection.context);
        hideToolbar();
        window.getSelection()?.removeAllRanges();
        activeSelection = null;
      });
    });
  };

  const handleSelection = () => {
    const sel = window.getSelection();
    if (!sel || sel.isCollapsed) return;
    const text = sel.toString().trim();
    if (!text || text.length < 2 || text.length > 140) return;

    const anchorNode = sel.anchorNode;
    const host = (anchorNode?.nodeType === 1 ? anchorNode : anchorNode?.parentElement)?.closest?.('[data-hl-target]');
    if (!host) return;

    const rect = sel.getRangeAt(0).getBoundingClientRect();
    if (!rect || (rect.width === 0 && rect.height === 0)) return;

    const targetKey = host.dataset.hlTarget;
    const context = (host.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 260);
    activeSelection = { targetKey, text, context, rect };

    renderSwatches();
    const top = Math.max(12, rect.top - 52);
    const left = Math.min(window.innerWidth - 150, Math.max(150, rect.left + rect.width / 2));
    toolbar.style.top = `${top}px`;
    toolbar.style.left = `${left}px`;
    toolbar.classList.remove('hidden');
    hideEditPop();
  };

  document.addEventListener('mouseup', () => setTimeout(handleSelection, 20));
  document.addEventListener('touchend', () => setTimeout(handleSelection, 120));

  document.getElementById('hl-close-btn').addEventListener('click', () => {
    hideToolbar();
    activeSelection = null;
  });

  document.getElementById('hl-ask-btn').addEventListener('click', () => {
    if (!activeSelection) return;
    const { targetKey, text, context } = activeSelection;
    hideToolbar();
    window.getSelection()?.removeAllRanges();
    activeSelection = null;
    openHighlightSaveModal({ targetKey, text, context });
  });

  // Clicking an existing <mark class="ef-hl"> opens edit popover
  document.addEventListener('click', (e) => {
    const mark = e.target.closest?.('mark.ef-hl');
    if (mark) {
      e.stopPropagation();
      const key = mark.dataset.hlKey;
      const id = mark.dataset.hlId;
      const hl = (getState().highlights?.[key] || []).find(x => x.id === id);
      if (!hl) return;
      openEditPopover(mark, key, hl);
      return;
    }
    if (!e.target.closest?.('#hl-edit-popover') && !e.target.closest?.('#hl-toolbar')) {
      hideEditPop();
    }
  });
}

function saveHighlight(targetKey, text, type, note = '', context = '', sentToDeck = false) {
  let item = null;
  saveState(st => {
    if (!st.highlights[targetKey]) st.highlights[targetKey] = [];
    const existing = st.highlights[targetKey].find(x => x.text.toLowerCase() === text.toLowerCase());
    if (existing) {
      existing.type = type;
      if (note) existing.note = note;
      if (sentToDeck) existing.sentToDeck = true;
      item = existing;
    } else {
      item = { id: uid('hl'), text, type, note, context, sentToDeck, createdAt: Date.now() };
      st.highlights[targetKey].push(item);
    }
    return st;
  });
  const tObj = getState().settings.highlightTypes.find(t => t.id === type);
  toast(`Đã highlight (${tObj?.label || type}): "${text.slice(0, 28)}"`);
  if (onHighlightChangeCb) onHighlightChangeCb();
  return item;
}

function openEditPopover(markEl, targetKey, hl) {
  const pop = document.getElementById('hl-edit-popover');
  const types = getState().settings.highlightTypes || [];
  const r = markEl.getBoundingClientRect();

  pop.innerHTML = `
    <div class="row-between" style="margin-bottom:8px;">
      <strong style="font-size:13.5px;max-width:210px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(hl.text)}</strong>
      <button class="tts-btn" id="pop-speak"><i data-lucide="volume-2"></i>Nghe</button>
    </div>
    <div class="row-wrap" style="margin-bottom:10px;">
      ${types.map(t => `<button class="hl-swatch" data-pop-type="${esc(t.id)}" title="${esc(t.label)}" style="background:${esc(t.color)};${t.id === hl.type ? 'outline:2px solid var(--ink);outline-offset:1px;' : ''}"></button>`).join('')}
    </div>
    <textarea class="textarea" id="pop-note" style="min-height:64px;font-size:12.5px;" placeholder="Ghi chú nghĩa / bẫy ngay trên highlight này...">${esc(hl.note || '')}</textarea>
    <div class="row-between" style="margin-top:9px;">
      <button class="btn btn-danger-soft btn-sm" id="pop-del">Xoá</button>
      <div class="row" style="gap:6px;">
        <button class="btn btn-soft btn-sm" id="pop-to-deck">${hl.sentToDeck ? 'Đã lưu từ' : '+ Kho từ'}</button>
        <button class="btn btn-primary btn-sm" id="pop-save">Lưu</button>
      </div>
    </div>
  `;

  const top = Math.min(window.innerHeight - 250, Math.max(12, r.bottom + 8));
  const left = Math.min(window.innerWidth - 336, Math.max(12, r.left));
  pop.style.top = `${top}px`;
  pop.style.left = `${left}px`;
  pop.classList.remove('hidden');
  if (window.__refreshIcons) window.__refreshIcons();

  pop.querySelector('#pop-speak').onclick = () => speakText(hl.text, getState().profile.accent);
  pop.querySelectorAll('[data-pop-type]').forEach(b => {
    b.onclick = () => {
      saveState(st => {
        const it = (st.highlights[targetKey] || []).find(x => x.id === hl.id);
        if (it) it.type = b.dataset.popType;
        return st;
      });
      hl.type = b.dataset.popType;
      pop.classList.add('hidden');
      if (onHighlightChangeCb) onHighlightChangeCb();
    };
  });
  pop.querySelector('#pop-save').onclick = () => {
    const note = pop.querySelector('#pop-note').value.trim();
    saveState(st => {
      const it = (st.highlights[targetKey] || []).find(x => x.id === hl.id);
      if (it) it.note = note;
      return st;
    });
    pop.classList.add('hidden');
    toast('Đã lưu ghi chú highlight!');
    if (onHighlightChangeCb) onHighlightChangeCb();
  };
  pop.querySelector('#pop-del').onclick = () => {
    saveState(st => {
      st.highlights[targetKey] = (st.highlights[targetKey] || []).filter(x => x.id !== hl.id);
      return st;
    });
    pop.classList.add('hidden');
    toast('Đã xoá highlight.');
    if (onHighlightChangeCb) onHighlightChangeCb();
  };
  pop.querySelector('#pop-to-deck').onclick = () => {
    pop.classList.add('hidden');
    openHighlightSaveModal({ targetKey, text: hl.text, context: hl.context || '', existingType: hl.type, existingNote: hl.note || '' });
  };
}

// Smart Modal: Lookup phrase (with AI if key set) -> Highlight + Send directly to OpenQuiz SRS Deck!
export function openHighlightSaveModal({ targetKey, text, context = '', existingType = 'vocab', existingNote = '' }) {
  const types = getState().settings.highlightTypes || [];
  const guessedDeck = text.trim().includes(' ') ? (text.split(/\s+/).length <= 3 ? 'phrasal_verb' : 'collocation') : 'vocab';
  const initType = existingType || guessedDeck;

  openModal({
    title: 'Tra nghĩa & Đẩy vào Kho từ SRS',
    bodyHtml: `
      <div class="row-between">
        <strong class="serif" style="font-size:20px;">${esc(text)}</strong>
        <button class="tts-btn" id="hlm-speak"><i data-lucide="volume-2"></i>Phát âm</button>
      </div>
      ${context ? `<div class="card soft compact small muted" style="font-style:italic;">"${esc(context.slice(0, 180))}"</div>` : ''}
      <div id="hlm-ai-status" class="small muted">${hasAiKey() ? '⏳ Có thể bấm nút để AI tự phân tích & điền nghĩa.' : '💡 Chưa thêm Gemini API key — bạn nhập nghĩa nhanh hoặc thêm key trong Cài đặt để AI tự tra.'}</div>
      <div class="grid-2">
        <div class="field">
          <label>Phân loại highlight &amp; ngăn học</label>
          <select class="select" id="hlm-type">
            ${types.map(t => `<option value="${esc(t.id)}" ${t.id === initType ? 'selected' : ''}>${esc(t.label)}</option>`).join('')}
          </select>
        </div>
        <div class="field">
          <label>IPA (tuỳ chọn)</label>
          <input class="input" id="hlm-ipa" placeholder="/.../" />
        </div>
      </div>
      <div class="field">
        <label>Nghĩa tiếng Việt sát ngữ cảnh</label>
        <input class="input" id="hlm-meaning" value="${esc(existingNote)}" placeholder="VD: tình cờ bắt gặp / nâng cao nhận thức..." />
      </div>
      <div class="grid-2">
        <div class="field">
          <label>Từ đồng nghĩa / bẫy (tuỳ chọn)</label>
          <input class="input" id="hlm-syn" placeholder="VD: run into · make/do" />
        </div>
        <div class="field">
          <label>Ghi chú ngắn / giới từ đi kèm</label>
          <input class="input" id="hlm-note" placeholder="VD: + V-ing / cẩn thận bẫy" />
        </div>
      </div>
      <div class="row-wrap" id="hlm-extra-pv" style="display:none;">
        <div class="field" style="flex:1;"><label>Động từ gốc (PV)</label><input class="input" id="hlm-base" placeholder="come" /></div>
        <div class="field" style="flex:1;"><label>Giới từ (PV)</label><input class="input" id="hlm-particle" placeholder="across" /></div>
      </div>
      <button class="btn btn-soft btn-sm" id="hlm-ai-btn" ${hasAiKey() ? '' : 'disabled'}><i data-lucide="sparkles"></i>AI tự tra nghĩa &amp; phân loại</button>
    `,
    footerHtml: `
      <button class="btn btn-outline btn-sm" id="hlm-cancel">Huỷ</button>
      <button class="btn btn-primary btn-sm" id="hlm-save"><i data-lucide="plus"></i>Highlight &amp; Lưu vào SRS</button>
    `,
    onMount: (root, close) => {
      const typeEl = root.querySelector('#hlm-type');
      const extraPv = root.querySelector('#hlm-extra-pv');
      const syncPvVis = () => {
        extraPv.style.display = typeEl.value === 'phrasal_verb' ? 'flex' : 'none';
        if (typeEl.value === 'phrasal_verb' && !root.querySelector('#hlm-base').value) {
          const parts = text.trim().split(/\s+/);
          if (parts.length >= 2) {
            root.querySelector('#hlm-base').value = parts[0];
            root.querySelector('#hlm-particle').value = parts.slice(1).join(' ');
          }
        }
      };
      syncPvVis();
      typeEl.onchange = syncPvVis;

      root.querySelector('#hlm-speak').onclick = () => speakText(text, getState().profile.accent);
      root.querySelector('#hlm-cancel').onclick = close;

      root.querySelector('#hlm-ai-btn').onclick = async () => {
        const stEl = root.querySelector('#hlm-ai-status');
        stEl.textContent = '⏳ AI đang phân tích cụm từ...';
        try {
          const info = await lookupPhraseWithAi(text, context);
          if (info.kind && types.some(t => t.id === info.kind)) typeEl.value = info.kind;
          root.querySelector('#hlm-ipa').value = info.ipa || '';
          root.querySelector('#hlm-meaning').value = info.meaning || '';
          root.querySelector('#hlm-syn').value = info.syn || info.verbTrap || '';
          root.querySelector('#hlm-note').value = info.note || '';
          if (info.base) root.querySelector('#hlm-base').value = info.base;
          if (info.particle) root.querySelector('#hlm-particle').value = info.particle;
          syncPvVis();
          stEl.textContent = '✅ AI đã điền xong! Kiểm tra rồi bấm Lưu nhé.';
        } catch (err) {
          stEl.textContent = `❌ ${err.message}`;
        }
      };

      root.querySelector('#hlm-save').onclick = () => {
        const tId = typeEl.value;
        const meaning = root.querySelector('#hlm-meaning').value.trim() || 'Cần bổ sung nghĩa';
        const ipa = root.querySelector('#hlm-ipa').value.trim();
        const syn = root.querySelector('#hlm-syn').value.trim();
        const note = root.querySelector('#hlm-note').value.trim();
        const deckKind = tId === 'grammar_trap' ? 'vocab' : tId;

        if (targetKey) {
          saveHighlight(targetKey, text, tId, `${meaning}${note ? ' · ' + note : ''}`, context, true);
        }

        const card = {
          kind: deckKind,
          phrase: text,
          word: text,
          ipa,
          meaning,
          example: context || '',
          syn,
          note,
          sourceId: 'src_vocab'
        };
        if (deckKind === 'phrasal_verb') {
          const parts = text.trim().split(/\s+/);
          card.base = root.querySelector('#hlm-base').value.trim() || parts[0] || text;
          card.particle = root.querySelector('#hlm-particle').value.trim() || parts.slice(1).join(' ');
        }
        if (deckKind === 'collocation') {
          card.cueVi = meaning;
          card.verbTrap = syn;
        }
        addCustomCard(card);
        toast(`Đã đẩy "${text}" vào Kho từ SRS (+6 XP)!`);
        close();
      };
    }
  });
}
