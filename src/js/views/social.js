// Streak, Effort Heatmap, Mastery Chart & Group Study Effort Leaderboard
import Chart from 'chart.js/auto';
import { getState, getDisplayStreak, getLocalProfiles, CAT_LABELS, createLocalProfile, switchLocalProfile } from '../store.js';
import { getCloudStatus, fetchGroupLeaderboard } from '../cloud.js';
import { SAMPLE_GROUP_FRIENDS } from '../../data/seed_packs.js';
import { esc, todayKey, toast, openModal } from '../utils.js';

let period = 'week'; // 'week' | 'month' | 'total'
let masteryChart = null;
let cloudRows = null;

export function renderSocialView(root) {
  const st = getState();
  const streak = getDisplayStreak(st);
  const cloud = getCloudStatus();

  // Build 28-day heatmap
  const heatCells = [];
  for (let i = 27; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const key = todayKey(d);
    const log = st.activityLog?.[key];
    const xp = log?.xp || 0;
    const lvl = xp >= 80 ? 'l3' : xp >= 35 ? 'l2' : xp > 0 ? 'l1' : '';
    heatCells.push(`<div class="heat-cell ${lvl} ${i === 0 ? 'today' : ''}" title="${key}: ${xp} XP">${d.getDate()}</div>`);
  }

  // Build leaderboard rows (live Supabase group if logged in, else local profiles + clearly labeled demo friends)
  const myMastered = Object.values(st.srsStatus || {}).filter(v => v === 'known').length;
  let rows = [];
  const usingCloud = Boolean(cloud.user && cloudRows);

  if (usingCloud) {
    rows = cloudRows.map(r => ({
      id: r.id,
      name: r.display_name,
      avatar: r.avatar_emoji || '🌿',
      xp_week: r.xp_week || 0,
      xp_month: r.xp_month || 0,
      xp_total: r.xp_total || 0,
      streak_days: r.streak_days || 0,
      cards_mastered: r.cards_mastered || 0,
      minutes_today: r.minutes_today || 0,
      isMe: r.id === cloud.user.id
    }));
  } else {
    const locals = getLocalProfiles().map(p => ({
      id: p.id,
      name: p.name,
      avatar: p.avatar,
      xp_week: p.xpWeek,
      xp_month: p.xpMonth,
      xp_total: p.xpTotal,
      streak_days: p.streakDays,
      cards_mastered: p.cardsMastered,
      minutes_today: Math.round(p.minutesToday),
      isMe: p.name === st.profile.name && p.xpTotal === st.xpTotal
    }));
    rows = [...locals, ...SAMPLE_GROUP_FRIENDS];
  }

  const metricKey = period === 'week' ? 'xp_week' : period === 'month' ? 'xp_month' : 'xp_total';
  rows.sort((a, b) => (b[metricKey] || 0) - (a[metricKey] || 0));

  root.innerHTML = `
    <div class="stack">
      <div class="section-head">
        <div>
          <h1>Chuỗi học tập &amp; Bảng xếp hạng chăm học</h1>
          <p>Xếp hạng theo <b>nỗ lực ôn tập đều đặn (XP)</b> — ai chăm mỗi ngày đều leo Top, không chỉ phụ thuộc điểm thi thử!</p>
        </div>
        <div class="row-wrap">
          <span class="chip primary">Mã nhóm: <b>${esc(st.profile.groupCode)}</b></span>
          <button class="btn btn-outline btn-sm" id="soc-add-prof"><i data-lucide="user-plus"></i> Tạo hồ sơ bạn mới</button>
        </div>
      </div>

      <!-- Streak Hero + Heatmap -->
      <div class="grid-2">
        <div class="card stack-sm">
          <div class="row-between">
            <div class="row" style="gap:12px;">
              <div style="font-size:38px;line-height:1;">🔥</div>
              <div>
                <div class="xs muted" style="font-weight:700;text-transform:uppercase;">Chuỗi ngày hiện tại</div>
                <div class="serif" style="font-size:32px;font-weight:700;line-height:1.1;">${streak} ngày</div>
              </div>
            </div>
            <div style="text-align:right;">
              <div class="xs muted">Kỷ lục</div>
              <strong>${st.longestStreak || streak} ngày</strong>
            </div>
          </div>
          <div class="grid-3" style="gap:8px;margin-top:4px;">
            <div class="card soft compact" style="text-align:center;">
              <div class="xs muted">XP Tuần</div>
              <strong class="gold-text" style="font-size:18px;">${st.xpWeek || 0}</strong>
            </div>
            <div class="card soft compact" style="text-align:center;">
              <div class="xs muted">Tổng XP</div>
              <strong class="success-text" style="font-size:18px;">${st.xpTotal || 0}</strong>
            </div>
            <div class="card soft compact" style="text-align:center;">
              <div class="xs muted">Thẻ thuộc</div>
              <strong style="font-size:18px;">${myMastered}</strong>
            </div>
          </div>
          <div class="xs muted" style="padding-top:6px;border-top:1px solid var(--border);">
            Cách tính XP: Làm đúng <b>+10</b> · Làm sai vẫn cố gắng <b>+4</b> · Ôn thẻ SRS <b>+7–10</b> · Nạp tài liệu <b>+15–20</b> · Nộp đề <b>+35</b>.
          </div>
        </div>

        <div class="card stack-sm">
          <div class="row-between">
            <h3 style="margin:0;font-family:var(--font-serif);font-size:17px;">Lịch chăm học 28 ngày gần nhất</h3>
            <span class="xs muted">Càng đậm càng chăm</span>
          </div>
          <div class="heatmap-grid">${heatCells.join('')}</div>
        </div>
      </div>

      <!-- Leaderboard -->
      <div class="card stack-sm">
        <div class="row-between">
          <div>
            <h2 style="margin:0;font-family:var(--font-serif);font-size:19px;">Bảng xếp hạng nhóm · ${esc(st.profile.groupCode)}</h2>
            <p class="xs muted" style="margin:2px 0 0;">
              ${usingCloud
                ? '🟢 Đang đồng bộ trực tiếp qua Supabase Cloud.'
                : '💡 Đang hiển thị hồ sơ trên máy kèm 3 bạn mẫu. Kết nối Supabase trong Cài đặt để đua BXH thật giữa điện thoại/máy của cả nhóm!'}
            </p>
          </div>
          <div class="segmented">
            <button class="${period === 'week' ? 'active' : ''}" data-per="week">Tuần này</button>
            <button class="${period === 'month' ? 'active' : ''}" data-per="month">Tháng này</button>
            <button class="${period === 'total' ? 'active' : ''}" data-per="total">Tất cả</button>
          </div>
        </div>

        <div class="stack-sm">
          ${rows.map((r, i) => `
            <div class="leader-row ${r.isMe ? 'me' : ''}">
              <div class="rank-num ${i === 0 ? 'r1' : i === 1 ? 'r2' : i === 2 ? 'r3' : ''}">${i + 1}</div>
              <div class="avatar">${esc(r.avatar)}</div>
              <div style="flex:1;min-width:0;">
                <div class="row" style="gap:6px;">
                  <strong>${esc(r.name)} ${r.isMe ? '<span class="chip primary">Bạn</span>' : ''} ${r.isDemo ? '<span class="chip">Mẫu</span>' : ''}</strong>
                </div>
                <div class="xs muted">🔥 ${r.streak_days} ngày · 📚 ${r.cards_mastered} thẻ thuộc · ⏱️ ${r.minutes_today}p hôm nay</div>
              </div>
              <div style="text-align:right;">
                <div class="serif" style="font-size:20px;font-weight:700;color:var(--primary);">${r[metricKey] || 0}</div>
                <div class="xs muted">XP</div>
              </div>
            </div>
          `).join('')}
        </div>
      </div>

      <!-- Mastery Analytics Chart -->
      <div class="card stack-sm">
        <h2 style="margin:0;font-family:var(--font-serif);font-size:18px;">Độ vững theo chuyên đề</h2>
        <div style="position:relative;height:280px;width:100%;"><canvas id="soc-mastery-chart"></canvas></div>
      </div>
    </div>
  `;

  root.querySelectorAll('[data-per]').forEach(b => {
    b.onclick = () => { period = b.dataset.per; renderSocialView(root); };
  });

  root.querySelector('#soc-add-prof').onclick = () => {
    openModal({
      title: 'Tạo hồ sơ bạn cùng học (trên máy)',
      bodyHtml: `
        <div class="field"><label>Tên hiển thị</label><input class="input" id="np-name" placeholder="VD: Minh Thư" /></div>
        <div class="grid-2">
          <div class="field"><label>Avatar Emoji</label><input class="input" id="np-av" value="✨" /></div>
          <div class="field"><label>Mã nhóm</label><input class="input" id="np-grp" value="${esc(st.profile.groupCode)}" /></div>
        </div>
        <p class="xs muted" style="margin:0;">Hồ sơ mới sẽ có kho sách, ghi chú, chuỗi &amp; XP tách riêng hoàn toàn.</p>
      `,
      footerHtml: `<button class="btn btn-outline btn-sm" id="np-c">Huỷ</button><button class="btn btn-primary btn-sm" id="np-ok">Tạo &amp; chuyển sang</button>`,
      onMount: (m, close) => {
        m.querySelector('#np-c').onclick = close;
        m.querySelector('#np-ok').onclick = () => {
          const name = m.querySelector('#np-name').value.trim();
          if (!name) return;
          createLocalProfile(name, m.querySelector('#np-av').value.trim() || '✨', m.querySelector('#np-grp').value);
          close();
          toast(`Đã tạo hồ sơ ${name}!`);
          renderSocialView(root);
        };
      }
    });
  };

  // Switch local profile quick-click on non-demo local rows
  if (!usingCloud) {
    root.querySelectorAll('.leader-row').forEach((rowEl, idx) => {
      const r = rows[idx];
      if (!r?.isDemo && !r?.isMe && String(r?.id).startsWith('prof_') || r?.id === 'local_me') {
        rowEl.style.cursor = 'pointer';
        rowEl.title = 'Chạm để chuyển sang hồ sơ này';
        rowEl.onclick = () => { switchLocalProfile(r.id); toast(`Đã chuyển sang ${r.name}`); renderSocialView(root); };
      }
    });
  }

  // Render Chart.js mastery bars
  const cats = Object.keys(CAT_LABELS);
  const pcts = cats.map(c => {
    const s = st.stats?.[c];
    return !s || s.right + s.wrong === 0 ? 0 : Math.round((s.right / (s.right + s.wrong)) * 100);
  });
  const colors = pcts.map((p, i) => {
    const s = st.stats?.[cats[i]];
    if (!s || s.right + s.wrong === 0) return '#E5DFD3';
    return p >= 80 ? '#0F5C4D' : p >= 50 ? '#B07E0E' : '#B43C38';
  });
  const ctx = root.querySelector('#soc-mastery-chart')?.getContext('2d');
  if (ctx) {
    if (masteryChart) masteryChart.destroy();
    masteryChart = new Chart(ctx, {
      type: 'bar',
      data: { labels: cats.map(c => CAT_LABELS[c]), datasets: [{ data: pcts, backgroundColor: colors, borderRadius: 6, barThickness: 12 }] },
      options: {
        indexAxis: 'y', responsive: true, maintainAspectRatio: false,
        scales: { x: { min: 0, max: 100, ticks: { callback: v => v + '%' } }, y: { grid: { display: false }, ticks: { font: { size: 11 } } } },
        plugins: { legend: { display: false } }
      }
    });
  }

  // Fetch live cloud leaderboard if connected
  if (cloud.user && !cloudRows) {
    fetchGroupLeaderboard(st.profile.groupCode).then(data => {
      if (data) { cloudRows = data; renderSocialView(root); }
    });
  }
}
