// Library & Dual Smart Importer View
// Supports:
// 1. Digital Upload (Photo / PDF / DOCX / Text -> AI OCR into Quiz or OpenQuiz Vocab/PV/Colloc/WF)
// 2. Paper-First Quick Capture (Do on paper -> Quick Bubble Sheet OR Snap only wrong/unsure Qs)
// 3. AI Extra Question Generator for School Exams / V-ACT / TNTHPTQG topics
// 4. Manage custom sources, passages & cards

import { getState, saveState, getAllQuestions, getAllCards, addCustomCard, awardXP } from '../store.js';
import { parseDocumentWithAi, generateQuestionsWithAi, hasAiKey } from '../ai.js';
import { esc, uid, toast, compressImageFile, extractTextFromFile, confirmDialog } from '../utils.js';

let activeTab = 'import'; // 'shelf' | 'import' | 'paper' | 'generate'
let selectedSourceId = 'src_89';
let uploadedFiles = []; // [{ mimeType, base64, dataUrl, name }]
let bubbleCount = 40;
let bubbleUser = {}; // { [num]: 'A'|'B'|'C'|'D' }
let bubbleKey = {};  // { [num]: 'A'|'B'|'C'|'D' }
let bubbleFlag = {}; // { [num]: bool }

export function setLibraryTab(tab, srcId = null) {
  if (tab) activeTab = tab;
  if (srcId) selectedSourceId = srcId;
}

export function renderLibraryView(root, nav) {
  const st = getState();

  root.innerHTML = `
    <div class="stack">
      <div class="section-head">
        <div>
          <h1>Kệ sách &amp; Nạp tài liệu</h1>
          <p>Hỗ trợ cả 2 cách: làm trực tiếp trên web hoặc làm sách giấy trước rồi chỉ đưa câu sai lên ôn</p>
        </div>
        <div class="segmented" id="lib-tabs">
          <button class="${activeTab === 'import' ? 'active' : ''}" data-ltab="import">📸 Nạp ảnh / PDF</button>
          <button class="${activeTab === 'paper' ? 'active' : ''}" data-ltab="paper">📝 Sách giấy</button>
          <button class="${activeTab === 'generate' ? 'active' : ''}" data-ltab="generate">✨ AI tạo đề</button>
          <button class="${activeTab === 'shelf' ? 'active' : ''}" data-ltab="shelf">📚 Kệ sách</button>
        </div>
      </div>

      <div id="lib-content"></div>
    </div>
  `;

  root.querySelectorAll('[data-ltab]').forEach(b => {
    b.onclick = () => { activeTab = b.dataset.ltab; renderLibraryView(root, nav); };
  });

  const box = root.querySelector('#lib-content');
  if (activeTab === 'import') renderImportTab(box, st, nav);
  else if (activeTab === 'paper') renderPaperTab(box, st, nav);
  else if (activeTab === 'generate') renderGenerateTab(box, st, nav);
  else renderShelfTab(box, st, nav);
}

