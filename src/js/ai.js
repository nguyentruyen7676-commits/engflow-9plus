// Gemini API Client · OCR Photo/PDF/Notes Parser · Deep Tutor · Question Generator · Highlight Classifier
import { getLocalConfig } from './store.js';

export function hasAiKey() {
  return Boolean(getLocalConfig().geminiApiKey?.trim());
}

async function callGemini(parts, { systemInstruction = '', jsonMode = false, temperature = 0.3 } = {}) {
  const { geminiApiKey, geminiModel } = getLocalConfig();
  if (!geminiApiKey?.trim()) {
    throw new Error('NO_API_KEY');
  }
  const model = geminiModel || 'gemini-2.5-flash';
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(geminiApiKey.trim())}`;

  const body = {
    contents: [{ role: 'user', parts }],
    generationConfig: {
      temperature,
      ...(jsonMode ? { responseMimeType: 'application/json' } : {})
    }
  };
  if (systemInstruction) {
    body.systemInstruction = { parts: [{ text: systemInstruction }] };
  }

  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Lỗi Gemini API (${res.status}): ${errText.slice(0, 180)}`);
  }
  const data = await res.json();
  const text = data?.candidates?.[0]?.content?.parts?.map(p => p.text || '').join('') || '';
  if (!text) throw new Error('AI không trả về nội dung.');
  return text;
}

