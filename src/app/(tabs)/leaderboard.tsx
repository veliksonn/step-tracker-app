import { useCallback, useEffect, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { useAuth } from '../../lib/auth';
import { getLeaderboard, watchSteps, type LeaderboardRow } from '../../lib/steps';
import { localDay, startOfWeek } from '../../lib/dates';
import { LeaderboardList } from '../../components/LeaderboardList';
import { colors, ErrorText } from '../../components/ui';

type Period = 'today' | 'week';

export default function LeaderboardScreen() {
  const { session } = useAuth();
  const [period, setPeriod] = useState<Period>('week');
  const [rows, setRows] = useState<LeaderboardRow[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setRefreshing(true);
    setError(null);
    try {
      const today = localDay();
      setRows(await getLeaderboard(period === 'week' ? startOfWeek() : today, today));
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setRefreshing(false);
    }
  }, [period]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );
  useEffect(() => watchSteps(() => load()), [load]);

  return (
    <ScrollView
      contentContainerStyle={styles.container}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={load} />}
    >
      <View style={styles.toggle}>
        {(['today', 'week'] as Period[]).map((p) => (
          <Pressable
            key={p}
            onPress={() => setPeriod(p)}
            style={[styles.toggleItem, period === p && styles.toggleActive]}
            accessibilityRole="button"
            accessibilityState={{ selected: period === p }}
          >
            <Text style={[styles.toggleText, period === p && styles.toggleTextActive]}>
              {p === 'today' ? 'Today' : 'This week'}
            </Text>
          </Pressable>
        ))}
      </View>
      <ErrorText>{error}</ErrorText>
      <LeaderboardList rows={rows} myId={session?.user.id} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 20, gap: 16 },
  toggle: { flexDirection: 'row', backgroundColor: '#EFEFEF', borderRadius: 12, padding: 4 },
  toggleItem: { flex: 1, paddingVertical: 10, borderRadius: 10, alignItems: 'center' },
  toggleActive: { backgroundColor: 'white' },
  toggleText: { fontSize: 15, color: colors.muted, fontWeight: '600' },
  toggleTextActive: { color: colors.green },
});
