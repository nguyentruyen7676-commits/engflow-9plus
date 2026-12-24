// High-value starter packs for TNTHPTQG 8-9+, V-ACT, and custom study sources

export const DEFAULT_SOURCES = [
  { id: 'src_555', name: '555 Bài đọc hiểu', short: '555 Đọc', color: '#0F5C4D', icon: 'book-open', desc: 'Luyện đọc hiểu 8-10 câu, suy luận, paraphrase & chèn câu' },
  { id: 'src_vocab', name: 'Bộ tổng ôn từ vựng', short: 'Tổng ôn từ', color: '#B8860B', icon: 'layers', desc: 'Từ vựng, Phrasal Verb, Collocation, Word Form & từ dễ nhầm' },
  { id: 'src_78', name: 'Đề thực chiến 7–8đ', short: 'Thực chiến 7–8', color: '#2563EB', icon: 'target', desc: 'Đề luyện tốc độ & quét sạch lỗi sai câu dễ' },
  { id: 'src_89', name: 'Thực chiến 8–9đ (Cô PL)', short: 'Thực chiến 8–9', color: '#9333EA', icon: 'award', desc: 'Đề nâng cao, bẫy đọc hiểu & collocation khó 8-9+' },
  { id: 'src_pl', name: 'Khóa học cô Phạm Liễu', short: 'Khóa cô PL', color: '#B43C38', icon: 'graduation-cap', desc: 'Bảng từ, ghi chép bài giảng & mẹo làm bài' },
  { id: 'src_school', name: 'Kiểm tra trên trường', short: 'Trên trường', color: '#475569', icon: 'school', desc: 'Đề cương HK, phát âm/trọng âm, tự luận Word Form & viết lại câu' },
  { id: 'src_sample', name: 'Bộ mẫu có sẵn (Eng12)', short: 'Mẫu Eng12', color: '#0D9488', icon: 'sparkles', desc: 'Tự động nhập từ file HTML mẫu bạn đã gửi' }
];

export const DEFAULT_HIGHLIGHT_TYPES = [
  { id: 'vocab', label: 'Từ vựng', color: '#FDE047', textColor: '#1B2430', targetDeck: 'vocab' },
  { id: 'collocation', label: 'Collocation', color: '#86EFAC', textColor: '#14532D', targetDeck: 'collocation' },
  { id: 'phrasal_verb', label: 'Phrasal Verb', color: '#FDBA74', textColor: '#7C2D12', targetDeck: 'phrasal_verb' },
  { id: 'word_form', label: 'Word Form', color: '#D8B4FE', textColor: '#581C87', targetDeck: 'word_form' },
  { id: 'grammar_trap', label: 'Bẫy ngữ pháp', color: '#FCA5A5', textColor: '#7F1D1D', targetDeck: 'vocab' }
];

