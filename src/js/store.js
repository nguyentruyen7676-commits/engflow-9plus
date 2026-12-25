// Multi-account Store · SRS Leitner Scheduler · Streak & XP Engine · Highlight Config
import { LEGACY_DATA } from '../data/seed_legacy.js';
import {
  DEFAULT_SOURCES,
  DEFAULT_HIGHLIGHT_TYPES,
  SEED_PHRASAL_VERBS,
  SEED_COLLOCATIONS,
  SEED_WORD_FAMILIES,
  SEED_CONFUSABLES
} from '../data/seed_packs.js';
import { todayKey, weekKey, monthKey, contrastTextForHex, uid } from './utils.js';

const REGISTRY_KEY = 'engflow_9plus_registry_v1';
const SECRETS_KEY = 'engflow_9plus_local_config_v1';
export const SRS_DAYS = [0, 1, 2, 4, 8, 16]; // Leitner 5 boxes

export const CAT_LABELS = {
  vocab_u4: 'Từ vựng U4',
  vocab_u5: 'Từ vựng U5',
  grammar_tenses: 'Thì & Dạng ĐT',
  grammar_articles: 'Mạo từ',
  grammar_rel: 'Mệnh đề QH',
  grammar_prep: 'Giới từ & PV',
  grammar_comp: 'So sánh',
  grammar_conj: 'Liên từ',
  rewrite: 'Viết lại câu',
  wordform: 'Word Form',
  pron: 'Phát âm / Trọng âm',
  cloze: 'Đọc điền (Cloze)',
  reading: 'Đọc hiểu',
  arrangement: 'Sắp xếp câu',
  adv_wordform: 'Word Form 9+',
  error_spot: 'Tìm lỗi sai (V-ACT)',
  collocation: 'Collocation',
  custom: 'Tự nạp / Trường'
};

export const DEFAULT_GEMINI_MODEL = 'gemini-3.5-flash-lite';
const DEPRECATED_MODELS = new Set(['gemini-2.5-flash', 'gemini-2.0-flash', 'gemini-1.5-flash']);

// Local device-only secrets (API keys & Supabase config — NEVER leaked to leaderboard)
export function getLocalConfig() {
  try {
    const saved = JSON.parse(localStorage.getItem(SECRETS_KEY) || '{}');
    const model = saved.geminiModel && !DEPRECATED_MODELS.has(saved.geminiModel)
      ? saved.geminiModel
      : DEFAULT_GEMINI_MODEL;
    return {
      geminiApiKey: '',
      supabaseUrl: '',
      supabaseAnonKey: '',
      ...saved,
      geminiModel: model
    };
  } catch {
    return { geminiApiKey: '', geminiModel: DEFAULT_GEMINI_MODEL, supabaseUrl: '', supabaseAnonKey: '' };
  }
}

export function saveLocalConfig(patch) {
  const next = { ...getLocalConfig(), ...patch };
  try { localStorage.setItem(SECRETS_KEY, JSON.stringify(next)); } catch {}
  return next;
}

