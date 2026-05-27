import { useEffect, useState } from 'react'
import {
  View, Text, StyleSheet, TouchableOpacity, Alert, ActivityIndicator
} from 'react-native'
import { supabase } from '../../lib/supabase'

export default function Profile() {
  const [userName, setUserName] = useState('')
  const [userEmail, setUserEmail] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) {
        setUserName(session.user.user_metadata?.full_name ?? 'Usuario')
        setUserEmail(session.user.email ?? '')
      }
    })
  }, [])

  async function handleSignOut() {
    Alert.alert(
      'Cerrar sesión',
      '¿Estás seguro que querés salir?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Salir', style: 'destructive',
          onPress: async () => {
            setLoading(true)
            await supabase.auth.signOut()
          }
        }
      ]
    )
  }

  return (
    <View style={styles.container}>
      {/* Avatar */}
      <View style={styles.avatar}>
        <Text style={styles.avatarText}>
          {userName.charAt(0).toUpperCase()}
        </Text>
      </View>

      <Text style={styles.name}>{userName}</Text>
      <Text style={styles.email}>{userEmail}</Text>

      {/* Botón cerrar sesión */}
      <TouchableOpacity style={styles.btn} onPress={handleSignOut} disabled={loading}>
        {loading
          ? <ActivityIndicator color="#fff" />
          : <Text style={styles.btnTxt}>Cerrar sesión</Text>
        }
      </TouchableOpacity>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1, backgroundColor: '#0F0F0F',
    alignItems: 'center', justifyContent: 'center', paddingHorizontal: 28
  },
  avatar: {
    width: 80, height: 80, borderRadius: 40,
    backgroundColor: '#6C47FF', justifyContent: 'center',
    alignItems: 'center', marginBottom: 16
  },
  avatarText: { fontSize: 32, fontWeight: '800', color: '#fff' },
  name: { fontSize: 22, fontWeight: '700', color: '#fff', marginBottom: 4 },
  email: { fontSize: 14, color: '#888', marginBottom: 40 },
  btn: {
    backgroundColor: '#2E2E2E', borderRadius: 12, paddingVertical: 14,
    paddingHorizontal: 32, borderWidth: 1, borderColor: '#FF4444'
  },
  btnTxt: { color: '#FF4444', fontWeight: '700', fontSize: 15 }
})