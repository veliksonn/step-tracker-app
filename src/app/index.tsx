import { useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { checkHealth, getTodaySteps, requestStepAccess, type HealthStatus } from '../lib/health';

export default function TodayScreen() {
  const [status, setStatus] = useState<HealthStatus | null>(null);
  const [steps, setSteps] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      setError(null);
      setSteps(await getTodaySteps());
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  }, []);

  useEffect(() => {
    checkHealth().then(setStatus);
  }, []);

  const connect = async () => {
    if (await requestStepAccess()) await refresh();
    else setError('Step access was not granted.');
  };

  return (
    <View style={styles.container}>
      <Text style={styles.label}>Today</Text>
      <Text style={styles.steps}>{steps === null ? '–' : steps.toLocaleString()}</Text>
      <Text style={styles.label}>steps</Text>

      {status === 'ready' && (
        <Pressable style={styles.button} onPress={steps === null ? connect : refresh}>
          <Text style={styles.buttonText}>{steps === null ? 'Connect Health Connect' : 'Refresh'}</Text>
        </Pressable>
      )}
      {status === 'not-installed' && <Text style={styles.note}>Install Health Connect from the Play Store.</Text>}
      {status === 'needs-update' && <Text style={styles.note}>Update Health Connect from the Play Store.</Text>}
      {status === 'unsupported' && <Text style={styles.note}>Apple Health support is coming soon.</Text>}
      {error && <Text style={styles.error}>{error}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 8 },
  label: { fontSize: 18, color: '#555' },
  steps: { fontSize: 64, fontWeight: '700' },
  button: { marginTop: 24, backgroundColor: '#1F7A5A', paddingVertical: 14, paddingHorizontal: 24, borderRadius: 12 },
  buttonText: { color: 'white', fontSize: 16, fontWeight: '600' },
  note: { marginTop: 24, color: '#555', textAlign: 'center' },
  error: { marginTop: 12, color: '#B00020', textAlign: 'center' },
});