export function freshUserState(name = 'Bạn', avatar = '🌿') {
  return {
    version: 1,
    profile: {
      name,
      avatar,
      groupCode: 'TEAM9PLUS',
      targetScore: 8.5,
      vactDate: '2027-03-28',
      tnthptDate: '2027-06-24',
      dailyMinutes: 20,
      accent: 'en-US'
    },
    settings: {
      highlightTypes: structuredClone(DEFAULT_HIGHLIGHT_TYPES),
      showSeedLegacy: true
    },
    sources: structuredClone(DEFAULT_SOURCES),
    // Custom uploaded passages & exams (digital mode OR paper-first quick capture)
    customPassages: [],
    // Custom questions added by user / OCR / AI generator
    customQuestions: [],
    // Paper-first quick captures (only wrong/unsure questions)
    paperCaptures: [],
    // Custom vocab/PV/collocation/word family/confusable cards
    customCards: [],
    // Persistent highlights attached directly to passageId or questionId
    highlights: {}, // { [targetKey]: [{ id, text, type, note, createdAt, sentToDeck }] }
    // Saved Take Notes on questions
    savedNotes: [], // [{ id, qId, title, text, createdAt }]
    // Question attempts & adaptive stats
    answers: {}, // { [qId]: { userVal, pickedText, correct, ts } }
    stats: {}, // { [cat]: { right, wrong } }
    wrongIds: [], // ids to drill
    qStreak: {}, // consecutive right per question
    qBox: {}, // SRS box per wrong question
    qDue: {}, // next review timestamp per wrong question
    // Flashcard/OpenQuiz SRS progress
    srsBox: {}, // { [cardId]: 1..5 }
    srsDue: {}, // { [cardId]: timestamp }
    srsStatus: {}, // { [cardId]: 'known' | 'learning' | 'review' }
    // Exam history
    examHistory: [], // [{ id, title, mode, score, total, right, date, summary }]
    examDraft: null,
    // Streak & Effort XP
    xpTotal: 0,
    xpWeek: 0,
    xpMonth: 0,
    weekKey: weekKey(),
    monthKey: monthKey(),
    streakDays: 0,
    longestStreak: 0,
    lastStudyDate: '',
    activityLog: {} // { 'YYYY-MM-DD': { xp, mins, qs, cards } }
  };
}

// Registry stores multiple local profiles (so friends can test on 1 device OR sync via Supabase!)
function loadRegistry() {
  try {
    const raw = localStorage.getItem(REGISTRY_KEY);
    if (raw) {
      const p = JSON.parse(raw);
      if (p && p.profiles && Object.keys(p.profiles).length > 0) return p;
    }
  } catch {}
  const id = 'local_me';
  return {
    activeProfileId: id,
    profiles: {
      [id]: { id, state: freshUserState('Bạn', '🌿'), updatedAt: Date.now() }
    }
  };
}

let registry = loadRegistry();
let listeners = new Set();
let cloudSyncHandler = null;

export function setCloudSyncHandler(fn) {
  cloudSyncHandler = fn;
}

export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function notify(reason = 'update') {
  listeners.forEach(fn => fn(reason));
}

export function saveRegistry() {
  try { localStorage.setItem(REGISTRY_KEY, JSON.stringify(registry)); } catch (e) {
    console.warn('LocalStorage quota warning:', e);
  }
}

export function getActiveProfileId() {
  return registry.activeProfileId;
}

export function getLocalProfiles() {
  return Object.values(registry.profiles).map(p => ({
    id: p.id,
    name: p.state?.profile?.name || 'Bạn',
    avatar: p.state?.profile?.avatar || '🌿',
    xpTotal: p.state?.xpTotal || 0,
    xpWeek: p.state?.xpWeek || 0,
    xpMonth: p.state?.xpMonth || 0,
    streakDays: p.state?.streakDays || 0,
    cardsMastered: Object.values(p.state?.srsStatus || {}).filter(v => v === 'known').length,
    groupCode: p.state?.profile?.groupCode || 'TEAM9PLUS',
    targetScore: p.state?.profile?.targetScore || 8.5,
    minutesToday: p.state?.activityLog?.[todayKey()]?.mins || 0,
    updatedAt: p.updatedAt
  }));
}

export function getState() {
  let prof = registry.profiles[registry.activeProfileId];
  if (!prof) {
    const first = Object.values(registry.profiles)[0];
    if (first) {
      registry.activeProfileId = first.id;
      prof = first;
    } else {
      const id = 'local_me';
      registry.profiles[id] = { id, state: freshUserState('Bạn', '🌿'), updatedAt: Date.now() };
      registry.activeProfileId = id;
      prof = registry.profiles[id];
    }
  }
  const base = freshUserState();
  const st = prof.state;
  // Ensure new fields exist for migrated states
  return Object.assign(base, st, {
    profile: { ...base.profile, ...(st.profile || {}) },
    settings: { ...base.settings, ...(st.settings || {}) }
  });
}