function safeParseJson(str) {
  const cleaned = str.trim().replace(/^```json\s*/i, '').replace(/^```\s*/i, '').replace(/```$/, '').trim();
  return JSON.parse(cleaned);
}

// 1. OCR Photo(s) / Text -> Structured Questions (+ Passage) OR Flashcard/PV/Collocation/WordForm Deck
export async function parseDocumentWithAi({ files = [], rawText = '', mode = 'exam', sourceName = 'Tài liệu' }) {
  const parts = [];

  files.forEach(f => {
    if (f.base64 && (f.mimeType.startsWith('image/') || f.mimeType === 'application/pdf')) {
      parts.push({ inlineData: { mimeType: f.mimeType, data: f.base64 } });
    }
  });

  if (mode === 'vocab') {
    parts.push({
      text: `Hãy đọc kỹ hình ảnh/nội dung tài liệu sau (từ "${sourceName}") và trích xuất toàn bộ từ vựng, phrasal verb, collocation hoặc word form quan trọng cho học sinh ôn thi TNTHPTQG 8-9+.
Trả về JSON đúng định dạng sau (KHÔNG viết thêm gì ngoài JSON):
{
  "cards": [
    {
      "kind": "vocab" | "phrasal_verb" | "collocation" | "word_form",
      "phrase": "từ/cụm tiếng Anh chuẩn",
      "base": "động từ gốc nếu là phrasal_verb (vd: come)",
      "particle": "giới từ nếu là phrasal_verb (vd: across)",
      "cueVi": "gợi ý tiếng Việt ngắn nếu là collocation",
      "verbTrap": "vd: make / do / take / have (nếu là collocation)",
      "root": "từ gốc viết HOA nếu là word_form",
      "target_pos": "n/v/adj/adv nếu là word_form",
      "ipa": "/phiên âm/",
      "meaning": "nghĩa tiếng Việt sát ngữ cảnh thi",
      "example": "câu ví dụ tiếng Anh ngắn gọn",
      "syn": "từ đồng nghĩa (nếu có)",
      "ant": "từ trái nghĩa (nếu có)",
      "note": "bẫy dễ sai / giới từ đi kèm / mẹo nhớ"
    }
  ]
}
Nội dung văn bản bổ sung (nếu có):\n${rawText}`
    });
  } else {
    parts.push({
      text: `Hãy đọc kỹ hình ảnh/nội dung đề thi Tiếng Anh sau (từ "${sourceName}"). Bóc tách chính xác bài đọc (nếu có) và toàn bộ câu hỏi. Nếu không có đáp án sẵn trên ảnh, hãy tự giải chính xác và giải thích rõ bẫy bằng tiếng Việt.
Trả về JSON đúng định dạng sau (KHÔNG viết thêm gì ngoài JSON):
{
  "title": "Tên ngắn gọn của đề/bài đọc",
  "kind": "reading" | "cloze" | "mixed",
  "passageText": "Nội dung bài đọc (để rỗng nếu chỉ là câu hỏi lẻ)",
  "questions": [
    {
      "cat": "reading" | "cloze" | "arrangement" | "grammar_tenses" | "grammar_prep" | "collocation" | "wordform" | "pron" | "error_spot" | "custom",
      "sub": "Dạng câu ngắn gọn",
      "type": "mcq" | "text",
      "q": "Nội dung câu hỏi (dùng <u>...</u> nếu có gạch chân)",
      "opts": ["Phương án A", "Phương án B", "Phương án C", "Phương án D"],
      "ans": 0,
      "model": "Đáp án chuẩn (bắt buộc nếu type=text)",
      "ansList": ["đáp án chấp nhận"],
      "core": "Bản chất & cách chọn đáp án đúng bằng tiếng Việt",
      "why": "Vì sao các phương án nhiễu sai / bẫy đề",
      "note": "Take Note ngắn: collocation, phrasal verb hoặc công thức cần nhớ"
    }
  ]
}
Nội dung văn bản bổ sung (nếu có):\n${rawText}`
    });
  }

  const raw = await callGemini(parts, {
    systemInstruction: 'Bạn là chuyên gia biên soạn đề thi Tiếng Anh TNTHPTQG & V-ACT Việt Nam. Luôn trả về JSON hợp lệ, giải thích ngắn gọn, đúng bản chất.',
    jsonMode: true,
    temperature: 0.2
  });
  return safeParseJson(raw);
}

// 2. Quick Highlight Lookup & Auto-Classify (1-tap -> OpenQuiz deck)
export async function lookupPhraseWithAi(phrase, contextSentence = '') {
  const prompt = `Giải thích nhanh cụm từ/từ tiếng Anh "${phrase}" trong câu ngữ cảnh: "${contextSentence}".
Trả về JSON duy nhất:
{
  "kind": "vocab" | "phrasal_verb" | "collocation" | "word_form",
  "phrase": "${phrase}",
  "base": "động từ gốc nếu là phrasal_verb",
  "particle": "giới từ nếu là phrasal_verb",
  "verbTrap": "cặp động từ dễ nhầm nếu là collocation (vd: make / do / take)",
  "cueVi": "gợi ý tiếng Việt ngắn nếu là collocation",
  "root": "từ gốc nếu là word_form",
  "target_pos": "n / v / adj / adv",
  "ipa": "/phiên âm IPA/",
  "meaning": "nghĩa tiếng Việt sát ngữ cảnh nhất",
  "syn": "từ đồng nghĩa gần nhất",
  "ant": "từ trái nghĩa (nếu có)",
  "example": "1 câu ví dụ ngắn dễ nhớ",
  "note": "lưu ý giới từ / bẫy thi TNTHPTQG"
}`;
  const raw = await callGemini([{ text: prompt }], { jsonMode: true, temperature: 0.2 });
  return safeParseJson(raw);
}

// 3. Deep Contextual Tutor ("Hỏi kỹ lại câu hỏi")
export async function askTutorAboutQuestion({ question, passageText = '', userAnswer = '', history = [], userPrompt }) {
  const context = `Câu hỏi: ${question.q}
${question.opts ? 'Các lựa chọn: ' + question.opts.map((o, i) => `${['A','B','C','D'][i]}. ${o}`).join(' | ') : ''}
Đáp án đúng: ${question.type === 'text' ? question.model : `${['A','B','C','D'][question.ans]}. ${question.opts?.[question.ans]}`}
${userAnswer ? `Học sinh đã chọn/trả lời: ${userAnswer}` : ''}
${question.core ? `Giải thích sẵn: ${question.core}` : ''}
${passageText ? `Ngữ cảnh bài đọc (trích): ${passageText.slice(0, 1200)}` : ''}`;

  const histText = history.slice(-6).map(m => `${m.role === 'user' ? 'HS' : 'GV'}: ${m.text}`).join('\n');
  const full = `${context}\n\nLịch sử trao đổi:\n${histText}\n\nCâu hỏi mới của học sinh: ${userPrompt}`;

  return await callGemini([{ text: full }], {
    systemInstruction: 'Bạn là gia sư Tiếng Anh luyện thi TNTHPTQG & V-ACT cực kỳ tận tâm, giải thích ngắn gọn, dễ hiểu cho học sinh trung bình khá muốn lên 8-9đ. Dùng gạch đầu dòng rõ ràng, nhấn mạnh bản chất, lỗi sai thường gặp và cụm từ mở rộng. KHÔNG dài dòng lan man.',
    temperature: 0.4
  });
}

// 4. Generate extra practice questions (School exam OR V-ACT/TNTHPTQG topic)
export async function generateQuestionsWithAi({ topic, format = 'mcq', difficulty = '8-9đ', count = 5, notes = '' }) {
  const prompt = `Tạo ${count} câu hỏi Tiếng Anh luyện thi bám sát chủ đề "${topic}".
- Mức độ khó: ${difficulty}
- Dạng bài: ${format}
- Ghi chú/đề cương học sinh cung cấp: ${notes || 'Không có'}
Trả về JSON duy nhất:
{
  "questions": [
    {
      "cat": "custom",
      "sub": "${topic} · ${difficulty}",
      "type": "${format === 'wordform_text' || format === 'rewrite' ? 'text' : 'mcq'}",
      "q": "Câu hỏi tiếng Anh rõ ràng (dùng ____ cho chỗ trống, <u>...</u> nếu gạch chân)",
      "opts": ["A", "B", "C", "D"],
      "ans": 0,
      "model": "đáp án chuẩn nếu type=text",
      "ansList": ["các đáp án chấp nhận nếu type=text"],
      "core": "Giải thích bản chất ngắn gọn tiếng Việt",
      "why": "Vì sao dễ sai / bẫy đề",
      "note": "Take Note ngắn cần nhớ"
    }
  ]
}`;
  const raw = await callGemini([{ text: prompt }], {
    systemInstruction: 'Bạn là giáo viên ra đề Tiếng Anh chuẩn xác. Đáp án chỉ có 1 phương án đúng duy nhất, không mơ hồ.',
    jsonMode: true,
    temperature: 0.5
  });
  return safeParseJson(raw);
}

// Smart local fallback tutor when user hasn't added Gemini API key yet
export function localTutorFallback(question, userAnswer, userPrompt) {
  const ansStr = question.type === 'text'
    ? (question.model || '')
    : `${['A','B','C','D'][question.ans]}. ${question.opts?.[question.ans] || ''}`;

  const lines = [
    `📌 Đáp án đúng: ${ansStr}`,
    userAnswer ? `✏️ Bạn đã trả lời: ${userAnswer}` : '',
    '',
    `💡 Bản chất: ${question.core || 'Xem lại ngữ cảnh và từ khoá xung quanh chỗ trống.'}`,
    `⚠️ Bẫy dễ sai: ${question.why || 'Kiểm tra kỹ loại từ, giới từ đi kèm và sắc thái nghĩa tích cực/tiêu cực.'}`,
    question.note ? `📝 Take Note: ${question.note}` : '',
    '',
    '—',
    '💬 Để AI trả lời linh hoạt mọi câu hỏi vặn lại & tự đọc ảnh chụp sách (OCR), bạn vào tab Cài đặt → dán Gemini API key miễn phí nhé!'
  ];
  return lines.filter(l => l !== '').join('\n');
}