// Starter Phrasal Verbs (for Missing Preposition mode, Typing, Quiz & Flip)
export const SEED_PHRASAL_VERBS = [
  { id: 'pv_1', kind: 'phrasal_verb', base: 'come', particle: 'across', phrase: 'come across', ipa: '/kʌm əˈkrɒs/', meaning: 'tình cờ gặp / bắt gặp', example: 'I came across an interesting article while reading the 555 passage book.', syn: 'run into, bump into', sourceId: 'src_vocab', note: 'Hay ra trong đọc điền tờ rơi & bài đọc hiểu.' },
  { id: 'pv_2', kind: 'phrasal_verb', base: 'bring', particle: 'about', phrase: 'bring about', ipa: '/brɪŋ əˈbaʊt/', meaning: 'mang lại, gây ra (thay đổi)', example: 'Rapid urbanisation has brought about major changes in lifestyle.', syn: 'cause, lead to, trigger', sourceId: 'src_sample', note: 'Phân biệt với bring up (nuôi nấng / đề cập).' },
  { id: 'pv_3', kind: 'phrasal_verb', base: 'put', particle: 'off', phrase: 'put off', ipa: '/pʊt ɒf/', meaning: 'trì hoãn (+ V-ing)', example: 'Stop putting off your revision until the night before the exam.', syn: 'postpone, delay', sourceId: 'src_vocab', note: 'Sau put off luôn cộng V-ing.' },
  { id: 'pv_4', kind: 'phrasal_verb', base: 'carry', particle: 'out', phrase: 'carry out', ipa: '/ˈkæri aʊt/', meaning: 'tiến hành, thực hiện (nghiên cứu/kế hoạch)', example: 'Scientists carried out a survey on student sleep habits.', syn: 'conduct, perform', sourceId: 'src_89', note: 'Cụm cực hay gặp: carry out a survey/research/plan.' },
  { id: 'pv_5', kind: 'phrasal_verb', base: 'cut', particle: 'down on', phrase: 'cut down on', ipa: '/kʌt daʊn ɒn/', meaning: 'cắt giảm (lượng dùng)', example: 'Cities should cut down on plastic waste and carbon emissions.', syn: 'reduce', sourceId: 'src_78', note: 'Cần cả 2 giới từ: down on.' },
  { id: 'pv_6', kind: 'phrasal_verb', base: 'make', particle: 'up for', phrase: 'make up for', ipa: '/meɪk ʌp fɔː/', meaning: 'bù đắp cho', example: 'Nothing can make up for losing confidence in the exam room.', syn: 'compensate for', sourceId: 'src_89', note: 'Phân biệt: make up (bịa chuyện/chiếm %) vs make up for (bù đắp).' },
  { id: 'pv_7', kind: 'phrasal_verb', base: 'turn', particle: 'down', phrase: 'turn down', ipa: '/tɜːn daʊn/', meaning: 'từ chối (lời mời/đề nghị) · vặn nhỏ', example: 'She turned down the job offer because the salary was too low.', syn: 'reject, refuse', sourceId: 'src_pl', note: 'Trái nghĩa: turn up (xuất hiện / vặn to).' },
  { id: 'pv_8', kind: 'phrasal_verb', base: 'look', particle: 'up to', phrase: 'look up to', ipa: '/lʊk ʌp tuː/', meaning: 'ngưỡng mộ, kính trọng', example: 'Many students look up to teachers who explain things clearly.', syn: 'admire, respect', sourceId: 'src_vocab', note: 'Trái nghĩa: look down on (coi thường).' },
  { id: 'pv_9', kind: 'phrasal_verb', base: 'get', particle: 'over', phrase: 'get over', ipa: '/ɡet ˈəʊvə/', meaning: 'vượt qua (cú sốc/bệnh/nỗi buồn)', example: 'It took him weeks to get over his disappointing mock score.', syn: 'recover from, overcome', sourceId: 'src_pl', note: 'Hay xuất hiện trong bài đọc chủ đề tâm lý & sức khỏe.' },
  { id: 'pv_10', kind: 'phrasal_verb', base: 'take', particle: 'on', phrase: 'take on', ipa: '/teɪk ɒn/', meaning: 'đảm nhận (trách nhiệm) · tuyển dụng', example: 'The company plans to take on twenty fresh graduates this summer.', syn: 'recruit, undertake', sourceId: 'src_89', note: 'Phân biệt take over (tiếp quản) vs take on (nhận thêm việc/tuyển người).' },
  { id: 'pv_11', kind: 'phrasal_verb', base: 'deal', particle: 'with', phrase: 'deal with', ipa: '/diːl wɪð/', meaning: 'giải quyết, đối phó với', example: 'Urban planners must deal with severe traffic congestion.', syn: 'handle, tackle, cope with', sourceId: 'src_78', note: 'Cẩn thận bẫy: cope with = deal with (KHÔNG dùng deal about).' },
  { id: 'pv_12', kind: 'phrasal_verb', base: 'keep', particle: 'up with', phrase: 'keep up with', ipa: '/kiːp ʌp wɪð/', meaning: 'theo kịp, bắt kịp', example: 'Workers need lifelong learning to keep up with AI tools.', syn: 'catch up with', sourceId: 'src_555', note: 'Đi kèm pace/trends/changes.' },
  { id: 'pv_13', kind: 'phrasal_verb', base: 'account', particle: 'for', phrase: 'account for', ipa: '/əˈkaʊnt fɔː/', meaning: 'chiếm (tỉ lệ %) · giải thích cho', example: 'Renewable energy accounts for over 30% of the region’s power.', syn: 'make up, explain', sourceId: 'src_555', note: 'Rất hay dùng trong đọc hiểu số liệu & biểu đồ V-ACT/TNTHPT.' },
  { id: 'pv_14', kind: 'phrasal_verb', base: 'give', particle: 'rise to', phrase: 'give rise to', ipa: '/ɡɪv raɪz tuː/', meaning: 'làm nảy sinh, dẫn đến', example: 'Fast urban growth gave rise to housing shortages.', syn: 'lead to, result in', sourceId: 'src_89', note: 'Mức 8–9+ hay thay cho cause.' },
  { id: 'pv_15', kind: 'phrasal_verb', base: 'run', particle: 'out of', phrase: 'run out of', ipa: '/rʌn aʊt əv/', meaning: 'cạn kiệt, hết sạch', example: 'Time is running out — finish the last reading passage first.', syn: 'exhaust, use up', sourceId: 'src_78', note: 'Không chia bị động với run out of.' },
  { id: 'pv_16', kind: 'phrasal_verb', base: 'put', particle: 'up with', phrase: 'put up with', ipa: '/pʊt ʌp wɪð/', meaning: 'chịu đựng', example: 'Commuters have to put up with heavy smog during rush hour.', syn: 'tolerate, bear, stand', sourceId: 'src_pl', note: 'Rất hay bị bẫy với put off / put out.' },
  { id: 'pv_17', kind: 'phrasal_verb', base: 'figure', particle: 'out', phrase: 'figure out', ipa: '/ˈfɪɡər aʊt/', meaning: 'tìm ra lời giải, hiểu ra', example: 'She finally figured out why her reading speed was so slow.', syn: 'work out, understand', sourceId: 'src_555', note: 'Hay gặp trong câu paraphrase nghĩa gần nhất.' },
  { id: 'pv_18', kind: 'phrasal_verb', base: 'call', particle: 'off', phrase: 'call off', ipa: '/kɔːl ɒf/', meaning: 'huỷ bỏ', example: 'The outdoor festival was called off due to the storm.', syn: 'cancel', sourceId: 'src_78', note: 'Dễ nhầm call off (huỷ) vs put off (hoãn).' }
];

