import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  Alert,
  Image,
} from 'react-native';
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
} from 'firebase/auth';
import { auth } from '../config/firebase';
import { createUserProfile, getUserProfile } from '../services/userService';
import { theme } from '../constants/theme';

const LOGO = require('../../assets/icon.png');

function friendlyError(err: unknown): string {
  const code = (err as { code?: string })?.code ?? '';
  switch (code) {
    case 'auth/invalid-email': return 'That email doesn\'t look right.';
    case 'auth/missing-password': return 'Enter a password.';
    case 'auth/weak-password': return 'Password must be at least 6 characters.';
    case 'auth/email-already-in-use': return 'That email is already registered. Try signing in.';
    case 'auth/user-not-found': return 'No account found with that email.';
    case 'auth/wrong-password': return 'Wrong password. Try again or tap Forgot password.';
    case 'auth/invalid-credential': return 'Email or password is incorrect.';
    case 'auth/too-many-requests': return 'Too many attempts. Wait a minute.';
    case 'auth/network-request-failed': return 'Network error. Check your connection.';
    default:
      return err instanceof Error ? err.message : 'Something went wrong.';
  }
}

export default function AuthScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSignUp, setIsSignUp] = useState(false);
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handleEmailAuth = async () => {
    if (!email.trim() || !password) {
      Alert.alert('Oops', 'Enter email and password');
      return;
    }
    if (isSignUp && password.length < 8) {
      Alert.alert('Password too short', 'Use at least 8 characters.');
      return;
    }
    setLoading(true);
    try {
      if (isSignUp) {
        await createUserWithEmailAndPassword(auth, email.trim(), password);
        const user = auth.currentUser;
        if (user) {
          try {
            await sendEmailVerification(user);
          } catch {}
          const profile = await getUserProfile(user.uid);
          if (!profile) {
            try {
              await createUserProfile(user.uid, { displayName: email.split('@')[0] });
            } catch (profileErr) {
              console.error('Profile creation failed:', profileErr);
            }
          }
        }
      } else {
        await signInWithEmailAndPassword(auth, email.trim(), password);
      }
    } catch (err) {
      Alert.alert('Quack!', friendlyError(err));
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    if (!email.trim()) {
      Alert.alert('Enter your email', 'Type your email in the field above, then tap Forgot password again.');
      return;
    }
    setLoading(true);
    try {
      await sendPasswordResetEmail(auth, email.trim());
      Alert.alert('Check your email', 'If an account exists for ' + email.trim() + ', we sent a reset link.');
    } catch (err) {
      Alert.alert('Reset failed', friendlyError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <Image source={LOGO} style={styles.logo} resizeMode="contain" />
      <Text style={styles.title}>Duck U</Text>
      <Text style={styles.tagline}>Don&apos;t be Wack, Do Quack!</Text>
      <View style={styles.form}>
        <TextInput
          style={styles.input}
          placeholder="Email"
          placeholderTextColor={theme.textMuted}
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          keyboardType="email-address"
        />
        <View style={styles.passwordRow}>
          <TextInput
            style={styles.passwordInput}
            placeholder="Password"
            placeholderTextColor={theme.textMuted}
            value={password}
            onChangeText={setPassword}
            secureTextEntry={!showPassword}
            autoCapitalize="none"
          />
          <TouchableOpacity
            style={styles.showToggle}
            onPress={() => setShowPassword(!showPassword)}
            activeOpacity={0.7}
          >
            <Text style={styles.showToggleText}>{showPassword ? 'Hide' : 'Show'}</Text>
          </TouchableOpacity>
        </View>
        <TouchableOpacity
          style={[styles.button, loading ? styles.buttonDisabled : null]}
          onPress={handleEmailAuth}
          disabled={loading}
          activeOpacity={0.7}
        >
          <Text style={styles.buttonText}>{isSignUp ? 'Sign up' : 'Sign in'}</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={() => setIsSignUp(!isSignUp)} activeOpacity={0.7}>
          <Text style={styles.switch}>
            {isSignUp ? 'Already have an account? Sign in' : 'No account? Sign up'}
          </Text>
        </TouchableOpacity>
        {isSignUp ? null : (
          <TouchableOpacity onPress={handleForgotPassword} disabled={loading} activeOpacity={0.7}>
            <Text style={styles.forgot}>Forgot password?</Text>
          </TouchableOpacity>
        )}
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', padding: 24, backgroundColor: theme.bg },
  logo: { width: 100, height: 100, alignSelf: 'center', marginBottom: 12 },
  title: { fontSize: 32, fontWeight: '900', textAlign: 'center', color: theme.accent, letterSpacing: 1 },
  tagline: { fontSize: 14, textAlign: 'center', color: theme.textSub, marginBottom: 32 },
  form: { gap: 12 },
  input: {
    borderWidth: 1,
    borderColor: theme.border,
    borderRadius: 10,
    padding: 14,
    fontSize: 16,
    backgroundColor: theme.card,
    color: theme.text,
  },
  passwordRow: { flexDirection: 'row', alignItems: 'center' },
  passwordInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: theme.border,
    borderRadius: 10,
    padding: 14,
    paddingRight: 70,
    fontSize: 16,
    backgroundColor: theme.card,
    color: theme.text,
  },
  showToggle: { position: 'absolute', right: 12, padding: 8 },
  showToggleText: { color: theme.accent, fontWeight: '600' },
  button: {
    backgroundColor: theme.accent,
    padding: 16,
    borderRadius: 10,
    alignItems: 'center',
  },
  buttonDisabled: { opacity: 0.6 },
  buttonText: { color: theme.bg, fontWeight: '700', fontSize: 16 },
  switch: { color: theme.accent, textAlign: 'center', marginTop: 8 },
  forgot: { color: theme.textSub, textAlign: 'center', marginTop: 4, textDecorationLine: 'underline' },
});