export function saveState(patchOrFn, syncCloud = true) {
  const cur = getState();
  const next = typeof patchOrFn === 'function' ? patchOrFn(structuredClone(cur)) : { ...cur, ...patchOrFn };
  registry.profiles[registry.activeProfileId] = {
    id: registry.activeProfileId,
    state: next,
    updatedAt: Date.now()
  };
  saveRegistry();
  applyHighlightColors(next.settings.highlightTypes);
  notify('save');
  if (syncCloud && cloudSyncHandler) cloudSyncHandler(next);
  return next;
}

export function replaceActiveState(nextState, label = 'Đồng bộ') {
  const merged = { ...freshUserState(), ...nextState };
  merged.profile = { ...freshUserState().profile, ...(nextState.profile || {}) };
  merged.settings = { ...freshUserState().settings, ...(nextState.settings || {}) };
  registry.profiles[registry.activeProfileId] = {
    id: registry.activeProfileId,
    state: merged,
    updatedAt: Date.now()
  };
  saveRegistry();
  applyHighlightColors(merged.settings.highlightTypes);
  notify(label);
}

export function switchLocalProfile(id) {
  if (!registry.profiles[id]) return;
  registry.activeProfileId = id;
  saveRegistry();
  applyHighlightColors(getState().settings.highlightTypes);
  notify('profile');
}

export function createLocalProfile(name, avatar = '⚡', groupCode = 'TEAM9PLUS') {
  const id = uid('prof');
  const st = freshUserState(name.trim() || 'Bạn mới', avatar);
  st.profile.groupCode = (groupCode || 'TEAM9PLUS').toUpperCase().trim();
  registry.profiles[id] = { id, state: st, updatedAt: Date.now() };
  registry.activeProfileId = id;
  saveRegistry();
  applyHighlightColors(st.settings.highlightTypes);
  notify('profile');
  return id;
}

// Live-apply user-editable highlight colors as CSS variables
export function applyHighlightColors(types) {
  const list = Array.isArray(types) && types.length ? types : DEFAULT_HIGHLIGHT_TYPES;
  const root = document.documentElement;
  list.forEach(t => {
    root.style.setProperty(`--hl-${t.id}`, t.color);
    root.style.setProperty(`--hl-${t.id}-txt`, t.textColor || contrastTextForHex(t.color));
  });
}

// ==================== EFFORT XP & STREAK ENGINE ====================
export function awardXP(amount, { qs = 0, cards = 0, mins = 0 } = {}) {
  const tk = todayKey();
  const wk = weekKey();
  const mk = monthKey();

  return saveState(st => {
    // Reset weekly / monthly buckets automatically when period rolls over
    if (st.weekKey !== wk) { st.xpWeek = 0; st.weekKey = wk; }
    if (st.monthKey !== mk) { st.xpMonth = 0; st.monthKey = mk; }

    st.xpTotal = (st.xpTotal || 0) + amount;
    st.xpWeek = (st.xpWeek || 0) + amount;
    st.xpMonth = (st.xpMonth || 0) + amount;

    if (!st.activityLog[tk]) st.activityLog[tk] = { xp: 0, mins: 0, qs: 0, cards: 0 };
    st.activityLog[tk].xp += amount;
    st.activityLog[tk].qs += qs;
    st.activityLog[tk].cards += cards;
    // Estimate minutes naturally if not explicitly passed
    st.activityLog[tk].mins += mins || (qs > 0 ? 1 : cards > 0 ? 0.5 : 0);

    // Update streak
    if (st.lastStudyDate !== tk) {
      const yest = new Date();
      yest.setDate(yest.getDate() - 1);
      if (st.lastStudyDate === todayKey(yest)) {
        st.streakDays = (st.streakDays || 0) + 1;
      } else {
        st.streakDays = 1;
      }
      st.lastStudyDate = tk;
      st.longestStreak = Math.max(st.longestStreak || 0, st.streakDays);
    }
    return st;
  });
}

export function getDisplayStreak(st = getState()) {
  if (!st.lastStudyDate) return 0;
  const tk = todayKey();
  const yest = new Date();
  yest.setDate(yest.getDate() - 1);
  if (st.lastStudyDate === tk || st.lastStudyDate === todayKey(yest)) {
    return st.streakDays || 0;
  }
  return 0;
}

