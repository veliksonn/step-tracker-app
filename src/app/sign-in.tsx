import { useState } from 'react';
import { KeyboardAvoidingView, Platform, StyleSheet, Text, View } from 'react-native';
import { sendSignInCode, verifySignInCode } from '../lib/auth';
import { isBackendConfigured } from '../lib/supabase';
import { Button, colors, ErrorText, Input } from '../components/ui';

export default function SignInScreen() {
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [codeSent, setCodeSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    setError(null);
    try {
      await fn();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  const send = () =>
    run(async () => {
      if (!/^\S+@\S+\.\S+$/.test(email.trim())) throw new Error('Please enter a valid email address.');
      await sendSignInCode(email);
      setCodeSent(true);
    });

  const verify = () =>
    run(async () => {
      if (code.trim().length < 6) throw new Error('Enter the 6-digit code from the email.');
      await verifySignInCode(email, code);
      // The layout switches to the app automatically once signed in.
    });

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Text style={styles.title}>Step Tracker</Text>
      <Text style={styles.subtitle}>See your friends' steps, whatever watch they wear.</Text>

      {!isBackendConfigured && <ErrorText>The app is missing its Supabase settings (.env.local).</ErrorText>}

      {!codeSent ? (
        <View style={styles.form}>
          <Text style={styles.label}>Your email</Text>
          <Input
            value={email}
            onChangeText={setEmail}
            placeholder="you@example.com"
            autoCapitalize="none"
            autoComplete="email"
            keyboardType="email-address"
            returnKeyType="send"
            onSubmitEditing={send}
          />
          <Button title="Email me a sign-in code" onPress={send} busy={busy} />
        </View>
      ) : (
        <View style={styles.form}>
          <Text style={styles.label}>Enter the 6-digit code we sent to {email.trim()}</Text>
          <Input
            value={code}
            onChangeText={(t) => setCode(t.replace(/\D/g, '').slice(0, 6))}
            placeholder="123456"
            keyboardType="number-pad"
            autoComplete="one-time-code"
            textContentType="oneTimeCode"
            style={styles.codeInput}
            onSubmitEditing={verify}
          />
          <Button title="Sign in" onPress={verify} busy={busy} />
          <Button
            title="Use a different email"
            variant="secondary"
            onPress={() => {
              setCodeSent(false);
              setCode('');
            }}
          />
        </View>
      )}
      <ErrorText>{error}</ErrorText>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', padding: 24 },
  title: { fontSize: 34, fontWeight: '800', color: colors.green },
  subtitle: { fontSize: 16, color: colors.muted, marginTop: 6, marginBottom: 32 },
  form: { gap: 12 },
  label: { fontSize: 15, color: colors.text },
  codeInput: { fontSize: 28, letterSpacing: 8, textAlign: 'center' },
});
