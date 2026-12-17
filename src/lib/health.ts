// Reads step counts from the phone's health store.
// Android: Health Connect (Garmin Connect, Samsung Health, Fitbit, etc. sync into it).
// iOS: Apple Health support is added in a later step.
import { Platform } from 'react-native';
import {
  aggregateRecord,
  getGrantedPermissions,
  getSdkStatus,
  initialize,
  requestPermission,
  SdkAvailabilityStatus,
} from 'react-native-health-connect';

export type HealthStatus = 'ready' | 'not-installed' | 'needs-update' | 'unsupported';

export async function checkHealth(): Promise<HealthStatus> {
  if (Platform.OS !== 'android') return 'unsupported';
  const status = await getSdkStatus();
  if (status === SdkAvailabilityStatus.SDK_UNAVAILABLE) return 'not-installed';
  if (status === SdkAvailabilityStatus.SDK_UNAVAILABLE_PROVIDER_UPDATE_REQUIRED) return 'needs-update';
  return 'ready';
}

/** Asks the person for permission to read steps, including in the background. */
export async function requestStepAccess(): Promise<boolean> {
  await initialize();
  const granted = await requestPermission([
    { accessType: 'read', recordType: 'Steps' },
    { accessType: 'read', recordType: 'BackgroundAccessPermission' },
  ]);
  return granted.some((p) => p.recordType === 'Steps');
}

/** True if step access was already granted (never shows a prompt). */
export async function hasStepAccess(): Promise<boolean> {
  await initialize();
  const granted = await getGrantedPermissions();
  return granted.some((p) => p.recordType === 'Steps' && p.accessType === 'read');
}

/** True if the app may read Health Connect while closed (Android 14+ asks separately). */
export async function hasBackgroundAccess(): Promise<boolean> {
  await initialize();
  const granted = await getGrantedPermissions();
  return granted.some((p) => p.recordType === 'BackgroundAccessPermission');
}

/** Total steps on a calendar day (local time). For today, counts up to now. */
export async function getStepsForDay(day: Date): Promise<number> {
  await initialize();
  const start = new Date(day);
  start.setHours(0, 0, 0, 0);
  const end = new Date(start);
  end.setDate(end.getDate() + 1);
  const now = new Date();
  const result = await aggregateRecord({
    recordType: 'Steps',
    timeRangeFilter: {
      operator: 'between',
      startTime: start.toISOString(),
      endTime: (end < now ? end : now).toISOString(),
    },
  });
  return result.COUNT_TOTAL ?? 0;
}

export const getTodaySteps = () => getStepsForDay(new Date());
