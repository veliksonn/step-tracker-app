import { useEffect, useState } from 'react';
import { ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import { signOut, updateDisplayName, useAuth } from '../../lib/auth';
import { addFriend } from '../../lib/steps';
import { Button, colors, ErrorText, Input } from '../../components/ui';

export default function FriendsScreen() {
  const { profile, refreshProfile } = useAuth();
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState<'name' | 'code' | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (profile) setName(profile.display_name);
  }, [profile]);

  const run = async (kind: 'name' | 'code', fn: () => Promise<string>) => {
    setBusy(kind);
    setError(null);
    setMessage(null);
    try {
      setMessage(await fn());
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(null);
    }
  };

  const share = () => {
    if (!profile) return;
    Share.share({
      message: `Join me on Step Tracker so we can see each other's steps! My invite code is ${profile.invite_code}`,
    });
  };

  return (
    <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Your invite code</Text>
        <Text style={styles.code} selectable>
          {profile?.invite_code ?? '…'}
        </Text>
        <Button title="Share my code" onPress={share} />
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Add a friend</Text>
        <Input
          value={code}
          onChangeText={(t) => setCode(t.toUpperCase())}
          placeholder="Friend's code"
          autoCapitalize="characters"
          autoCorrect={false}
        />
        <Button
          title="Add friend"
          busy={busy === 'code'}
          onPress={() =>
            run('code', async () => {
              if (!code.trim()) throw new Error("Enter your friend's code first.");
              await addFriend(code);
              setCode('');
              return "Friend added! You'll see each other on the leaderboard.";
            })
          }
        />
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Your name (friends see this)</Text>
        <Input value={name} onChangeText={setName} placeholder="Your name" maxLength={30} />
        <Button
          title="Save name"
          variant="secondary"
          busy={busy === 'name'}
          onPress={() =>
            run('name', async () => {
              if (!profile) throw new Error('Still loading, try again in a moment.');
              if (!name.trim()) throw new Error('Name cannot be empty.');
              await updateDisplayName(profile.id, name);
              await refreshProfile();
              return 'Name saved.';
            })
          }
        />
      </View>

      {message && <Text style={styles.success}>{message}</Text>}
      <ErrorText>{error}</ErrorText>

      <Button title="Sign out" variant="secondary" onPress={() => signOut()} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 20, gap: 16 },
  card: { gap: 12, padding: 16, borderRadius: 16, backgroundColor: '#F6F6F6' },
  cardTitle: { fontSize: 17, fontWeight: '700', color: colors.text },
  code: { fontSize: 32, fontWeight: '800', letterSpacing: 4, color: colors.green, textAlign: 'center' },
  success: { color: colors.green, textAlign: 'center' },
});