// Starter Collocations (for Context Typing, Verb-Trap MCQ & Flip)
export const SEED_COLLOCATIONS = [
  { id: 'col_1', kind: 'collocation', phrase: 'make good use of', verbTrap: 'make / do / take / have', ipa: '/meɪk ɡʊd juːz əv/', meaning: 'tận dụng tốt cái gì', example: 'Students should _____ good use of short 15-minute review sessions.', cueVi: 'tận dụng tốt (đi với good use of)', syn: 'take advantage of', sourceId: 'src_sample', note: 'Dùng MAKE với "use of", dùng TAKE với "advantage of".' },
  { id: 'col_2', kind: 'collocation', phrase: 'take advantage of', verbTrap: 'make / do / take / get', ipa: '/teɪk ədˈvɑːntɪdʒ əv/', meaning: 'tận dụng / lợi dụng', example: 'You can _____ advantage of the highlighter tool while reading.', cueVi: 'tận dụng cơ hội (đi với advantage of)', syn: 'make use of, exploit', sourceId: 'src_vocab', note: 'Rất hay bị bẫy chọn make advantage.' },
  { id: 'col_3', kind: 'collocation', phrase: 'raise awareness of', verbTrap: 'raise / rise / lift / boost', ipa: '/reɪz əˈweənəs əv/', meaning: 'nâng cao nhận thức về', example: 'The campaign aims to _____ awareness of mental health among teens.', cueVi: 'nâng cao nhận thức về (___ awareness of)', syn: 'promote understanding of', sourceId: 'src_78', note: 'NGOẠI động từ RAISE + O; không dùng RISE + O.' },
  { id: 'col_4', kind: 'collocation', phrase: 'meet the demand for', verbTrap: 'meet / do / reach / catch', ipa: '/miːt ðə dɪˈmɑːnd fɔː/', meaning: 'đáp ứng nhu cầu về', example: 'The city struggles to _____ the demand for affordable housing.', cueVi: 'đáp ứng nhu cầu về (___ the demand for)', syn: 'satisfy the need for', sourceId: 'src_89', note: 'Đi với demand/requirement/deadline/expectation đều dùng MEET.' },
  { id: 'col_5', kind: 'collocation', phrase: 'pose a threat to', verbTrap: 'pose / put / make / give', ipa: '/pəʊz ə θret tuː/', meaning: 'gây ra mối đe doạ cho', example: 'Plastic pollution _____ a serious threat to marine ecosystems.', cueVi: 'gây ra mối đe doạ đối với (___ a threat to)', syn: 'threaten, endanger', sourceId: 'src_555', note: 'Cặp vàng bài đọc Môi trường: pose a threat/risk/challenge to.' },
  { id: 'col_6', kind: 'collocation', phrase: 'pay attention to', verbTrap: 'pay / give / take / make', ipa: '/peɪ əˈtenʃn tuː/', meaning: 'chú ý đến', example: 'Always _____ attention to words like NOT, EXCEPT, and OPPOSITE.', cueVi: 'chú ý đến (___ attention to)', syn: 'focus on, take notice of', sourceId: 'src_pl', note: 'Tuyệt đối KHÔNG nói give attention to.' },
  { id: 'col_7', kind: 'collocation', phrase: 'do damage to', verbTrap: 'do / make / cause / take', ipa: '/duː ˈdæmɪdʒ tuː/', meaning: 'gây thiệt hại cho', example: 'Heavy traffic can _____ serious damage to historic buildings.', cueVi: 'gây hại/thiệt hại cho (___ damage to)', syn: 'harm, impair', sourceId: 'src_89', note: 'Với damage/harm dùng DO; với impact/effect dùng HAVE.' },
  { id: 'col_8', kind: 'collocation', phrase: 'have a positive impact on', verbTrap: 'have / make / do / take', ipa: '/hæv ə ˈpɒzətɪv ˈɪmpækt ɒn/', meaning: 'có tác động tích cực lên', example: 'Spaced repetition _____ a positive impact on long-term memory.', cueVi: 'có tác động tích cực lên (___ a positive impact on)', syn: 'positively affect', sourceId: 'src_78', note: 'Cấu trúc: have an impact/effect/influence ON sth.' },
  { id: 'col_9', kind: 'collocation', phrase: 'strike a balance between', verbTrap: 'strike / keep / do / make', ipa: '/straɪk ə ˈbæləns bɪˈtwiːn/', meaning: 'đạt được sự cân bằng giữa', example: 'Grade 12 students must _____ a balance between English and other subjects.', cueVi: 'đạt sự cân bằng giữa (___ a balance between)', syn: 'balance', sourceId: 'src_89', note: 'Collocation 8–9+ cô Phạm Liễu rất hay nhắc.' },
  { id: 'col_10', kind: 'collocation', phrase: 'bear a resemblance to', verbTrap: 'bear / have / take / keep', ipa: '/beər ə rɪˈzembləns tuː/', meaning: 'có nét giống với', example: 'The new exam format _____ a close resemblance to international tests.', cueVi: 'có nét giống với (___ a resemblance to)', syn: 'resemble, look like', sourceId: 'src_pl', note: 'Không dùng resemble WITH, dùng bear a resemblance TO.' },
  { id: 'col_11', kind: 'collocation', phrase: 'take measures to', verbTrap: 'take / do / make / put', ipa: '/teɪk ˈmeʒəz tuː/', meaning: 'thực hiện biện pháp để', example: 'Local authorities must _____ urgent measures to reduce air pollution.', cueVi: 'áp dụng/thực hiện biện pháp để (___ measures to)', syn: 'take action / steps to', sourceId: 'src_555', note: 'Cụm ăn điểm trong bài đọc & điền tờ rơi.' },
  { id: 'col_12', kind: 'collocation', phrase: 'play a crucial role in', verbTrap: 'play / do / take / hold', ipa: '/pleɪ ə ˈkruːʃl rəʊl ɪn/', meaning: 'đóng vai trò then chốt trong', example: 'Vocabulary in context _____ a crucial role in scoring 9+.', cueVi: 'đóng vai trò then chốt trong (___ a crucial role in)', syn: 'be essential to', sourceId: 'src_vocab', note: 'Sau "in" cộng N / V-ing.' }
];

