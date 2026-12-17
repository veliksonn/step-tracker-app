import { useCallback, useEffect, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { useAuth } from '../../lib/auth';
import { checkHealth, hasBackgroundAccess, hasStepAccess, requestStepAccess, type HealthStatus } from '../../lib/health';
import { enableBackgroundSync } from '../../lib/backgroundSync';
import { getLeaderboard, syncTodaySteps, watchSteps, type LeaderboardRow } from '../../lib/steps';
import { localDay } from '../../lib/dates';
import { LeaderboardList } from '../../components/LeaderboardList';
import { Button, colors, ErrorText } from '../../components/ui';

export default function TodayScreen() {
  const { session } = useAuth();
  const userId = session?.user.id;
  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [hasAccess, setHasAccess] = useState(false);
  const [background, setBackground] = useState<boolean | null>(null);
  const [mySteps, setMySteps] = useState<number | null>(null);
  const [rows, setRows] = useState<LeaderboardRow[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadBoard = useCallback(async () => {
    const today = localDay();
    setRows(await getLeaderboard(today, today));
  }, []);

  const refresh = useCallback(async () => {
    if (!userId) return;
    setRefreshing(true);
    setError(null);
    try {
      if (hasAccess) setMySteps(await syncTodaySteps(userId));
      await loadBoard();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setRefreshing(false);
    }
  }, [userId, hasAccess, loadBoard]);

  useEffect(() => {
    checkHealth().then(async (status) => {
      setHealth(status);
      if (status === 'ready') setHasAccess(await hasStepAccess().catch(() => false));
    });
  }, []);

  // Once steps can be read, turn on background syncing (if allowed).
  useEffect(() => {
    if (!hasAccess) return;
    (async () => {
      const allowed = await hasBackgroundAccess().catch(() => false);
      setBackground(allowed && (await enableBackgroundSync().catch(() => false)));
    })();
  }, [hasAccess]);

  useFocusEffect(
    useCallback(() => {
      refresh();
    }, [refresh]),
  );

  // Live updates when a friend's steps change.
  useEffect(() => watchSteps(() => loadBoard().catch(() => {})), [loadBoard]);

  const connect = async () => {
    const ok = await requestStepAccess();
    setHasAccess(ok);
    if (!ok) setError('Step access was not granted. You can change this in Health Connect settings.');
    else {
      const allowed = await hasBackgroundAccess().catch(() => false);
      setBackground(allowed && (await enableBackgroundSync().catch(() => false)));
    }
  };

  return (
    <ScrollView
      contentContainerStyle={styles.container}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} />}
    >
      <View style={styles.hero}>
        <Text style={styles.heroLabel}>Your steps today</Text>
        <Text style={styles.heroSteps}>{mySteps === null ? '–' : mySteps.toLocaleString()}</Text>
      </View>

      {health === 'ready' && !hasAccess && <Button title="Connect Health Connect" onPress={connect} />}
      {hasAccess && background === true && (
        <Text style={styles.note}>Background updates are on. Friends see your steps without you opening the app.</Text>
      )}
      {hasAccess && background === false && (
        <>
          <Text style={styles.note}>
            Allow "Access data in the background" so your steps update while the app is closed.
          </Text>
          <Button title="Allow background updates" variant="secondary" onPress={connect} />
        </>
      )}
      {health === 'not-installed' && (
        <Text style={styles.note}>Install Health Connect from the Play Store, then reopen the app.</Text>
      )}
      {health === 'needs-update' && <Text style={styles.note}>Update Health Connect from the Play Store.</Text>}
      {health === 'unsupported' && <Text style={styles.note}>Apple Health support is coming soon.</Text>}
      <ErrorText>{error}</ErrorText>

      <Text style={styles.section}>Today with friends</Text>
      <LeaderboardList rows={rows} myId={userId} />
      <Text style={styles.hint}>Pull down to refresh.</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 20, gap: 12 },
  hero: { alignItems: 'center', paddingVertical: 24, borderRadius: 20, backgroundColor: colors.greenLight },
  heroLabel: { fontSize: 16, color: colors.muted },
  heroSteps: { fontSize: 56, fontWeight: '800', color: colors.green },
  note: { color: colors.muted, textAlign: 'center' },
  section: { fontSize: 20, fontWeight: '700', marginTop: 16, color: colors.text },
  hint: { color: '#999', textAlign: 'center', marginTop: 8, fontSize: 13 },
});
