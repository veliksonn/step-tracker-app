// Saving my steps and reading friends' steps.
import { Platform } from 'react-native';
import { getStepsForDay } from './health';
import { supabase } from './supabase';
import { localDay } from './dates';

export type LeaderboardRow = { user_id: string; display_name: string; total_steps: number };

async function saveDay(userId: string, day: Date, steps: number) {
  const { error } = await supabase.from('daily_steps').upsert(
    {
      user_id: userId,
      day: localDay(day),
      steps,
      source: Platform.OS === 'android' ? 'health_connect' : 'apple_health',
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'user_id,day' },
  );
  if (error) throw error;
}

/**
 * Reads today's and yesterday's steps from the phone and saves them.
 * Yesterday is included because a watch often syncs the last steps of the day after midnight.
 * Returns today's step count.
 */
export async function syncTodaySteps(userId: string): Promise<number> {
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);
  const [todaySteps, yesterdaySteps] = await Promise.all([getStepsForDay(today), getStepsForDay(yesterday)]);
  await Promise.all([saveDay(userId, today, todaySteps), saveDay(userId, yesterday, yesterdaySteps)]);
  return todaySteps;
}

export async function getLeaderboard(startDay: string, endDay: string): Promise<LeaderboardRow[]> {
  const { data, error } = await supabase.rpc('leaderboard', { start_day: startDay, end_day: endDay });
  if (error) throw error;
  return ((data ?? []) as LeaderboardRow[]).map((r) => ({ ...r, total_steps: Number(r.total_steps) }));
}

/** Calls `onChange` whenever anyone I can see saves new steps. Returns an unsubscribe function. */
export function watchSteps(onChange: () => void): () => void {
  const channel = supabase
    .channel('daily_steps_changes')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'daily_steps' }, onChange)
    .subscribe();
  return () => {
    supabase.removeChannel(channel);
  };
}

export async function addFriend(code: string): Promise<void> {
  const { error } = await supabase.rpc('accept_invite', { code });
  if (error) throw new Error(error.message);
}

export async function removeFriend(myId: string, friendId: string): Promise<void> {
  // Friendships are stored both ways; I can only delete my own row, the friend keeps seeing me
  // until they remove me too. That's fine for a first version.
  const { error } = await supabase.from('friendships').delete().eq('user_id', myId).eq('friend_id', friendId);
  if (error) throw error;
}