function renderImportTab(box, st, nav) {
  const aiReady = hasAiKey();
  box.innerHTML = `
    <div class="split-view">
      <div class="card stack">
        <div class="row-between">
          <h2 style="margin:0;font-family:var(--font-serif);font-size:18px;">Chụp sách / PDF / Ghi chép cô PL</h2>
          <span class="chip ${aiReady ? 'primary' : 'gold'}">${aiReady ? 'AI OCR Sẵn sàng' : 'Chưa gắn API key'}</span>
        </div>

        <div class="grid-2">
          <div class="field">
            <label>Lưu vào kệ sách</label>
            <select class="select" id="imp-source">
              ${st.sources.map(s => `<option value="${esc(s.id)}" ${s.id === selectedSourceId ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}
            </select>
          </div>
          <div class="field">
            <label>Bạn muốn tạo thành gì?</label>
            <select class="select" id="imp-mode">
              <option value="exam">Bài tập / Đề làm lại</option>
              <option value="vocab">Kho từ (PV / Colloc / WF)</option>
            </select>
          </div>
        </div>

        <label class="dropzone" id="imp-dropzone">
          <input type="file" id="imp-file" accept="image/*,.pdf,.docx,.txt,.md" multiple capture="environment" style="display:none;" />
          <i data-lucide="camera"></i>
          <strong>Chạm để chụp ảnh hoặc chọn file PDF / Word / TXT</strong>
          <span>Hỗ trợ chọn nhiều trang ảnh cùng lúc (tối ưu cho điện thoại &amp; iPad)</span>
        </label>
        <div class="preview-strip" id="imp-previews">
          ${uploadedFiles.map((f, i) => `
            <div class="preview-thumb">
              ${f.mimeType.startsWith('image/') ? `<img src="${f.dataUrl}" alt="${esc(f.name)}" />` : `<div style="padding:8px;font-size:10px;text-align:center;display:grid;place-items:center;height:100%;font-weight:700;">📄 ${esc(f.name.slice(0,14))}</div>`}
              <button type="button" data-rm-file="${i}" aria-label="Xoá">×</button>
            </div>`).join('')}
        </div>

        <div class="field">
          <label>Hoặc dán nhanh văn bản / bảng từ / bài đọc (tuỳ chọn)</label>
          <textarea class="textarea" id="imp-text" placeholder="Dán bài đọc 555 bài, câu hỏi từ đề thực chiến, hoặc danh sách từ vựng kiểu:\ncome across: tình cờ gặp\nmake good use of: tận dụng tốt"></textarea>
        </div>

        <div class="row-wrap">
          <button class="btn btn-primary" id="imp-run-ai"><i data-lucide="sparkles"></i> AI bóc tách tự động</button>
          <button class="btn btn-outline" id="imp-quick-text"><i data-lucide="zap"></i> Tách nhanh thủ công (không cần AI)</button>
        </div>
        <div id="imp-status" class="small muted"></div>
      </div>

      <div class="card soft stack">
        <h3 style="margin:0;font-family:var(--font-serif);font-size:17px;">Mẹo nạp bài siêu nhanh cho người lười</h3>
        <div class="stack-sm small" style="color:var(--ink-soft);line-height:1.6;">
          <div class="card compact"><strong>1. Bảng từ khóa cô Phạm Liễu</strong><br/>Chụp cả trang vở hoặc bảng từ → chọn <em>Kho từ</em> → AI tự phân loại <b>Vocab / Phrasal Verb / Collocation / Word Form</b> để học OpenQuiz ngay.</div>
          <div class="card compact"><strong>2. Sách 555 bài đọc hiểu</strong><br/>Chụp 1 bài đọc + câu hỏi → chọn <em>Bài tập / Đề làm lại</em> → vừa làm trên web vừa bôi đen đa màu trực tiếp trên đoạn văn.</div>
          <div class="card compact"><strong>3. Không cần AI vẫn tách nhanh được</strong><br/>Dán danh sách từ dạng <code>cụm từ: nghĩa tiếng Việt</code> (mỗi dòng 1 mục) rồi bấm <b>Tách nhanh thủ công</b>!</div>
          <div class="card compact" style="background:var(--gold-soft);border-color:rgba(176,126,14,0.25);">
            <strong>Bảo mật &amp; Bản quyền:</strong> Toàn bộ ảnh/tài liệu bạn nạp đều chỉ lưu riêng trong tài khoản của bạn, không chia sẻ công khai.
          </div>
        </div>
      </div>
    </div>
  `;

  const fileInput = box.querySelector('#imp-file');
  const statusEl = box.querySelector('#imp-status');

  const handleFiles = async (files) => {
    statusEl.textContent = '⏳ Đang nén ảnh / đọc file...';
    for (const file of files) {
      if (file.type.startsWith('image/')) {
        const comp = await compressImageFile(file);
        uploadedFiles.push(comp);
      } else if (file.type === 'application/pdf') {
        const txt = await extractTextFromFile(file);
        if (txt) {
          const ta = box.querySelector('#imp-text');
          ta.value = (ta.value ? ta.value + '\n\n' : '') + txt;
        } else {
          // Fallback send raw PDF inline to Gemini Vision
          const b64 = await compressImageFile(file);
          uploadedFiles.push(b64);
        }
      } else {
        const txt = await extractTextFromFile(file);
        if (txt) {
          const ta = box.querySelector('#imp-text');
          ta.value = (ta.value ? ta.value + '\n\n' : '') + txt;
        }
      }
    }
    toast(`Đã tải ${files.length} tệp!`);
    renderImportTab(box, getState(), nav);
  };

  fileInput.onchange = (e) => {
    if (e.target.files?.length) handleFiles([...e.target.files]);
  };
  const dz = box.querySelector('#imp-dropzone');
  dz.ondragover = (e) => { e.preventDefault(); dz.classList.add('dragover'); };
  dz.ondragleave = () => dz.classList.remove('dragover');
  dz.ondrop = (e) => {
    e.preventDefault();
    dz.classList.remove('dragover');
    if (e.dataTransfer?.files?.length) handleFiles([...e.dataTransfer.files]);
  };
  box.querySelectorAll('[data-rm-file]').forEach(b => {
    b.onclick = () => { uploadedFiles.splice(Number(b.dataset.rmFile), 1); renderImportTab(box, getState(), nav); };
  });

  // AI OCR & Parse
  box.querySelector('#imp-run-ai').onclick = async () => {
    if (!hasAiKey()) {
      toast('Vào Cài đặt → dán Gemini API key miễn phí để dùng OCR tự động nhé!', 3500);
      return;
    }
    const rawText = box.querySelector('#imp-text').value.trim();
    const srcId = box.querySelector('#imp-source').value;
    const mode = box.querySelector('#imp-mode').value;
    const srcObj = st.sources.find(s => s.id === srcId);
    if (!uploadedFiles.length && !rawText) {
      toast('Hãy chụp ảnh, tải file hoặc dán nội dung trước nhé!');
      return;
    }
    const runBtn = box.querySelector('#imp-run-ai');
    runBtn.disabled = true;
    statusEl.textContent = '⏳ AI đang đọc & bóc tách nội dung thành bài học tương tác...';
    try {
      const parsed = await parseDocumentWithAi({
        files: uploadedFiles,
        rawText,
        mode,
        sourceName: srcObj?.name || 'Tài liệu',
        onProgress: (msg) => { statusEl.textContent = msg; }
      });
      if (mode === 'vocab') {
        const cards = Array.isArray(parsed.cards) ? parsed.cards : [];
        cards.forEach(c => addCustomCard({ ...c, sourceId: srcId, word: c.phrase }));
        uploadedFiles = [];
        statusEl.innerHTML = `<span class="success-text">✅ Đã tách &amp; lưu <b>${cards.length}</b> thẻ từ/PV/Collocation/WF vào Kho từ!</span>`;
        toast(`Đã thêm ${cards.length} thẻ mới (+${cards.length * 6} XP)!`);
      } else {
        const qs = (parsed.questions || []).map(q => ({ ...q, id: uid('cq'), sourceId: srcId }));
        saveState(s => {
          if (parsed.passageText && parsed.passageText.trim().length > 40) {
            s.customPassages.unshift({
              id: uid('cp'),
              sourceId: srcId,
              kind: parsed.kind || 'reading',
              topic: srcObj?.name || 'Tài liệu tự nạp',
              title: parsed.title || 'Bài đọc mới',
              text: parsed.passageText,
              paragraphs: parsed.passageText.split(/\n+/).filter(Boolean),
              questions: qs,
              createdAt: Date.now()
            });
          } else {
            s.customQuestions.unshift(...qs);
          }
          return s;
        });
        awardXP(20);
        uploadedFiles = [];
        statusEl.innerHTML = `<span class="success-text">✅ Đã tạo bài học với <b>${qs.length} câu hỏi</b>! <button class="btn btn-primary btn-sm" id="imp-go-do" style="margin-left:8px;">Làm ngay →</button></span>`;
        box.querySelector('#imp-go-do')?.addEventListener('click', () => nav.goPractice({ mode: 'custom', sourceId: srcId }));
        toast(`Đã nạp ${qs.length} câu hỏi (+20 XP)!`);
      }
    } catch (err) {
      statusEl.innerHTML = `<span class="danger-text">❌ ${esc(err.message)}</span>`;
    } finally {
      runBtn.disabled = false;
      const pvEl = box.querySelector('#imp-previews');
      if (pvEl && uploadedFiles.length === 0) pvEl.innerHTML = '';
    }
  };

  // Manual fast split (no AI needed)
  box.querySelector('#imp-quick-text').onclick = () => {
    const raw = box.querySelector('#imp-text').value.trim();
    const srcId = box.querySelector('#imp-source').value;
    const mode = box.querySelector('#imp-mode').value;
    if (!raw) { toast('Bạn chưa dán nội dung!'); return; }

    if (mode === 'vocab') {
      const lines = raw.split('\n').map(l => l.trim()).filter(Boolean);
      let count = 0;
      lines.forEach(line => {
        const parts = line.split(/[:–—\-=]+/);
        if (parts.length >= 2) {
          const phrase = parts[0].trim();
          const meaning = parts.slice(1).join(' - ').trim();
          if (phrase && meaning) {
            const isPv = phrase.split(/\s+/).length === 2 || phrase.split(/\s+/).length === 3;
            addCustomCard({
              kind: isPv ? 'phrasal_verb' : 'vocab',
              phrase, word: phrase, meaning,
              base: isPv ? phrase.split(/\s+/)[0] : undefined,
              particle: isPv ? phrase.split(/\s+/).slice(1).join(' ') : undefined,
              sourceId: srcId
            });
            count++;
          }
        }
      });
      if (!count) toast('Gợi ý định dạng: "từ tiếng Anh: nghĩa tiếng Việt" (mỗi dòng 1 từ)');
      else {
        statusEl.innerHTML = `<span class="success-text">✅ Đã thêm nhanh <b>${count}</b> thẻ vào Kho từ OpenQuiz!</span>`;
        toast(`Đã thêm ${count} thẻ mới!`);
      }
    } else {
      saveState(s => {
        s.customPassages.unshift({
          id: uid('cp'),
          sourceId: srcId,
          kind: 'reading',
          topic: st.sources.find(x => x.id === srcId)?.name || 'Tài liệu',
          title: raw.slice(0, 42).replace(/\n/g, ' ') + '…',
          text: raw,
          paragraphs: raw.split(/\n+/).filter(Boolean),
          questions: [],
          createdAt: Date.now()
        });
        return s;
      });
      awardXP(10);
      statusEl.innerHTML = `<span class="success-text">✅ Đã lưu bài đọc vào Kệ sách để bôi đen highlight &amp; thêm ghi chú!</span>`;
      toast('Đã lưu bài đọc (+10 XP)!');
    }
  };
}

function renderPaperTab(box, st, nav) {
  const letters = ['A', 'B', 'C', 'D'];
  box.innerHTML = `
    <div class="stack">
      <div class="card stack">
        <div class="row-between">
          <div>
            <h2 style="margin:0;font-family:var(--font-serif);font-size:18px;">Chế độ Làm sách giấy → Chỉ ôn câu sai</h2>
            <p class="small muted" style="margin:3px 0 0;">Làm đề Thực chiến 7–8đ / 8–9đ trên giấy xong, tô nhanh đáp án &amp; tích những câu sai/phân vân để hệ thống lưu lại sửa sâu.</p>
          </div>
          <div class="row-wrap">
            <select class="select" id="paper-src" style="width:auto;">
              ${st.sources.map(s => `<option value="${esc(s.id)}">${esc(s.name)}</option>`).join('')}
            </select>
            <select class="select" id="paper-count" style="width:auto;">
              <option value="20" ${bubbleCount === 20 ? 'selected' : ''}>20 câu (V-ACT)</option>
              <option value="40" ${bubbleCount === 40 ? 'selected' : ''}>40 câu (TNTHPTQG)</option>
              <option value="50" ${bubbleCount === 50 ? 'selected' : ''}>50 câu (Đề trường)</option>
            </select>
          </div>
        </div>

        <div class="grid-2">
          <div class="field"><label>Tên đề / Trang sách</label><input class="input" id="paper-title" placeholder="VD: Đề 04 Thực chiến 8-9đ (tr.42)" /></div>
          <div class="field"><label>Dán nhanh chuỗi đáp án đúng để tự chấm (tuỳ chọn)</label><input class="input" id="paper-key-str" placeholder="VD: ABCDABCD..." /></div>
        </div>

        <div class="row-wrap">
          <button class="btn btn-soft btn-sm" id="paper-grade-key"><i data-lucide="check-check"></i> Chấm với đáp án</button>
          <button class="btn btn-primary btn-sm" id="paper-save-session"><i data-lucide="save"></i> Lưu phiên &amp; Đưa câu sai vào Kho ôn</button>
          <button class="btn btn-ghost btn-sm" id="paper-clear">Xoá phiếu</button>
        </div>

        <div class="bubble-grid" id="bubble-grid">
          ${Array.from({ length: bubbleCount }, (_, i) => {
            const n = i + 1;
            const u = bubbleUser[n];
            const k = bubbleKey[n];
            const flagged = bubbleFlag[n] || (u && k && u !== k);
            return `
              <div class="bubble-row">
                <span class="qnum">${n}</span>
                <div class="bubble-opts">
                  ${letters.map(l => {
                    let cls = '';
                    if (k && l === k) cls = 'correct';
                    else if (u === l && k && u !== k) cls = 'wrong';
                    else if (u === l) cls = 'picked';
                    return `<button class="bubble-btn ${cls}" data-bn="${n}" data-bl="${l}">${l}</button>`;
                  }).join('')}
                </div>
                <button class="bubble-flag ${flagged ? 'on' : ''}" data-bf="${n}" title="Đánh dấu câu sai / phân vân">⚑</button>
              </div>`;
          }).join('')}
        </div>
      </div>

      <!-- Recent Paper Captures -->
      <div class="card stack-sm">
        <h3 style="margin:0;font-family:var(--font-serif);font-size:17px;">Lịch sử sửa bài sách giấy (${st.paperCaptures.length})</h3>
        ${st.paperCaptures.length ? st.paperCaptures.map(p => `
          <div class="card soft compact row-between">
            <div>
              <strong>${esc(p.title)}</strong>
              <div class="xs muted">${esc(p.date)} · ${p.wrongNums.length} câu cần xem lại: ${p.wrongNums.length ? p.wrongNums.map(n => `<b>#${n}</b>`).join(', ') : 'Xuất sắc!'}</div>
            </div>
            <div class="row" style="gap:8px;">
              ${p.score !== null ? `<span class="chip ${p.score >= 8 ? 'primary' : 'gold'}">${p.score.toFixed(1)}đ</span>` : ''}
              <button class="btn btn-soft btn-sm" data-snap-wrong="${esc(p.id)}">📸 Chụp câu sai</button>
            </div>
          </div>`).join('') : '<p class="small muted" style="margin:0;">Chưa có phiên nào. Tô nhanh câu sai bên trên là xong!</p>'}
      </div>
    </div>
  `;

  box.querySelector('#paper-count').onchange = (e) => { bubbleCount = Number(e.target.value); renderPaperTab(box, st, nav); };
  box.querySelectorAll('[data-bn]').forEach(b => {
    b.onclick = () => {
      const n = Number(b.dataset.bn);
      const l = b.dataset.bl;
      bubbleUser[n] = bubbleUser[n] === l ? undefined : l;
      renderPaperTab(box, st, nav);
    };
  });
  box.querySelectorAll('[data-bf]').forEach(b => {
    b.onclick = () => {
      const n = Number(b.dataset.bf);
      bubbleFlag[n] = !bubbleFlag[n];
      renderPaperTab(box, st, nav);
    };
  });
  box.querySelector('#paper-grade-key').onclick = () => {
    const str = box.querySelector('#paper-key-str').value.toUpperCase().replace(/[^ABCD]/g, '');
    if (!str.length) { toast('Hãy dán chuỗi đáp án A/B/C/D trước nhé!'); return; }
    bubbleKey = {};
    [...str].slice(0, bubbleCount).forEach((ch, idx) => { bubbleKey[idx + 1] = ch; });
    renderPaperTab(box, st, nav);
    toast(`Đã đối chiếu ${Math.min(str.length, bubbleCount)} câu!`);
  };
  box.querySelector('#paper-clear').onclick = () => { bubbleUser = {}; bubbleKey = {}; bubbleFlag = {}; renderPaperTab(box, st, nav); };
  box.querySelector('#paper-save-session').onclick = () => {
    const title = box.querySelector('#paper-title').value.trim() || `Phiếu giấy ${new Date().toLocaleDateString('vi-VN')}`;
    const srcId = box.querySelector('#paper-src').value;
    const wrongNums = [];
    let graded = 0, right = 0;
    for (let n = 1; n <= bubbleCount; n++) {
      if (bubbleKey[n] && bubbleUser[n]) {
        graded++;
        if (bubbleKey[n] === bubbleUser[n]) right++;
        else wrongNums.push(n);
      } else if (bubbleFlag[n]) {
        wrongNums.push(n);
      }
    }
    const score = graded ? (right / graded) * 10 : null;
    saveState(s => {
      s.paperCaptures.unshift({
        id: uid('pc'),
        title,
        sourceId: srcId,
        date: new Date().toLocaleDateString('vi-VN'),
        total: bubbleCount,
        wrongNums,
        score
      });
      return s;
    });
    awardXP(15 + (graded > 0 ? 15 : 0));
    toast(`Đã lưu "${title}" (${wrongNums.length} câu cần xem lại) · +15 XP!`);
    renderPaperTab(box, getState(), nav);
  };
  box.querySelectorAll('[data-snap-wrong]').forEach(b => {
    b.onclick = () => {
      activeTab = 'import';
      renderLibraryView(rootForNav(box), nav);
    };
  });
}

function rootForNav(el) {
  return document.getElementById('view-root') || el;
}

function renderGenerateTab(box, st, nav) {
  box.innerHTML = `
    <div class="card stack" style="max-width:740px;">
      <div>
        <h2 style="margin:0;font-family:var(--font-serif);font-size:19px;">AI tạo thêm câu hỏi theo yêu cầu (Kiểm tra trường / V-ACT / TNTHPTQG)</h2>
        <p class="small muted" style="margin:4px 0 0;">Chỉ cần ghi chủ đề (vd: "MĐQH rút gọn HK2", "Collocation môi trường", "Tìm lỗi sai thì") + chọn độ khó → AI sinh đề luyện ngay.</p>
      </div>
      <div class="grid-2">
        <div class="field"><label>Chủ đề / Nội dung ôn</label><input class="input" id="gen-topic" placeholder="VD: Collocation chủ đề Giáo dục & Môi trường" /></div>
        <div class="field">
          <label>Lưu vào kệ sách</label>
          <select class="select" id="gen-src">
            ${st.sources.map(s => `<option value="${esc(s.id)}" ${s.id === 'src_school' ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}
          </select>
        </div>
      </div>
      <div class="grid-3">
        <div class="field">
          <label>Dạng câu hỏi</label>
          <select class="select" id="gen-format">
            <option value="mcq">Trắc nghiệm ngữ cảnh (TNTHPT)</option>
            <option value="error_spot">Tìm lỗi sai (chuẩn V-ACT)</option>
            <option value="arrangement">Sắp xếp câu / hội thoại</option>
            <option value="wordform_text">Word Form tự luận (Trên trường)</option>
            <option value="rewrite">Viết lại câu (Trên trường)</option>
          </select>
        </div>
        <div class="field">
          <label>Mức độ khó</label>
          <select class="select" id="gen-diff">
            <option value="6-7đ">Cơ bản (6–7đ)</option>
            <option value="7-8đ">Trung bình khá (7–8đ)</option>
            <option value="8-9đ" selected>Mục tiêu 8–9đ</option>
            <option value="9+ vận dụng cao">Bẫy khó 9+</option>
          </select>
        </div>
        <div class="field">
          <label>Số câu</label>
          <select class="select" id="gen-count">
            <option value="5">5 câu</option>
            <option value="8">8 câu</option>
            <option value="10">10 câu</option>
          </select>
        </div>
      </div>
      <div class="field">
        <label>Ghi chú / cấu trúc từ đề cương cô dặn (tuỳ chọn)</label>
        <textarea class="textarea" id="gen-notes" style="min-height:70px;" placeholder="VD: Bám sát phân biệt economic vs economical, make vs do, cấu trúc câu điều kiện loại 3..."></textarea>
      </div>
      <div class="row-wrap">
        <button class="btn btn-primary" id="gen-run"><i data-lucide="sparkles"></i> Tạo câu hỏi ngay</button>
        <span class="xs muted">${hasAiKey() ? 'Sử dụng Gemini key cá nhân của bạn.' : '⚠️ Hãy dán Gemini API key trong tab Cài đặt trước nhé.'}</span>
      </div>
      <div id="gen-status" class="small"></div>
    </div>
  `;

  box.querySelector('#gen-run').onclick = async () => {
    const status = box.querySelector('#gen-status');
    const topic = box.querySelector('#gen-topic').value.trim();
    if (!topic) { toast('Bạn chưa nhập chủ đề!'); return; }
    if (!hasAiKey()) { toast('Chưa có Gemini API key! Mở tab Cài đặt để thêm nhé.'); return; }
    status.textContent = '⏳ AI đang biên soạn câu hỏi kèm giải thích bẫy...';
    try {
      const res = await generateQuestionsWithAi({
        topic,
        format: box.querySelector('#gen-format').value,
        difficulty: box.querySelector('#gen-diff').value,
        count: Number(box.querySelector('#gen-count').value),
        notes: box.querySelector('#gen-notes').value.trim()
      });
      const srcId = box.querySelector('#gen-src').value;
      const qs = (res.questions || []).map(q => ({ ...q, id: uid('aiq'), sourceId: srcId, cat: 'custom' }));
      saveState(s => { s.customQuestions.unshift(...qs); return s; });
      awardXP(15);
      status.innerHTML = `<span class="success-text">✅ Đã tạo thành công <b>${qs.length} câu hỏi</b>! <button class="btn btn-primary btn-sm" id="gen-practice-now" style="margin-left:8px;">Làm ngay →</button></span>`;
      box.querySelector('#gen-practice-now')?.addEventListener('click', () => nav.goPractice({ mode: 'custom', sourceId: srcId }));
      toast(`Đã sinh ${qs.length} câu hỏi mới (+15 XP)!`);
    } catch (err) {
      status.innerHTML = `<span class="danger-text">❌ ${esc(err.message)}</span>`;
    }
  };
}

function renderShelfTab(box, st, nav) {
  const allQs = getAllQuestions(st);
  const allCards = getAllCards(st);

  box.innerHTML = `
    <div class="stack">
      <div class="grid-3">
        ${st.sources.map(src => {
          const qc = allQs.filter(q => q.sourceId === src.id).length;
          const cc = allCards.filter(c => c.sourceId === src.id).length;
          const pc = (st.customPassages || []).filter(p => p.sourceId === src.id).length;
          return `
            <div class="card book-card">
              <div class="book-top">
                <div class="book-icon" style="background:${esc(src.color)}"><i data-lucide="${esc(src.icon || 'book-open')}"></i></div>
                <span class="chip">${esc(src.short)}</span>
              </div>
              <div>
                <h3>${esc(src.name)}</h3>
                <p>${esc(src.desc)}</p>
              </div>
              <div class="book-counts">
                <span>${qc} câu</span>
                <span>${pc} bài đọc</span>
                <span>${cc} thẻ</span>
              </div>
              <div class="row" style="gap:6px;margin-top:6px;">
                <button class="btn btn-soft btn-sm" style="flex:1;" data-do-src="${esc(src.id)}">Luyện câu</button>
                <button class="btn btn-outline btn-sm" style="flex:1;" data-vocab-src="${esc(src.id)}">Ôn thẻ</button>
              </div>
            </div>`;
        }).join('')}
      </div>

      ${st.customPassages.length ? `
      <div class="card stack-sm">
        <h3 style="margin:0;font-family:var(--font-serif);font-size:17px;">Bài đọc bạn đã nạp (${st.customPassages.length})</h3>
        ${st.customPassages.map(p => `
          <div class="card soft compact row-between">
            <div>
              <strong>${esc(p.title)}</strong>
              <div class="xs muted">${(p.questions || []).length} câu hỏi · Bôi đen được ngay trong tab Luyện bài</div>
            </div>
            <div class="row" style="gap:6px;">
              <button class="btn btn-primary btn-sm" data-open-passage="${esc(p.id)}">Mở bài</button>
              <button class="btn btn-ghost btn-sm danger-text" data-del-passage="${esc(p.id)}">Xoá</button>
            </div>
          </div>`).join('')}
      </div>` : ''}
    </div>
  `;

  box.querySelectorAll('[data-do-src]').forEach(b => {
    b.onclick = () => nav.goPractice({ mode: 'custom', sourceId: b.dataset.doSrc });
  });
  box.querySelectorAll('[data-vocab-src]').forEach(b => {
    b.onclick = () => nav.goVocab({ sourceId: b.dataset.vocabSrc });
  });
  box.querySelectorAll('[data-open-passage]').forEach(b => {
    b.onclick = () => nav.goPractice({ mode: 'reading', passageId: b.dataset.openPassage });
  });
  box.querySelectorAll('[data-del-passage]').forEach(b => {
    b.onclick = () => confirmDialog('Xoá bài đọc?', 'Bài đọc và câu hỏi đi kèm sẽ bị xoá khỏi tài khoản này.', () => {
      saveState(s => { s.customPassages = s.customPassages.filter(p => p.id !== b.dataset.delPassage); return s; });
      renderShelfTab(box, getState(), nav);
    }, 'Xoá', true);
  });
}
