import React, { useState } from 'react';
import {
  SafeAreaView,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  KeyboardAvoidingView,
  Platform,
  StatusBar,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import {
  auth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
} from '../firebase';

export default function LoginScreen() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false); 

  const saveDisplayName = async (displayName) => {
    try {
      await AsyncStorage.setItem('displayName', displayName);
    } catch (e) {
      console.log('Error saving display name', e);
    }
  };

  const normalizeEmail = (rawEmail) => {
    let e = rawEmail.trim();
    if (!e) return e;

  
    if (e.includes('.')) return e;

    if (e.includes('@')) {
      e = e + '.com';
    }
    return e;
  };

  const validate = (emailToUse, passToUse, nameToUse) => {
    if (!nameToUse.trim() || !emailToUse.trim() || !passToUse.trim()) {
      Alert.alert('Nama, email, dan password wajib diisi.');
      return false;
    }
    if (!emailToUse.includes('@')) {
      Alert.alert('Format email kurang tepat (harus ada @).');
      return false;
    }
    if (passToUse.length < 6) {
      Alert.alert('Password minimal 6 karakter.');
      return false;
    }
    return true;
  };

  const handleRegister = async () => {
    let finalEmail = normalizeEmail(email);
    setEmail(finalEmail); 

    if (!validate(finalEmail, password, name)) return;

    try {
      setIsLoading(true);
      await createUserWithEmailAndPassword(auth, finalEmail, password);
      await saveDisplayName(name.trim());
      Alert.alert('Berhasil 🎉', 'Registrasi sukses, kamu sudah login.');
    } catch (error) {
      console.log(error);
      Alert.alert('Register Gagal', error.message || 'Terjadi kesalahan.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleLogin = async () => {
    let finalEmail = normalizeEmail(email);
    setEmail(finalEmail);

    if (!validate(finalEmail, password, name)) return;

    try {
      setIsLoading(true);
      await signInWithEmailAndPassword(auth, finalEmail, password);
      await saveDisplayName(name.trim());
     
    } catch (error) {
      console.log(error);
      Alert.alert('Login Gagal', error.message || 'Terjadi kesalahan.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="light-content" />
      <KeyboardAvoidingView
        style={styles.safe}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.container}>
          {/* Header */}
          <View style={styles.header}>
            <Text style={styles.appName}>ChatConnect</Text>
            <Text style={styles.subtitle}>
              Selamat datang! Silakan masuk atau daftar untuk melanjutkan.
            </Text>
          </View>

          {/* Card Form */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Masuk / Daftar</Text>
            <Text style={styles.cardSubtitle}>
              Isi data di bawah ini 
            </Text>

            {/* Nama */}
            <View style={styles.field}>
              <Text style={styles.label}>Nama</Text>
              <View style={styles.inputRow}>
              
                <TextInput
                  style={styles.input}
                  placeholder="Masukkan nama anda"
                  placeholderTextColor="#9ca3af"
                  value={name}
                  onChangeText={setName}
                />
              </View>
            </View>

            {/* Email */}
            <View style={styles.field}>
              <Text style={styles.label}>Email</Text>
              <View style={styles.inputRow}>
                <TextInput
                  style={styles.input}
                  placeholder="email@example.com"
                  placeholderTextColor="#9ca3af"
                  value={email}
                  onChangeText={setEmail}
                  autoCapitalize="none"
                  keyboardType="email-address"
                />
              </View>
            </View>

            {/* Password  */}
            <View style={styles.field}>
              <Text style={styles.label}>Password</Text>
              <View style={styles.inputRow}>
 
            <TextInput
              style={styles.input}
              placeholder="••••••••"
              placeholderTextColor="#9ca3af"
              value={password}
              onChangeText={setPassword}
              secureTextEntry={!showPassword}
            />

            <TouchableOpacity
              onPress={() => setShowPassword((prev) => !prev)}
              style={styles.eyeButton}
            >
              <Ionicons
                name={showPassword ? "eye-off-outline" : "eye-outline"}
                size={22}
                color="#6b7280"
              />
            </TouchableOpacity>
          </View>
            </View>

            {/* Buttons */}
            <TouchableOpacity
              style={[
                styles.button,
                styles.buttonPrimary,
                isLoading && styles.buttonDisabled,
              ]}
              onPress={handleLogin}
              disabled={isLoading}
            >
              <Text style={styles.buttonPrimaryText}>
                {isLoading ? 'Memproses...' : 'Login'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.button,
                styles.buttonOutline,
                isLoading && styles.buttonDisabledOutline,
              ]}
              onPress={handleRegister}
              disabled={isLoading}
            >
              <Text style={styles.buttonOutlineText}>
                {isLoading ? 'Memproses...' : 'Register'}
              </Text>
            </TouchableOpacity>

            <Text style={styles.footerHint}>
              Dengan masuk atau daftar, kamu setuju dengan Syarat & Ketentuan kami.
            </Text>
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: '#020617', 
  },
  container: {
    flex: 1,
    paddingHorizontal: 24,
    paddingVertical: 16,
    justifyContent: 'center',
  },
  header: {
    marginBottom: 24,
  },
  appName: {
    fontSize: 32,
    fontWeight: '800',
    color: '#e5e7eb',
    textAlign: 'center',
    letterSpacing: 1,
  },
  subtitle: {
    fontSize: 14,
    color: '#9ca3af',
    textAlign: 'center',
    marginTop: 6,
  },
  card: {
    backgroundColor: '#f9fafb',
    borderRadius: 20,
    padding: 22,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 16 },
    shadowOpacity: 0.25,
    shadowRadius: 24,
    elevation: 10,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
  },
  cardSubtitle: {
    fontSize: 13,
    color: '#6b7280',
    marginTop: 4,
    marginBottom: 18,
  },
  field: {
    marginBottom: 14,
  },
  label: {
    fontSize: 13,
    color: '#4b5563',
    marginBottom: 6,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 6,
    backgroundColor: '#ffffff',
  },
  inputIcon: {
    fontSize: 16,
    marginRight: 6,
  },
  input: {
    flex: 1,
    fontSize: 14,
    color: '#111827',
    paddingVertical: 6,
  },
  eyeButton: {
    paddingHorizontal: 6,
    paddingVertical: 6,
    marginLeft: 4,
  },
  eyeText: {
    fontSize: 16,
  },
  smallHint: {
    fontSize: 11,
    color: '#9ca3af',
    marginTop: 4,
  },
  button: {
    borderRadius: 999,
    paddingVertical: 12,
    alignItems: 'center',
    marginTop: 10,
  },
  buttonPrimary: {
    backgroundColor: '#2563eb',
  },
  buttonDisabled: {
    opacity: 0.7,
  },
  buttonPrimaryText: {
    color: '#ffffff',
    fontWeight: '600',
    fontSize: 15,
  },
  buttonOutline: {
    borderWidth: 1,
    borderColor: '#2563eb',
    backgroundColor: '#e0edff',
  },
  buttonDisabledOutline: {
    opacity: 0.7,
  },
  buttonOutlineText: {
    color: '#2563eb',
    fontWeight: '600',
    fontSize: 15,
  },
  footerHint: {
    fontSize: 12,
    color: '#9ca3af',
    textAlign: 'center',
    marginTop: 12,
  },
});