// ==================== QUESTION & CARD UNIFIED CATALOGS ====================
export function getAllQuestions(st = getState()) {
  const list = [];
  // Custom questions first (user's own books & school tests!)
  (st.customQuestions || []).forEach(q => list.push(q));
  (st.customPassages || []).forEach(p => {
    (p.questions || []).forEach(q => {
      list.push({ ...q, passageId: p.id, passageTitle: p.title, sourceId: p.sourceId || q.sourceId || 'src_555', cat: q.cat || p.kind || 'reading' });
    });
  });

  if (st.settings?.showSeedLegacy !== false) {
    Object.entries(LEGACY_DATA.part1).forEach(([group, arr]) => {
      arr.forEach(q => list.push({ ...q, sourceId: 'src_sample', legacyGroup: group }));
    });
    LEGACY_DATA.part2.cloze.forEach(p => {
      p.questions.forEach(q => list.push({ ...q, cat: 'cloze', sub: p.topic, type: 'mcq', passageId: p.id, passageTitle: p.title, sourceId: 'src_sample' }));
    });
    LEGACY_DATA.part2.reading.forEach(p => {
      p.questions.forEach(q => list.push({ ...q, cat: 'reading', sub: p.topic, type: 'mcq', passageId: p.id, passageTitle: p.title, sourceId: 'src_sample' }));
    });
    LEGACY_DATA.part2.arrangement.forEach(q => list.push({ ...q, sourceId: 'src_sample', legacyGroup: 'arrangement' }));
    LEGACY_DATA.part2.adv_wordform.forEach(q => list.push({ ...q, sourceId: 'src_sample', legacyGroup: 'adv_wordform' }));
  }
  return list;
}

export function getAllPassages(st = getState()) {
  const list = [...(st.customPassages || [])];
  if (st.settings?.showSeedLegacy !== false) {
    LEGACY_DATA.part2.cloze.forEach(p => list.push({ ...p, kind: 'cloze', sourceId: 'src_sample', isSeed: true }));
    LEGACY_DATA.part2.reading.forEach(p => list.push({ ...p, kind: 'reading', sourceId: 'src_sample', isSeed: true }));
  }
  return list;
}

export function getAllCards(st = getState()) {
  const custom = st.customCards || [];
  const legacyVocab = (st.settings?.showSeedLegacy !== false)
    ? LEGACY_DATA.vocab_cards.map(c => ({
        ...c,
        kind: 'vocab',
        phrase: c.word,
        sourceId: 'src_sample',
        isSeed: true
      }))
    : [];
  const legacyWf = (st.settings?.showSeedLegacy !== false)
    ? LEGACY_DATA.wordform_cards.map(c => ({
        ...c,
        kind: 'word_form',
        phrase: c.answer,
        meaning: c.target_meaning,
        sourceId: 'src_sample',
        isSeed: true
      }))
    : [];
  const pvs = SEED_PHRASAL_VERBS.map(c => ({ ...c, isSeed: true }));
  const cols = SEED_COLLOCATIONS.map(c => ({ ...c, isSeed: true }));
  const wfams = SEED_WORD_FAMILIES.map(c => ({ ...c, isSeed: true }));
  const cfs = SEED_CONFUSABLES.map(c => ({ ...c, kind: 'confusable', phrase: `${c.a} / ${c.b}`, isSeed: true }));

  return [...custom, ...pvs, ...cols, ...wfams, ...cfs, ...legacyVocab, ...legacyWf];
}

export function getDueCards(st = getState()) {
  const now = Date.now();
  return getAllCards(st).filter(c => {
    const due = st.srsDue?.[c.id];
    const status = st.srsStatus?.[c.id];
    // Include cards explicitly due now OR marked review/learning and never scheduled far out
    if (due && due <= now) return true;
    if (status === 'review') return true;
    return false;
  });
}

export function getDueWrongQuestions(st = getState()) {
  const allMap = Object.fromEntries(getAllQuestions(st).map(q => [q.id, q]));
  return (st.wrongIds || []).map(id => allMap[id]).filter(Boolean);
}

