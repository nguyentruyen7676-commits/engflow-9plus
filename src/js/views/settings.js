// Settings View — Editable Highlight Colors, Goals/Countdowns, Real Supabase Cloud Auth & Sync, Gemini API Key, Backup
import { getState, saveState, getLocalConfig, saveLocalConfig, applyHighlightColors, exportBackupJson, replaceActiveState, freshUserState, getLocalProfiles, getActiveProfileId, switchLocalProfile } from '../store.js';
import { DEFAULT_HIGHLIGHT_TYPES } from '../../data/seed_packs.js';
import { initCloud, getCloudStatus, signUpCloud, signInCloud, signOutCloud, pushCloudState, pullCloudState } from '../cloud.js';
import { esc, contrastTextForHex, toast, confirmDialog, copyText } from '../utils.js';

const SQL_SNIPPET_LINK = 'supabase/schema.sql';

export function renderSettingsView(root) {
  const st = getState();
  const cfg = getLocalConfig();
  const cloud = getCloudStatus();
  const localProfs = getLocalProfiles();
  const activeId = getActiveProfileId();

  root.innerHTML = `
    <div class="stack" style="max-width:860px;">
      <div class="section-head">
        <div>
          <h1>Cài đặt, Màu Highlight &amp; Tài khoản Cloud</h1>
          <p>Tuỳ biến màu đánh dấu, lịch thi V-ACT / TNTHPTQG, đồng bộ điện thoại ↔ iPad ↔ máy tính &amp; API AI cá nhân</p>
        </div>
      </div>

      <!-- 1. Profile & Exam Goals -->
      <section class="card stack-sm">
        <h2 style="margin:0;font-family:var(--font-serif);font-size:18px;">Hồ sơ cá nhân &amp; Mục tiêu thi</h2>
        <div class="grid-3">
          <div class="field"><label>Tên hiển thị</label><input class="input" id="set-name" value="${esc(st.profile.name)}" /></div>
          <div class="field"><label>Avatar (Emoji)</label><input class="input" id="set-avatar" value="${esc(st.profile.avatar)}" /></div>
          <div class="field"><label>Mã nhóm BXH</label><input class="input" id="set-group" value="${esc(st.profile.groupCode)}" /></div>
        </div>
        <div class="grid-4">
          <div class="field"><label>Ngày thi V-ACT</label><input class="input" type="date" id="set-vact" value="${esc(st.profile.vactDate)}" /></div>
          <div class="field"><label>Ngày thi TNTHPTQG</label><input class="input" type="date" id="set-tnthpt" value="${esc(st.profile.tnthptDate)}" /></div>
          <div class="field"><label>Ôn mỗi ngày (phút)</label><input class="input" type="number" min="5" max="180" id="set-mins" value="${st.profile.dailyMinutes}" /></div>
          <div class="field">
            <label>Giọng phát âm</label>
            <select class="select" id="set-accent">
              <option value="en-US" ${st.profile.accent === 'en-US' ? 'selected' : ''}>Anh - Mỹ (US)</option>
              <option value="en-GB" ${st.profile.accent === 'en-GB' ? 'selected' : ''}>Anh - Anh (UK)</option>
            </select>
          </div>
        </div>
        <div class="row-between">
          <label class="row small" style="gap:8px;cursor:pointer;">
            <input type="checkbox" id="set-seed" ${st.settings.showSeedLegacy !== false ? 'checked' : ''} />
            <span>Hiển thị bộ mẫu Eng12 có sẵn (372 câu, 12 Cloze, 10 Reading, 295 thẻ)</span>
          </label>
          <button class="btn btn-primary btn-sm" id="set-save-profile">Lưu hồ sơ</button>
        </div>
      </section>

      <!-- 2. Editable Highlight Colors -->
      <section class="card stack-sm">
        <div class="row-between">
          <div>
            <h2 style="margin:0;font-family:var(--font-serif);font-size:18px;">Tuỳ chỉnh màu Highlight</h2>
            <p class="xs muted" style="margin:2px 0 0;">Chỉnh màu &amp; tên nhãn theo gu riêng của bạn — cập nhật ngay lập tức trên mọi bài đọc!</p>
          </div>
          <button class="btn btn-ghost btn-sm" id="hl-reset-colors">Khôi phục màu gốc</button>
        </div>
        <div class="stack-sm" id="hl-color-list">
          ${(st.settings.highlightTypes || []).map((t, i) => `
            <div class="color-row">
              <input type="color" class="color-picker" data-hlc="${i}" value="${esc(t.color)}" />
              <input class="input" data-hll="${i}" value="${esc(t.label)}" style="flex:1;padding:7px 10px;font-size:13.5px;" />
              <mark class="ef-hl" data-hl-type="${esc(t.id)}" style="background:${esc(t.color)};color:${esc(t.textColor || contrastTextForHex(t.color))};white-space:nowrap;">Xem thử</mark>
            </div>
          `).join('')}
        </div>
        <div>
          <button class="btn btn-primary btn-sm" id="hl-save-colors">Lưu bảng màu highlight</button>
        </div>
      </section>

      <!-- 3. Gemini AI API Key -->
      <section class="card stack-sm">
        <div class="row-between">
          <div>
            <h2 style="margin:0;font-family:var(--font-serif);font-size:18px;">AI OCR &amp; Gia sư giải sâu (Gemini API miễn phí)</h2>
            <p class="xs muted" style="margin:2px 0 0;">Key chỉ lưu cục bộ trên thiết bị này, không gửi lên BXH nhóm hay máy chủ bên thứ ba.</p>
          </div>
          <span class="chip ${cfg.geminiApiKey ? 'primary' : 'gold'}">${cfg.geminiApiKey ? 'Đã kết nối' : 'Chưa thêm'}</span>
        </div>
        <div class="grid-2">
          <div class="field">
            <label>Gemini API Key</label>
            <input class="input" type="password" id="cfg-gemini-key" value="${esc(cfg.geminiApiKey)}" placeholder="AIza..." />
          </div>
          <div class="field">
            <label>Model</label>
            <select class="select" id="cfg-gemini-model">
              <option value="gemini-3.5-flash-lite" ${cfg.geminiModel === 'gemini-3.5-flash-lite' ? 'selected' : ''}>gemini-3.5-flash-lite (Khuyên dùng · Nhanh &amp; Đọc ảnh chuẩn)</option>
              <option value="gemini-flash-latest" ${cfg.geminiModel === 'gemini-flash-latest' ? 'selected' : ''}>gemini-flash-latest (Tự động chọn bản Flash mới nhất)</option>
            </select>
          </div>
        </div>
        <div class="row-wrap">
          <button class="btn btn-primary btn-sm" id="cfg-save-ai">Lưu Gemini Key</button>
          <a class="btn btn-outline btn-sm" href="https://aistudio.google.com/apikey" target="_blank" rel="noopener">Lấy key miễn phí tại Google AI Studio ↗</a>
        </div>
      </section>

      <!-- 4. Real Supabase Cloud Auth & Sync -->
      <section class="card stack-sm">
        <div class="row-between">
          <div>
            <h2 style="margin:0;font-family:var(--font-serif);font-size:18px;">Tài khoản Cloud &amp; Đồng bộ nhóm (Supabase Free)</h2>
            <p class="xs muted" style="margin:2px 0 0;">Đồng bộ tiến độ giữa điện thoại, iPad &amp; máy tính + đua BXH thật với bạn bè (tài liệu riêng vẫn khoá RLS bảo mật).</p>
          </div>
          <span class="chip ${cloud.user ? 'primary' : 'gold'}">${cloud.user ? `Đã đăng nhập: ${esc(cloud.user.email)}` : 'Chế độ lưu máy'}</span>
        </div>

        <div class="grid-2">
          <div class="field"><label>Supabase Project URL</label><input class="input" id="cfg-sb-url" value="${esc(cfg.supabaseUrl)}" placeholder="https://xxxx.supabase.co" /></div>
          <div class="field"><label>Supabase Anon Key</label><input class="input" type="password" id="cfg-sb-key" value="${esc(cfg.supabaseAnonKey)}" placeholder="eyJ..." /></div>
        </div>
        <div class="row-wrap">
          <button class="btn btn-outline btn-sm" id="cfg-save-sb">Lưu cấu hình Supabase</button>
          <span class="xs muted">Schema SQL sẵn tại file <code>${SQL_SNIPPET_LINK}</code> (copy dán vào SQL Editor là xong).</span>
        </div>

        ${cloud.configured ? `
          <div class="card soft stack-sm" style="margin-top:4px;">
            ${cloud.user ? `
              <div class="row-between">
                <div class="small">Đang đồng bộ tài khoản <b>${esc(cloud.user.email)}</b></div>
                <div class="row-wrap">
                  <button class="btn btn-soft btn-sm" id="sb-push">Đẩy lên Cloud</button>
                  <button class="btn btn-outline btn-sm" id="sb-pull">Tải từ Cloud</button>
                  <button class="btn btn-danger-soft btn-sm" id="sb-logout">Đăng xuất</button>
                </div>
              </div>
            ` : `
              <div class="grid-2">
                <div class="field"><label>Email</label><input class="input" id="sb-email" type="email" placeholder="ban@gmail.com" /></div>
                <div class="field"><label>Mật khẩu</label><input class="input" id="sb-pass" type="password" placeholder="Tối thiểu 6 ký tự" /></div>
              </div>
              <div class="row-wrap">
                <button class="btn btn-primary btn-sm" id="sb-login">Đăng nhập</button>
                <button class="btn btn-soft btn-sm" id="sb-signup">Đăng ký tài khoản mới</button>
              </div>
            `}
          </div>
        ` : ''}
      </section>

      <!-- 5. Local Profiles & Backup -->
      <section class="card stack-sm">
        <h2 style="margin:0;font-family:var(--font-serif);font-size:18px;">Chuyển hồ sơ trên máy &amp; Sao lưu dữ liệu</h2>
        <div class="row-wrap">
          ${localProfs.map(p => `
            <button class="chip ${p.id === activeId ? 'active' : ''}" data-sw-prof="${esc(p.id)}" style="cursor:pointer;">
              ${esc(p.avatar)} ${esc(p.name)} (${p.xpTotal} XP)
            </button>
          `).join('')}
        </div>
        <div class="row-wrap">
          <button class="btn btn-outline btn-sm" id="bk-export"><i data-lucide="download"></i> Xuất file Backup (.json)</button>
          <label class="btn btn-outline btn-sm" style="cursor:pointer;">
            <i data-lucide="upload"></i> Nhập file Backup
            <input type="file" id="bk-import" accept=".json" style="display:none;" />
          </label>
          <button class="btn btn-danger-soft btn-sm" id="bk-reset">Đặt lại tiến độ</button>
        </div>
      </section>
    </div>
  `;

  // Save profile
  root.querySelector('#set-save-profile').onclick = () => {
    saveState(s => {
      s.profile.name = root.querySelector('#set-name').value.trim() || 'Bạn';
      s.profile.avatar = root.querySelector('#set-avatar').value.trim() || '🌿';
      s.profile.groupCode = (root.querySelector('#set-group').value.trim() || 'TEAM9PLUS').toUpperCase();
      s.profile.vactDate = root.querySelector('#set-vact').value;
      s.profile.tnthptDate = root.querySelector('#set-tnthpt').value;
      s.profile.dailyMinutes = Math.max(5, Number(root.querySelector('#set-mins').value) || 20);
      s.profile.accent = root.querySelector('#set-accent').value;
      s.settings.showSeedLegacy = root.querySelector('#set-seed').checked;
      return s;
    });
    toast('Đã lưu hồ sơ & mục tiêu!');
  };

  // Highlight colors live edit
  root.querySelector('#hl-save-colors').onclick = () => {
    saveState(s => {
      s.settings.highlightTypes = s.settings.highlightTypes.map((t, i) => {
        const col = root.querySelector(`[data-hlc="${i}"]`).value;
        const lbl = root.querySelector(`[data-hll="${i}"]`).value.trim() || t.label;
        return { ...t, color: col, label: lbl, textColor: contrastTextForHex(col) };
      });
      return s;
    });
    applyHighlightColors(getState().settings.highlightTypes);
    toast('Đã cập nhật bảng màu highlight!');
    renderSettingsView(root);
  };
  root.querySelector('#hl-reset-colors').onclick = () => {
    saveState(s => { s.settings.highlightTypes = structuredClone(DEFAULT_HIGHLIGHT_TYPES); return s; });
    applyHighlightColors(DEFAULT_HIGHLIGHT_TYPES);
    toast('Đã khôi phục màu highlight mặc định!');
    renderSettingsView(root);
  };

  // Gemini AI config
  root.querySelector('#cfg-save-ai').onclick = () => {
    saveLocalConfig({
      geminiApiKey: root.querySelector('#cfg-gemini-key').value.trim(),
      geminiModel: root.querySelector('#cfg-gemini-model').value
    });
    toast('Đã lưu Gemini API key trên thiết bị này!');
    renderSettingsView(root);
  };

  // Supabase config & auth
  root.querySelector('#cfg-save-sb').onclick = () => {
    saveLocalConfig({
      supabaseUrl: root.querySelector('#cfg-sb-url').value.trim(),
      supabaseAnonKey: root.querySelector('#cfg-sb-key').value.trim()
    });
    const ok = initCloud();
    toast(ok ? 'Đã kết nối Supabase! Bạn có thể đăng ký/đăng nhập.' : 'Đã xoá/tắt cấu hình Cloud.');
    renderSettingsView(root);
  };
  root.querySelector('#sb-login')?.addEventListener('click', async () => {
    try {
      await signInCloud(root.querySelector('#sb-email').value.trim(), root.querySelector('#sb-pass').value);
      toast('Đăng nhập & đồng bộ thành công!');
      renderSettingsView(root);
    } catch (e) { toast(e.message, 3500); }
  });
  root.querySelector('#sb-signup')?.addEventListener('click', async () => {
    try {
      await signUpCloud(root.querySelector('#sb-email').value.trim(), root.querySelector('#sb-pass').value, st.profile.name);
      toast('Tạo tài khoản thành công! (Kiểm tra email nếu Supabase bật xác nhận)');
      renderSettingsView(root);
    } catch (e) { toast(e.message, 3500); }
  });
  root.querySelector('#sb-logout')?.addEventListener('click', async () => {
    await signOutCloud();
    toast('Đã đăng xuất Cloud.');
    renderSettingsView(root);
  });
  root.querySelector('#sb-push')?.addEventListener('click', async () => {
    const ok = await pushCloudState(getState());
    toast(ok ? 'Đã đẩy dữ liệu lên Cloud!' : 'Đồng bộ lỗi — kiểm tra SQL RLS.');
  });
  root.querySelector('#sb-pull')?.addEventListener('click', async () => {
    const ok = await pullCloudState();
    toast(ok ? 'Đã tải dữ liệu mới nhất từ Cloud!' : 'Không tải được từ Cloud.');
  });

  // Local profile switch & backup
  root.querySelectorAll('[data-sw-prof]').forEach(b => {
    b.onclick = () => { switchLocalProfile(b.dataset.swProf); toast('Đã đổi hồ sơ!'); renderSettingsView(root); };
  });
  root.querySelector('#bk-export').onclick = () => { exportBackupJson(); toast('Đã tải xuống file backup!'); };
  root.querySelector('#bk-import').onchange = async (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    try {
      const data = JSON.parse(await f.text());
      replaceActiveState(data, 'import');
      toast('Đã khôi phục dữ liệu backup!');
      renderSettingsView(root);
    } catch { toast('File JSON không hợp lệ!'); }
  };
  root.querySelector('#bk-reset').onclick = () => {
    confirmDialog('Đặt lại toàn bộ tiến độ?', 'Mọi dữ liệu học trên hồ sơ hiện tại sẽ được đưa về mặc định (nên xuất Backup trước).', () => {
      replaceActiveState(freshUserState(st.profile.name, st.profile.avatar), 'reset');
      toast('Đã đặt lại tiến độ!');
      renderSettingsView(root);
    }, 'Đặt lại', true);
  };
}
