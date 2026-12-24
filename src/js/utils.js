// Shared helpers: escaping, answer normalization, TTS pronunciation, dates, modals, toasts

export function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
}

export function allowUnderline(s) {
  return esc(s)
    .replace(/&lt;u&gt;/g, '<u>')
    .replace(/&lt;\/u&gt;/g, '</u>')
    .replace(/\n/g, '<br>');
}

export function uid(prefix = 'id') {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export function norm(s) {
  let t = String(s || '')
    .toLowerCase()
    .replace(/[’‘`]/g, "'")
    .replace(/[.,!?;:"()]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  const contractions = [
    [/\bcan't\b/g, 'cannot'], [/\bcan not\b/g, 'cannot'],
    [/\bwon't\b/g, 'will not'], [/\bdon't\b/g, 'do not'], [/\bdoesn't\b/g, 'does not'],
    [/\bdidn't\b/g, 'did not'], [/\bisn't\b/g, 'is not'], [/\baren't\b/g, 'are not'],
    [/\bwasn't\b/g, 'was not'], [/\bweren't\b/g, 'were not'], [/\bhaven't\b/g, 'have not'],
    [/\bhasn't\b/g, 'has not'], [/\bhadn't\b/g, 'had not'], [/\bcouldn't\b/g, 'could not'],
    [/\bwouldn't\b/g, 'would not'], [/\bshouldn't\b/g, 'should not'],
    [/\bi've\b/g, 'i have'], [/\bi'm\b/g, 'i am'], [/\bit's\b/g, 'it is'],
    [/\bthat's\b/g, 'that is'], [/\bthere's\b/g, 'there is']
  ];
  for (const [re, rep] of contractions) t = t.replace(re, rep);

  const ukus = [
    [/isations\b/g, 'izations'], [/isation\b/g, 'ization'],
    [/ises\b/g, 'izes'], [/ised\b/g, 'ized'], [/ising\b/g, 'izing'], [/ise\b/g, 'ize'],
    [/\bneighbourhoods?\b/g, m => m.replace('neighbourhood', 'neighborhood')],
    [/\btravelling\b/g, 'traveling'], [/\btravelled\b/g, 'traveled'],
    [/\bcentres?\b/g, m => m.replace('centre', 'center')],
    [/\bprogrammes?\b/g, m => m.replace('programme', 'program')],
    [/\bfavourites?\b/g, m => m.replace('favourite', 'favorite')],
    [/\bcolours?\b/g, m => m.replace('colour', 'color')],
    [/\bbehaviours?\b/g, m => m.replace('behaviour', 'behavior')],
    [/\blabours?\b/g, m => m.replace('labour', 'labor')]
  ];
  for (const [re, rep] of ukus) t = t.replace(re, rep);
  return t.replace(/\s+/g, ' ').trim();
}

export function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function shuffleMcq(q) {
  if (!q || q.type === 'text' || !Array.isArray(q.opts)) return q;
  if (q.opts.some(o => /\b(both|all of the above|b and c|a and b|c and d)\b/i.test(String(o)))) return q;
  const pairs = q.opts.map((text, idx) => ({ text, ok: idx === q.ans }));
  const sh = shuffle(pairs);
  return { ...q, opts: sh.map(p => p.text), ans: sh.findIndex(p => p.ok) };
}

export function todayKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function weekKey(date = new Date()) {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const wk = Math.ceil((((d - yearStart) / 86400000) + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(wk).padStart(2, '0')}`;
}

export function monthKey(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

export function daysUntil(dateStr) {
  if (!dateStr) return null;
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  const target = new Date(dateStr + 'T00:00:00');
  if (Number.isNaN(target.getTime())) return null;
  return Math.ceil((target - now) / 86400000);
}

export function formatDateVi(iso) {
  if (!iso) return '';
  try {
    const d = new Date(iso);
    return d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });
  } catch { return iso; }
}

// Compute readable dark/light text color for any custom highlight hex background
export function contrastTextForHex(hex) {
  const clean = String(hex || '#FDE047').replace('#', '');
  const full = clean.length === 3 ? clean.split('').map(c => c + c).join('') : clean;
  const r = parseInt(full.slice(0, 2), 16) || 253;
  const g = parseInt(full.slice(2, 4), 16) || 224;
  const b = parseInt(full.slice(4, 6), 16) || 71;
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return lum > 0.58 ? '#18212C' : '#FFFFFF';
}

// Built-in Pronunciation Audio (Web Speech API, zero cost, US/UK switch)
export function speakText(text, accent = 'en-US') {
  if (!('speechSynthesis' in window)) {
    toast('Trình duyệt chưa hỗ trợ đọc phát âm.');
    return;
  }
  try {
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(String(text || '').replace(/<[^>]+>/g, ''));
    u.lang = accent;
    u.rate = 0.94;
    const voices = window.speechSynthesis.getVoices();
    const match = voices.find(v => v.lang.toLowerCase().startsWith(accent.toLowerCase())) ||
                  voices.find(v => v.lang.toLowerCase().startsWith('en'));
    if (match) u.voice = match;
    window.speechSynthesis.speak(u);
  } catch {
    toast('Không phát được âm thanh lúc này.');
  }
}

// Toast
let toastTimer = null;
export function toast(msg, ms = 2400) {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), ms);
}