export function recordQuestionAttempt(q, isCorrect, userVal, pickedText) {
  const cat = q.cat || 'custom';
  const wasWrong = getState().wrongIds.includes(q.id);

  saveState(st => {
    st.answers[q.id] = { userVal, pickedText, correct: isCorrect, ts: Date.now() };
    if (!st.stats[cat]) st.stats[cat] = { right: 0, wrong: 0 };
    if (isCorrect) st.stats[cat].right++;
    else st.stats[cat].wrong++;

    if (isCorrect) {
      st.qStreak[q.id] = (st.qStreak[q.id] || 0) + 1;
      // Remove from wrong list after 1 right retry on normal flow, or 2 consecutive for tough traps
      const box = Math.min((st.qBox[q.id] || 0) + 1, 5);
      st.qBox[q.id] = box;
      st.qDue[q.id] = Date.now() + SRS_DAYS[box] * 86400000;
      if (st.qStreak[q.id] >= (wasWrong ? 2 : 1)) {
        st.wrongIds = st.wrongIds.filter(id => id !== q.id);
      }
    } else {
      st.qStreak[q.id] = 0;
      st.qBox[q.id] = 1;
      st.qDue[q.id] = Date.now() + 10 * 60 * 1000;
      if (!st.wrongIds.includes(q.id)) st.wrongIds.unshift(q.id);
    }
    return st;
  });

  // Effort XP: right = +10, wrong = +4 (effort counts too so learners aren't discouraged!)
  awardXP(isCorrect ? 10 : 4, { qs: 1 });
}

export function gradeCardSRS(cardId, quality /* 'again' | 'good' | 'easy' */) {
  saveState(st => {
    const curBox = st.srsBox[cardId] || 0;
    let nextBox = 1;
    let ms = 10 * 60 * 1000;
    let status = 'review';

    if (quality === 'again') {
      nextBox = 1;
      ms = 10 * 60 * 1000;
      status = 'review';
    } else if (quality === 'good') {
      nextBox = Math.min(curBox + 1, 5);
      ms = SRS_DAYS[nextBox] * 86400000;
      status = nextBox >= 3 ? 'known' : 'learning';
    } else {
      nextBox = Math.min(curBox + 2, 5);
      ms = SRS_DAYS[nextBox] * 86400000 * 1.3;
      status = 'known';
    }
    st.srsBox[cardId] = nextBox;
    st.srsDue[cardId] = Date.now() + ms;
    st.srsStatus[cardId] = status;
    return st;
  });

  awardXP(quality === 'again' ? 3 : quality === 'good' ? 7 : 10, { cards: 1 });
}

export function toggleQuestionNote(q, customNoteText = null) {
  let saved = false;
  saveState(st => {
    const idx = st.savedNotes.findIndex(n => n.qId === q.id);
    if (customNoteText !== null) {
      if (idx >= 0) st.savedNotes[idx].text = customNoteText;
      else st.savedNotes.unshift({ id: uid('note'), qId: q.id, title: q.sub || CAT_LABELS[q.cat] || 'Ghi chú', text: customNoteText, createdAt: Date.now() });
      saved = true;
    } else if (idx >= 0) {
      st.savedNotes.splice(idx, 1);
      saved = false;
    } else {
      st.savedNotes.unshift({ id: uid('note'), qId: q.id, title: q.sub || CAT_LABELS[q.cat] || 'Ghi chú', text: q.note || q.core || q.q?.slice(0, 120), createdAt: Date.now() });
      saved = true;
    }
    return st;
  });
  if (saved) awardXP(5);
  return saved;
}

export function addCustomCard(card) {
  const full = { id: uid('card'), createdAt: Date.now(), ...card };
  saveState(st => {
    st.customCards.unshift(full);
    st.srsBox[full.id] = 1;
    st.srsDue[full.id] = Date.now();
    st.srsStatus[full.id] = 'review';
    return st;
  });
  awardXP(6);
  return full;
}

export function exportBackupJson() {
  const st = getState();
  const blob = new Blob([JSON.stringify(st, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `engflow-backup-${todayKey()}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