// Starter Word Family sets (for full N / V / Adj / Adv builder card!)
export const SEED_WORD_FAMILIES = [
  { id: 'wfam_1', kind: 'word_family', root: 'MODERN', meaning: 'hiện đại (hoá)', n: 'modernisation / modernization', v: 'modernise / modernize', adj: 'modern', adv: 'modernly', note: 'Trong đề thi ưu tiên dạng danh từ modernisation (sự hiện đại hoá).', sourceId: 'src_sample' },
  { id: 'wfam_2', kind: 'word_family', root: 'ECONOMY', meaning: 'kinh tế / tiết kiệm', n: 'economy', v: 'economise / economize', adj: 'economic / economical', adv: 'economically', note: 'Bẫy kinh điển: economic (thuộc kinh tế) ≠ economical (tiết kiệm chi phí).', sourceId: 'src_89' },
  { id: 'wfam_3', kind: 'word_family', root: 'RELY', meaning: 'tin cậy, phụ thuộc', n: 'reliability', v: 'rely', adj: 'reliable', adv: 'reliably', note: 'Trái nghĩa: unreliable · đi với giới từ rely ON.', sourceId: 'src_sample' },
  { id: 'wfam_4', kind: 'word_family', root: 'CONSUME', meaning: 'tiêu thụ', n: 'consumption', v: 'consume', adj: 'consumable', adv: '', note: 'Phân biệt consumer (người tiêu dùng) và consumption (sự tiêu thụ).', sourceId: 'src_555' },
  { id: 'wfam_5', kind: 'word_family', root: 'ACCESS', meaning: 'tiếp cận', n: 'access', v: 'access', adj: 'accessible', adv: 'accessibly', note: 'Cụm: gain/have access TO sth · easily accessible.', sourceId: 'src_78' },
  { id: 'wfam_6', kind: 'word_family', root: 'SUSTAIN', meaning: 'duy trì / bền vững', n: 'sustainability', v: 'sustain', adj: 'sustainable', adv: 'sustainably', note: 'Chủ đề tủ TNTHPTQG: sustainable development.', sourceId: 'src_555' },
  { id: 'wfam_7', kind: 'word_family', root: 'EMPLOY', meaning: 'tuyển dụng / việc làm', n: 'employment', v: 'employ', adj: 'employable', adv: '', note: 'Mở rộng: employer (ông chủ) · employee (nhân viên) · unemployment (thất nghiệp).', sourceId: 'src_sample' },
  { id: 'wfam_8', kind: 'word_family', root: 'COMPETE', meaning: 'cạnh tranh', n: 'competition', v: 'compete', adj: 'competitive', adv: 'competitively', note: 'Phân biệt competitor (đối thủ) · competitive (có tính cạnh tranh).', sourceId: 'src_pl' },
  { id: 'wfam_9', kind: 'word_family', root: 'EFFICIENCY', meaning: 'hiệu quả / năng suất', n: 'efficiency', v: '', adj: 'efficient', adv: 'efficiently', note: 'Khác effective (tạo ra kết quả tốt) vs efficient (tiết kiệm công sức/thời gian).', sourceId: 'src_89' },
  { id: 'wfam_10', kind: 'word_family', root: 'SIGNIFY', meaning: 'có ý nghĩa, quan trọng', n: 'significance', v: 'signify', adj: 'significant', adv: 'significantly', note: 'Hay ra trong đọc điền & đọc hiểu: a significant increase.', sourceId: 'src_78' }
];

