// Supabase Free Tier Cloud Auth, Private State Sync & Group Study Leaderboard
import { createClient } from '@supabase/supabase-js';
import { getLocalConfig, getState, replaceActiveState, setCloudSyncHandler } from './store.js';
import { debounce, todayKey, weekKey, monthKey } from './utils.js';

let client = null;
let currentUser = null;
let syncStatus = 'local'; // 'local' | 'syncing' | 'synced' | 'error'
let statusListeners = new Set();

export function onCloudStatus(fn) {
  statusListeners.add(fn);
  return () => statusListeners.delete(fn);
}

function setStatus(s) {
  syncStatus = s;
  statusListeners.forEach(fn => fn(s, currentUser));
}

export function getCloudStatus() {
  return { status: syncStatus, user: currentUser, configured: Boolean(client) };
}

export function initCloud() {
  const cfg = getLocalConfig();
  if (!cfg.supabaseUrl || !cfg.supabaseAnonKey) {
    client = null;
    currentUser = null;
    setStatus('local');
    return false;
  }
  try {
    client = createClient(cfg.supabaseUrl.trim(), cfg.supabaseAnonKey.trim());
    client.auth.getSession().then(({ data }) => {
      currentUser = data?.session?.user || null;
      if (currentUser) {
        setStatus('synced');
        pullCloudState();
      } else {
        setStatus('local');
      }
    });
    client.auth.onAuthStateChange((_evt, session) => {
      currentUser = session?.user || null;
      if (currentUser) setStatus('synced');
      else setStatus('local');
    });
    setCloudSyncHandler(debouncedPush);
    return true;
  } catch (e) {
    console.warn('Supabase init failed:', e);
    client = null;
    setStatus('error');
    return false;
  }
}

export async function signUpCloud(email, password, displayName) {
  if (!client) throw new Error('Chưa cấu hình Supabase URL & Anon Key trong Cài đặt.');
  const { data, error } = await client.auth.signUp({
    email,
    password,
    options: { data: { display_name: displayName || email.split('@')[0] } }
  });
  if (error) throw error;
  currentUser = data.user;
  setStatus('synced');
  await pushCloudState(getState());
  return data;
}

export async function signInCloud(email, password) {
  if (!client) throw new Error('Chưa cấu hình Supabase URL & Anon Key trong Cài đặt.');
  const { data, error } = await client.auth.signInWithPassword({ email, password });
  if (error) throw error;
  currentUser = data.user;
  setStatus('synced');
  await pullCloudState();
  return data;
}

export async function signOutCloud() {
  if (!client) return;
  await client.auth.signOut();
  currentUser = null;
  setStatus('local');
}

export async function pushCloudState(st = getState()) {
  if (!client || !currentUser) return false;
  try {
    setStatus('syncing');
    const { error: stateErr } = await client
      .from('user_states')
      .upsert({
        user_id: currentUser.id,
        state_json: st,
        updated_at: new Date().toISOString()
      }, { onConflict: 'user_id' });
    if (stateErr) throw stateErr;

    // Also update group leaderboard summary (NO private documents/highlights!)
    const tk = todayKey();
    const cardsMastered = Object.values(st.srsStatus || {}).filter(v => v === 'known').length;
    const { error: profErr } = await client
      .from('profiles')
      .upsert({
        id: currentUser.id,
        display_name: st.profile?.name || 'Học sinh',
        avatar_emoji: st.profile?.avatar || '🌿',
        group_code: (st.profile?.groupCode || 'TEAM9PLUS').toUpperCase(),
        target_score: Number(st.profile?.targetScore || 8.5),
        xp_total: st.xpTotal || 0,
        xp_week: st.weekKey === weekKey() ? (st.xpWeek || 0) : 0,
        xp_month: st.monthKey === monthKey() ? (st.xpMonth || 0) : 0,
        streak_days: st.streakDays || 0,
        longest_streak: st.longestStreak || 0,
        week_key: weekKey(),
        month_key: monthKey(),
        minutes_today: Math.round(st.activityLog?.[tk]?.mins || 0),
        cards_mastered: cardsMastered,
        questions_done: Object.keys(st.answers || {}).length,
        last_study_date: st.lastStudyDate || '',
        updated_at: new Date().toISOString()
      }, { onConflict: 'id' });
    if (profErr) throw profErr;

    setStatus('synced');
    return true;
  } catch (e) {
    console.warn('Cloud push failed:', e);
    setStatus('error');
    return false;
  }
}

const debouncedPush = debounce((st) => pushCloudState(st), 1800);

export async function pullCloudState() {
  if (!client || !currentUser) return false;
  try {
    setStatus('syncing');
    const { data, error } = await client
      .from('user_states')
      .select('state_json, updated_at')
      .eq('user_id', currentUser.id)
      .maybeSingle();
    if (error) throw error;
    if (data?.state_json && Object.keys(data.state_json).length > 0) {
      const local = getState();
      const cloud = data.state_json;
      // Merge only if cloud has more progress or user just logged in
      if ((cloud.xpTotal || 0) >= (local.xpTotal || 0) || Object.keys(local.answers || {}).length === 0) {
        replaceActiveState(cloud, 'cloud');
      } else {
        await pushCloudState(local);
      }
    } else {
      await pushCloudState(getState());
    }
    setStatus('synced');
    return true;
  } catch (e) {
    console.warn('Cloud pull failed:', e);
    setStatus('error');
    return false;
  }
}

export async function fetchGroupLeaderboard(groupCode) {
  if (!client || !currentUser) return null;
  try {
    const { data, error } = await client
      .from('profiles')
      .select('*')
      .eq('group_code', (groupCode || 'TEAM9PLUS').toUpperCase())
      .order('xp_week', { ascending: false })
      .limit(50);
    if (error) throw error;
    return data || [];
  } catch (e) {
    console.warn('Leaderboard fetch failed:', e);
    return null;
  }
}
