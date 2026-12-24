// Today View — Zero-friction 15-30m daily launchpad + V-ACT/TNTHPTQG Countdowns + Smart Roadmap
import { getState, getAllQuestions, getAllCards, getDueCards, getDueWrongQuestions, getDisplayStreak } from '../store.js';
import { ROADMAP_PHASES } from '../../data/seed_packs.js';
import { daysUntil, todayKey, esc } from '../utils.js';

export function renderTodayView(root, nav) {
  const st = getState();
  const streak = getDisplayStreak(st);
  const tk = todayKey();
  const todayLog = st.activityLog?.[tk] || { xp: 0, mins: 0, qs: 0, cards: 0 };
  const dailyGoalMin = Number(st.profile.dailyMinutes || 20);
  const pct = Math.min(100, Math.round((todayLog.mins / Math.max(1, dailyGoalMin)) * 100));

  const vactDays = daysUntil(st.profile.vactDate);
  const thptDays = daysUntil(st.profile.tnthptDate);
  const dueCards = getDueCards(st);
  const wrongQs = getDueWrongQuestions(st);
  const allQs = getAllQuestions(st);
  const allCards = getAllCards(st);
  const masteredCount = Object.values(st.srsStatus || {}).filter(v => v === 'known').length;

  // Weakest category detection
  const rankedWeak = Object.entries(st.stats || {})
    .filter(([, s]) => s.right + s.wrong >= 2)
    .map(([cat, s]) => ({ cat, acc: Math.round((s.right / (s.right + s.wrong)) * 100), total: s.right + s.wrong }))
    .sort((a, b) => a.acc - b.acc);
  const weakest = rankedWeak[0];

  root.innerHTML = `
    <div class="stack">
      <!-- Hero Launchpad -->
      <section class="hero-launch">
        <div>
          <span class="chip" style="background:rgba(255,255,255,0.16);color:#fff;margin-bottom:10px;">
            🔥 Chuỗi ${streak} ngày · Mục tiêu ${dailyGoalMin}p ôn mỗi ngày
          </span>
          <h1>Chào ${esc(st.profile.name)}, hôm nay chỉ cần bấm 1 nút để giữ phong độ 9+</h1>
          <p>
            Hệ thống đã gom sẵn <b>${wrongQs.length} câu sai cần xử lý</b> và <b>${dueCards.length} thẻ từ/PV/collocation đến hạn</b>. Không cần tự dò lại sách giấy!
          </p>
          <div class="hero-cta-row">
            <button class="btn btn-cream btn-lg" id="today-start-rescue">
              <i data-lucide="play"></i> Phiên cứu điểm 15 phút
            </button>
            <button class="btn btn-glass btn-lg" id="today-quick-import">
              <i data-lucide="camera"></i> Chụp đề / Nạp bài
            </button>
          </div>
        </div>

        <div class="hero-stats-box">
          <div class="countdown-row">
            <div class="countdown-mini">
              <span>V-ACT (ĐGNL)</span>
              <strong>${vactDays !== null ? (vactDays >= 0 ? `${vactDays} ngày` : 'Đã qua') : 'Đặt lịch'}</strong>
            </div>
            <div class="countdown-mini">
              <span>TNTHPTQG</span>
              <strong>${thptDays !== null ? (thptDays >= 0 ? `${thptDays} ngày` : 'Đã qua') : 'Đặt lịch'}</strong>
            </div>
          </div>
          <div>
            <div class="row-between small" style="margin-bottom:5px;color:rgba(255,255,255,0.9);">
              <span>Tiến độ hôm nay (${Math.round(todayLog.mins)} / ${dailyGoalMin} phút)</span>
              <strong>${pct}%</strong>
            </div>
            <div class="progress-track light"><div class="progress-fill gold" style="width:${pct}%"></div></div>
          </div>
          <div class="row-between xs" style="color:rgba(255,255,255,0.78);">
            <span>Đã làm hôm nay: <b>${todayLog.qs}</b> câu · <b>${todayLog.cards}</b> thẻ</span>
            <span>+${todayLog.xp} XP</span>
          </div>
        </div>
      </section>

      <!-- KPI Strip -->
      <section class="grid-4">
        <button class="card interactive kpi-tile" id="kpi-go-wrong">
          <span class="label">Câu sai cần làm lại</span>
          <strong class="value ${wrongQs.length ? 'danger-text' : 'success-text'}">${wrongQs.length}</strong>
          <span class="sub">Chạm để luyện ngay →</span>
        </button>
        <button class="card interactive kpi-tile" id="kpi-go-srs">
          <span class="label">Thẻ SRS đến hạn</span>
          <strong class="value gold-text">${dueCards.length}</strong>
          <span class="sub">Vocab · PV · Colloc · WF</span>
        </button>
        <div class="card kpi-tile">
          <span class="label">Từ đã thuộc vững</span>
          <strong class="value success-text">${masteredCount}</strong>
          <span class="sub">trên ${allCards.length} thẻ trong kho</span>
        </div>
        <div class="card kpi-tile">
          <span class="label">Điểm yếu ưu tiên</span>
          <strong class="value" style="font-size:19px;">${weakest ? `${weakest.acc}%` : 'Chưa rõ'}</strong>
          <span class="sub">${weakest ? esc(weakest.cat) : `Ngân hàng ${allQs.length} câu sẵn sàng`}</span>
        </div>
      </section>

      <!-- Quick Modes for Lazy Review -->
      <section>
        <div class="section-head" style="margin-bottom:10px;">
          <h2>Chọn nhanh theo tâm trạng hôm nay</h2>
        </div>
        <div class="grid-3">
          <button class="card interactive" id="qm-openquiz">
            <span class="chip gold" style="margin-bottom:8px;">OpenQuiz Lab</span>
            <h3 style="margin:0 0 4px;font-size:15.5px;">Trộn PV + Collocation + Word Form</h3>
            <p class="small muted" style="margin:0;">Gõ giới từ còn thiếu, gõ cụm từ, điền họ từ &amp; ghép cặp dễ nhầm.</p>
          </button>
          <button class="card interactive" id="qm-reading">
            <span class="chip primary" style="margin-bottom:8px;">Highlight trực tiếp</span>
            <h3 style="margin:0 0 4px;font-size:15.5px;">Đọc hiểu &amp; Đọc điền (Cloze)</h3>
            <p class="small muted" style="margin:0;">Bôi đen đa màu từ chưa hiểu, lưu ghi chú &amp; đẩy 1 chạm vào SRS.</p>
          </button>
          <button class="card interactive" id="qm-paper">
            <span class="chip blue" style="margin-bottom:8px;">Làm sách giấy</span>
            <h3 style="margin:0 0 4px;font-size:15.5px;">Chụp câu sai / Tô phiếu nhanh</h3>
            <p class="small muted" style="margin:0;">Làm trên sách 7–8đ, 8–9đ xong chỉ đưa câu sai lên web để nhớ lâu.</p>
          </button>
        </div>
      </section>

      <!-- 5-Book Shelf Snapshot -->
      <section>
        <div class="section-head" style="margin-bottom:10px;">
          <div>
            <h2>Kệ tài liệu cá nhân của bạn</h2>
            <p>Mỗi nguồn tách riêng để dễ ôn tập kiểm tra trên trường lẫn V-ACT &amp; TNTHPTQG</p>
          </div>
          <button class="btn btn-outline btn-sm" id="today-go-lib"><i data-lucide="folder-plus"></i> Quản lý &amp; Nạp bài</button>
        </div>
        <div class="grid-3">
          ${st.sources.slice(0, 6).map(src => {
            const qCount = allQs.filter(q => q.sourceId === src.id).length;
            const cCount = allCards.filter(c => c.sourceId === src.id).length;
            return `
              <button class="card interactive book-card" data-open-src="${esc(src.id)}">
                <div class="book-top">
                  <div class="book-icon" style="background:${esc(src.color)}"><i data-lucide="${esc(src.icon || 'book-open')}"></i></div>
                  <span class="chip">${esc(src.short)}</span>
                </div>
                <div>
                  <h3>${esc(src.name)}</h3>
                  <p>${esc(src.desc)}</p>
                </div>
                <div class="book-counts">
                  <span>${qCount} câu hỏi</span>
                  <span>${cCount} thẻ từ</span>
                </div>
              </button>`;
          }).join('')}
        </div>
      </section>

      <!-- Tailored V-ACT (March) -> TNTHPTQG (June) Roadmap -->
      <section class="card stack">
        <div class="section-head">
          <div>
            <h2>Lộ trình gợi ý: V-ACT (T3) → TNTHPTQG (T6)</h2>
            <p>Thiết kế riêng cho mục tiêu 8–9đ với 15–30 phút ôn lặp mỗi ngày + giờ riêng nạp bài từ 4 cuốn sách &amp; khóa cô PL</p>
          </div>
        </div>
        <div class="stack">
          ${ROADMAP_PHASES.map(p => `
            <div class="roadmap-phase">
              <div class="row-wrap" style="margin-bottom:4px;">
                <span class="chip primary">${esc(p.period)}</span>
                <span class="chip gold">${esc(p.target)}</span>
              </div>
              <h3 style="margin:4px 0 6px;font-size:15.5px;">${esc(p.title)}</h3>
              <ul style="margin:0 0 8px;padding-left:18px;font-size:13px;color:var(--ink-soft);line-height:1.6;">
                ${p.focus.map(f => `<li>${esc(f)}</li>`).join('')}
              </ul>
              <div class="grid-2">
                <div class="card soft compact xs"><strong>V-ACT:</strong> ${esc(p.vactTip)}</div>
                <div class="card soft compact xs"><strong>TNTHPTQG:</strong> ${esc(p.tnthptTip)}</div>
              </div>
            </div>
          `).join('')}
        </div>
      </section>
    </div>
  `;

  root.querySelector('#today-start-rescue').onclick = () => nav.goPractice({ mode: wrongQs.length ? 'wrong' : 'mix40' });
  root.querySelector('#today-quick-import').onclick = () => nav.goLibrary('import');
  root.querySelector('#kpi-go-wrong').onclick = () => nav.goPractice({ mode: 'wrong' });
  root.querySelector('#kpi-go-srs').onclick = () => nav.goVocab({ mode: 'mix', dueOnly: dueCards.length > 0 });
  root.querySelector('#qm-openquiz').onclick = () => nav.goVocab({ mode: 'mix' });
  root.querySelector('#qm-reading').onclick = () => nav.goPractice({ mode: 'reading' });
  root.querySelector('#qm-paper').onclick = () => nav.goLibrary('paper');
  root.querySelector('#today-go-lib').onclick = () => nav.goLibrary('shelf');
  root.querySelectorAll('[data-open-src]').forEach(b => {
    b.onclick = () => nav.goLibrary('shelf', b.dataset.openSrc);
  });
}