// Starter Confusable Pairs (for Tap-to-Match Game!)
export const SEED_CONFUSABLES = [
  { id: 'cf_1', a: 'economic', aMean: 'thuộc về kinh tế (economic growth)', b: 'economical', bMean: 'tiết kiệm (economical car)', tip: 'Tính từ đuôi -ic thường gắn với lĩnh vực; -ical gắn với tính chất tiết kiệm.', sourceId: 'src_89' },
  { id: 'cf_2', a: 'rise (v, nội ĐT)', aMean: 'tự tăng lên (không có tân ngữ)', b: 'raise (v, ngoại ĐT)', bMean: 'nâng lên / giơ tay / quyên góp (+ O)', tip: 'Prices rise. / Raise your hand.', sourceId: 'src_pl' },
  { id: 'cf_3', a: 'effective', aMean: 'hiệu quả (đạt mục tiêu)', b: 'efficient', bMean: 'năng suất (ít tốn thời gian/tiền)', tip: 'Thuốc chữa bệnh: effective · Hệ thống chạy nhanh ít tốn điện: efficient.', sourceId: 'src_89' },
  { id: 'cf_4', a: 'historic', aMean: 'mang tính lịch sử (sự kiện quan trọng)', b: 'historical', bMean: 'thuộc về lịch sử (tài liệu/phim cổ trang)', tip: 'a historic victory ≠ a historical novel.', sourceId: 'src_vocab' },
  { id: 'cf_5', a: 'make good use of', aMean: 'tận dụng tốt (đi với USE)', b: 'take advantage of', bMean: 'tận dụng / lợi dụng (đi với ADVANTAGE)', tip: 'Cấm nhầm: make advantage / take use.', sourceId: 'src_sample' },
  { id: 'cf_6', a: 'salary', aMean: 'lương cố định theo tháng/năm', b: 'wage', bMean: 'tiền công theo giờ/ngày/tuần', tip: 'Nhân viên văn phòng = salary · Làm thêm theo giờ = hourly wage.', sourceId: 'src_sample' },
  { id: 'cf_7', a: 'immigrant', aMean: 'người nhập cư VÀO nước mới', b: 'emigrant', bMean: 'người xuất cư RỜI nước cũ', tip: 'Mẹo: IM- (vào in) · E- (ra exit).', sourceId: 'src_vocab' },
  { id: 'cf_8', a: 'considerable', aMean: 'đáng kể, lớn (mức độ)', b: 'considerate', bMean: 'chu đáo, biết nghĩ cho người khác', tip: 'considerable amount ≠ considerate person.', sourceId: 'src_89' },
  { id: 'cf_9', a: 'put off', aMean: 'trì hoãn (+ V-ing)', b: 'call off', bMean: 'huỷ bỏ hoàn toàn', tip: 'put off = postpone · call off = cancel.', sourceId: 'src_78' },
  { id: 'cf_10', a: 'result in', aMean: 'dẫn đến kết quả gì (= lead to)', b: 'result from', bMean: 'bắt nguồn từ nguyên nhân gì', tip: 'Nguyên nhân result IN kết quả · Kết quả result FROM nguyên nhân.', sourceId: 'src_pl' }
];