// Copy helper
export async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    toast('Đã sao chép!');
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); toast('Đã sao chép!'); } catch {}
    ta.remove();
  }
}

// Generic Modal helper
export function openModal({ title, bodyHtml, footerHtml = '', wide = false, onMount }) {
  const root = document.getElementById('modal-root');
  const card = document.getElementById('modal-card');
  card.classList.toggle('wide', wide);
  document.getElementById('modal-title').textContent = title;
  document.getElementById('modal-body').innerHTML = bodyHtml;
  document.getElementById('modal-footer').innerHTML = footerHtml;
  root.classList.remove('hidden');
  if (onMount) onMount(root, closeModal);
  if (window.__refreshIcons) window.__refreshIcons();
}

export function closeModal() {
  document.getElementById('modal-root')?.classList.add('hidden');
}

export function confirmDialog(title, msg, onOk, okLabel = 'Đồng ý', danger = false) {
  openModal({
    title,
    bodyHtml: `<p style="margin:0;color:var(--ink-soft);font-size:14px;line-height:1.6;">${esc(msg)}</p>`,
    footerHtml: `
      <button class="btn btn-outline btn-sm" id="cfm-cancel">Huỷ</button>
      <button class="btn ${danger ? 'btn-danger-soft' : 'btn-primary'} btn-sm" id="cfm-ok">${esc(okLabel)}</button>
    `,
    onMount: (root, close) => {
      root.querySelector('#cfm-cancel').onclick = close;
      root.querySelector('#cfm-ok').onclick = () => { close(); onOk(); };
    }
  });
}

// Convert uploaded File to base64 (for images/PDF sent to Gemini OCR)
export function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const res = String(reader.result || '');
      const base64 = res.split(',')[1] || '';
      resolve({ mimeType: file.type || 'image/jpeg', base64, dataUrl: res, name: file.name });
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

// Compress image on mobile before saving/sending to OCR so phone uploads are instant
export function compressImageFile(file, maxDim = 1400, quality = 0.82) {
  if (!file.type.startsWith('image/')) return fileToBase64(file);
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          const ratio = Math.min(maxDim / width, maxDim / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }
        const canvas = document.createElement('canvas');
        canvas.width = width; canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        const dataUrl = canvas.toDataURL('image/jpeg', quality);
        resolve({ mimeType: 'image/jpeg', base64: dataUrl.split(',')[1], dataUrl, name: file.name });
      };
      img.onerror = () => fileToBase64(file).then(resolve);
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  });
}

// Extract plain text from .txt / .md / .csv / .docx (via CDN mammoth fallback) / .pdf (via CDN pdf.js fallback)
export async function extractTextFromFile(file) {
  const name = file.name.toLowerCase();
  if (name.endsWith('.txt') || name.endsWith('.md') || name.endsWith('.csv') || name.endsWith('.json')) {
    return await file.text();
  }
  if (name.endsWith('.docx')) {
    try {
      await loadScript('https://cdn.jsdelivr.net/npm/mammoth@1.8.0/mammoth.browser.min.js');
      const buf = await file.arrayBuffer();
      const result = await window.mammoth.extractRawText({ arrayBuffer: buf });
      return result.value || '';
    } catch {
      return '';
    }
  }
  if (name.endsWith('.pdf')) {
    try {
      await loadScript('https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.min.js');
      window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.worker.min.js';
      const buf = await file.arrayBuffer();
      const pdf = await window.pdfjsLib.getDocument({ data: buf }).promise;
      let out = '';
      const maxPages = Math.min(pdf.numPages, 12);
      for (let i = 1; i <= maxPages; i++) {
        const page = await pdf.getPage(i);
        const tc = await page.getTextContent();
        out += `\n--- Trang ${i} ---\n` + tc.items.map(x => x.str).join(' ');
      }
      return out.trim();
    } catch {
      return '';
    }
  }
  return '';
}

const loadedScripts = new Set();
function loadScript(src) {
  if (loadedScripts.has(src)) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = src;
    s.onload = () => { loadedScripts.add(src); resolve(); };
    s.onerror = reject;
    document.head.appendChild(s);
  });
}

export function debounce(fn, wait = 600) {
  let t;
  return (...args) => {
    clearTimeout(t);
    t = setTimeout(() => fn(...args), wait);
  };
}
