import { useState } from 'react'
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, KeyboardAvoidingView, Platform,
  ActivityIndicator, Alert
} from 'react-native'
import { supabase } from '../../lib/supabase'

export default function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [fullName, setFullName] = useState('')
  const [role, setRole] = useState<'client' | 'business_owner'>('client')
  const [isRegister, setIsRegister] = useState(false)
  const [loading, setLoading] = useState(false)

  async function handleAuth() {
    if (!email || !password) {
      Alert.alert('Error', 'Completá todos los campos')
      return
    }
    setLoading(true)
    if (isRegister) {
      const { error } = await supabase.auth.signUp({
        email,
        password,
        options: { data: { full_name: fullName, role } }
      })
      if (error) Alert.alert('Error', error.message)
    } else {
      const { error } = await supabase.auth.signInWithPassword({ email, password })
      if (error) Alert.alert('Error', error.message)
    }
    setLoading(false)
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <View style={styles.inner}>

        {/* Logo / título */}
        <Text style={styles.logo}>⭐ PuntosApp</Text>
        <Text style={styles.subtitle}>
          {isRegister ? 'Creá tu cuenta' : 'Iniciá sesión'}
        </Text>

        {/* Campos registro extra */}
        {isRegister && (
          <>
            <TextInput
              style={styles.input}
              placeholder="Nombre completo"
              placeholderTextColor="#888"
              value={fullName}
              onChangeText={setFullName}
            />

            {/* Selector de rol */}
            <Text style={styles.label}>Tipo de cuenta</Text>
            <View style={styles.roleRow}>
              <TouchableOpacity
                style={[styles.roleBtn, role === 'client' && styles.roleBtnActive]}
                onPress={() => setRole('client')}
              >
                <Text style={[styles.roleTxt, role === 'client' && styles.roleTxtActive]}>
                  🛍 Cliente
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.roleBtn, role === 'business_owner' && styles.roleBtnActive]}
                onPress={() => setRole('business_owner')}
              >
                <Text style={[styles.roleTxt, role === 'business_owner' && styles.roleTxtActive]}>
                  🏪 Negocio
                </Text>
              </TouchableOpacity>
            </View>
          </>
        )}

        {/* Email y contraseña */}
        <TextInput
          style={styles.input}
          placeholder="Correo electrónico"
          placeholderTextColor="#888"
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
        />
        <TextInput
          style={styles.input}
          placeholder="Contraseña"
          placeholderTextColor="#888"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
        />

        {/* Botón principal */}
        <TouchableOpacity style={styles.btn} onPress={handleAuth} disabled={loading}>
          {loading
            ? <ActivityIndicator color="#fff" />
            : <Text style={styles.btnTxt}>{isRegister ? 'Registrarme' : 'Entrar'}</Text>
          }
        </TouchableOpacity>

        {/* Cambiar modo */}
        <TouchableOpacity onPress={() => setIsRegister(!isRegister)}>
          <Text style={styles.toggle}>
            {isRegister ? '¿Ya tenés cuenta? Iniciá sesión' : '¿No tenés cuenta? Registrate'}
          </Text>
        </TouchableOpacity>

      </View>
    </KeyboardAvoidingView>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0F0F0F' },
  inner: { flex: 1, justifyContent: 'center', paddingHorizontal: 28 },
  logo: { fontSize: 32, fontWeight: '800', color: '#fff', textAlign: 'center', marginBottom: 6 },
  subtitle: { fontSize: 16, color: '#aaa', textAlign: 'center', marginBottom: 32 },
  label: { color: '#aaa', fontSize: 13, marginBottom: 8, marginTop: 4 },
  input: {
    backgroundColor: '#1E1E1E', color: '#fff', borderRadius: 12,
    paddingHorizontal: 16, paddingVertical: 14, fontSize: 15,
    marginBottom: 14, borderWidth: 1, borderColor: '#2E2E2E'
  },
  roleRow: { flexDirection: 'row', gap: 12, marginBottom: 16 },
  roleBtn: {
    flex: 1, paddingVertical: 12, borderRadius: 12,
    borderWidth: 1, borderColor: '#2E2E2E',
    alignItems: 'center', backgroundColor: '#1E1E1E'
  },
  roleBtnActive: { borderColor: '#6C47FF', backgroundColor: '#1A1430' },
  roleTxt: { color: '#888', fontSize: 14, fontWeight: '600' },
  roleTxtActive: { color: '#6C47FF' },
  btn: {
    backgroundColor: '#6C47FF', borderRadius: 12,
    paddingVertical: 15, alignItems: 'center', marginTop: 8
  },
  btnTxt: { color: '#fff', fontSize: 16, fontWeight: '700' },
  toggle: { color: '#6C47FF', textAlign: 'center', marginTop: 20, fontSize: 14 }
})