// Suggested V-ACT (March) & TNTHPTQG (June) Roadmap tailored for 15-30 min/day SRS + separate practice blocks
export const ROADMAP_PHASES = [
  {
    id: 'p1',
    period: 'T12 – T1/2027',
    title: 'Chặng 1 · Vá nền & Xây phản xạ 15–30p/ngày',
    target: 'Lên vững 7.0 – 7.5đ',
    focus: [
      'Khóa cô PL + Bộ tổng ôn từ vựng: nạp 10–15 thẻ mới/ngày (Vocab + PV + Collocation).',
      'Sách 555 bài đọc hiểu: mỗi buổi 1 bài ngắn/vừa → bôi đen đa màu & đẩy ngay vào OpenQuiz.',
      'Ôn lại lỗi sai hàng ngày bằng nút "Phiên 15 phút" (nghiêm cấm bỏ chuỗi!).'
    ],
    vactTip: 'V-ACT (T3) rất thích hỏi: tìm lỗi sai ngữ pháp/từ vựng, từ đồng nghĩa/trái nghĩa trong ngữ cảnh, và đọc hiểu suy luận nhanh.',
    tnthptTip: 'TNTHPTQG (T6) nặng cấu trúc 40 câu / 50 phút: đọc điền thông báo, tờ rơi, điền mệnh đề, sắp xếp câu và 2 bài đọc 8–10 câu.'
  },
  {
    id: 'p2',
    period: 'T2 – T3/2027',
    title: 'Chặng 2 · Tăng tốc V-ACT & Đề thực chiến 7–8đ',
    target: 'V-ACT điểm cao · 7.5 – 8.2đ',
    focus: [
      'Chuyển sang sách Thực chiến 7–8đ: làm giấy trước → chụp câu sai/phân vân lên web để sửa sâu.',
      'Tập trung sửa tốc độ làm bài: đọc lướt câu hỏi trước, tránh mất giờ vào 1 câu suy luận.',
      'Mỗi tuần 1–2 lần trộn hết các chế độ OpenQuiz (PV thiếu giới từ + Collocation + Word Family + Cặp dễ nhầm).'
    ],
    vactTip: 'Dành 2 tuần trước V-ACT bấm giờ chặt: 20 câu Tiếng Anh trong tối đa 18–20 phút để chừa thời gian cho Toán & Tư duy khoa học.',
    tnthptTip: 'Vẫn duy trì chuỗi SRS 15 phút/ngày để không rơi từ vựng khi dồn sức thi V-ACT.'
  },
  {
    id: 'p3',
    period: 'T4 – T6/2027',
    title: 'Chặng 3 · Nước rút Thực chiến 8–9đ (Cô PL)',
    target: 'Chốt chắc 8.5 – 9.2đ TNTHPTQG',
    focus: [
      'Cày sách Thực chiến 8–9đ của cô PL + bài đọc khó (8–10 câu) trong 555 bài.',
      'Dùng nút "Hỏi kỹ lại câu hỏi" với mọi câu sai do bẫy từ vựng gần nghĩa / paraphrase / suy luận.',
      '4 tuần cuối: KHÔNG học dàn trải nữa, chỉ làm đề 40 câu/50 phút + quét sạch hàng đợi câu sai & thẻ SRS khó.'
    ],
    vactTip: 'Đã xong V-ACT → dồn toàn bộ năng lượng cho 40 câu TNTHPTQG & các môn thi tốt nghiệp.',
    tnthptTip: 'Chiến thuật 50 phút vàng: 15p đọc điền + sắp xếp → 20p điền mệnh đề + đọc 8 câu → 15p đọc 10 câu & kiểm tra lại.'
  }
];

export const SAMPLE_GROUP_FRIENDS = [
  { id: 'demo_linh', name: 'Bảo Linh', avatar: '🌸', isDemo: true, xp_week: 640, xp_month: 2380, xp_total: 4120, streak_days: 14, cards_mastered: 168, minutes_today: 25, target_score: 9.0 },
  { id: 'demo_khang', name: 'Minh Khang', avatar: '⚡', isDemo: true, xp_week: 520, xp_month: 1940, xp_total: 3250, streak_days: 9, cards_mastered: 132, minutes_today: 20, target_score: 8.5 },
  { id: 'demo_vy', name: 'Thảo Vy', avatar: '📚', isDemo: true, xp_week: 390, xp_month: 1520, xp_total: 2680, streak_days: 6, cards_mastered: 95, minutes_today: 15, target_score: 8.5 }
];
