// Uploads steps while the app is closed, so friends see fresh numbers
// without anyone opening the app. Android runs this roughly every 15 minutes
// (the system decides exactly when, to save battery).
import { Platform } from 'react-native';
import * as BackgroundTask from 'expo-background-task';
import * as TaskManager from 'expo-task-manager';
import { supabase } from './supabase';
import { hasBackgroundAccess } from './health';
import { syncTodaySteps } from './steps';

export const STEP_SYNC_TASK = 'step-sync';

// Must be defined at startup (module scope), before any screen renders.
TaskManager.defineTask(STEP_SYNC_TASK, async () => {
  try {
    const { data } = await supabase.auth.getSession();
    const userId = data.session?.user.id;
    if (!userId) return BackgroundTask.BackgroundTaskResult.Success; // signed out: nothing to do
    if (!(await hasBackgroundAccess())) return BackgroundTask.BackgroundTaskResult.Success;
    await syncTodaySteps(userId);
    return BackgroundTask.BackgroundTaskResult.Success;
  } catch {
    return BackgroundTask.BackgroundTaskResult.Failed;
  }
});

/** Turns on background syncing. Safe to call every time the app opens. */
export async function enableBackgroundSync(): Promise<boolean> {
  if (Platform.OS !== 'android') return false; // iPhone support comes later
  const status = await BackgroundTask.getStatusAsync();
  if (status !== BackgroundTask.BackgroundTaskStatus.Available) return false;
  if (!(await TaskManager.isTaskRegisteredAsync(STEP_SYNC_TASK))) {
    await BackgroundTask.registerTaskAsync(STEP_SYNC_TASK, { minimumInterval: 15 });
  }
  return true;
}

export async function disableBackgroundSync(): Promise<void> {
  if (await TaskManager.isTaskRegisteredAsync(STEP_SYNC_TASK)) {
    await BackgroundTask.unregisterTaskAsync(STEP_SYNC_TASK);
  }
}
