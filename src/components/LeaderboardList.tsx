import { StyleSheet, Text, View } from 'react-native';
import type { LeaderboardRow } from '../lib/steps';
import { colors } from './ui';

const medals = ['🥇', '🥈', '🥉'];

export function LeaderboardList({ rows, myId }: { rows: LeaderboardRow[]; myId?: string }) {
  if (rows.length <= 1) {
    return (
      <Text style={styles.empty}>
        No friends yet. Share your invite code from the Friends tab to start competing.
      </Text>
    );
  }
  return (
    <View style={styles.list}>
      {rows.map((row, i) => {
        const me = row.user_id === myId;
        return (
          <View key={row.user_id} style={[styles.row, me && styles.me]}>
            <Text style={styles.rank}>{medals[i] ?? `${i + 1}`}</Text>
            <Text style={[styles.name, me && styles.bold]} numberOfLines={1}>
              {row.display_name}
              {me ? ' (you)' : ''}
            </Text>
            <Text style={[styles.steps, me && styles.bold]}>{row.total_steps.toLocaleString()}</Text>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: 8 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 12,
    backgroundColor: '#F6F6F6',
  },
  me: { backgroundColor: colors.greenLight },
  rank: { width: 36, fontSize: 18 },
  name: { flex: 1, fontSize: 17, color: colors.text },
  steps: { fontSize: 17, color: colors.text, fontVariant: ['tabular-nums'] },
  bold: { fontWeight: '700' },
  empty: { color: colors.muted, fontSize: 15, textAlign: 'center', marginTop: 12 },
});
