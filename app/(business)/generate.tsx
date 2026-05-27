import { useEffect, useState } from 'react'
import {
  View, Text, StyleSheet, TextInput,
  TouchableOpacity, ActivityIndicator, Alert
} from 'react-native'
import QRCode from 'react-native-qrcode-svg'
import { supabase } from '../../lib/supabase'

export default function GenerateQR() {
  const [amount, setAmount] = useState('')
  const [qrValue, setQrValue] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [businessId, setBusinessId] = useState<string | null>(null)
  const [businessName, setBusinessName] = useState('')
  const [pointsPreview, setPointsPreview] = useState(0)
  const [expiresAt, setExpiresAt] = useState<number | null>(null)
  const [secondsLeft, setSecondsLeft] = useState(0)

  useEffect(() => {
    loadBusiness()
  }, [])

  // Countdown del QR
  useEffect(() => {
    if (!expiresAt) return
    const interval = setInterval(() => {
      const left = Math.max(0, Math.floor((expiresAt - Date.now()) / 1000))
      setSecondsLeft(left)
      if (left === 0) {
        setQrValue(null)
        setExpiresAt(null)
        clearInterval(interval)
      }
    }, 1000)
    return () => clearInterval(interval)
  }, [expiresAt])

  async function loadBusiness() {
    const { data: { session } } = await supabase.auth.getSession()
    
    if (!session) {
      Alert.alert('Sesión requerida', 'Iniciá sesión de nuevo para generar un QR.')
      return
    }

    const { data, error } = await supabase
      .from('businesses')
      .select('id, name')
      .eq('owner_id', session.user.id)
      .single()

    if (data) {
      setBusinessId(data.id)
      setBusinessName(data.name)
    } else {
      Alert.alert('Error', error?.message ?? 'No se pudo cargar tu negocio')
    }
  }

  function updatePointsPreview(text: string) {
    setAmount(text)
    const num = parseFloat(text)
    if (!isNaN(num) && num > 0) {
      setPointsPreview(Math.floor(num / 10))
    } else {
      setPointsPreview(0)
    }
  }

  async function generateQR() {
    if (!amount || parseFloat(amount) <= 0) {
      Alert.alert('Monto inválido', 'Ingresá un monto mayor a cero.')
      return
    }
    if (!businessId) {
      Alert.alert('Negocio no encontrado', 'No se pudo resolver tu negocio asociado.')
      return
    }

    setLoading(true)

    const expires = Date.now() + 90 * 1000 // 90 segundos
    const qrToken = `${Date.now().toString(36)}-${Math.random().toString(36).substring(2)}-${Math.random().toString(36).substring(2)}`
    const payload = {
      business_id: businessId,
      amount: parseFloat(amount),
      expires_at: expires,
      qr_token: qrToken
    }

    const { error } = await supabase.from('qr_sessions').insert({
      token: qrToken,
      business_id: businessId,
      amount: parseFloat(amount),
      expires_at: new Date(expires).toISOString(),
    })

    if (error) {
      setLoading(false)
      Alert.alert('Error', error.message)
      return
    }

    const qrString = JSON.stringify(payload)
    setQrValue(qrString)
    setExpiresAt(expires)
    setSecondsLeft(90)
    setLoading(false)
  }

  function resetQR() {
    setQrValue(null)
    setExpiresAt(null)
    setAmount('')
    setPointsPreview(0)
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Generar QR</Text>
      <Text style={styles.subtitle}>{businessName}</Text>

      {!qrValue ? (
        <View style={styles.form}>
          <Text style={styles.label}>Monto de la compra (Q)</Text>
          <TextInput
            style={styles.input}
            placeholder="Ej: 150"
            placeholderTextColor="#555"
            value={amount}
            onChangeText={updatePointsPreview}
            keyboardType="numeric"
          />

          {pointsPreview > 0 && (
            <View style={styles.preview}>
              <Text style={styles.previewTxt}>
                El cliente ganará <Text style={styles.previewPts}>{pointsPreview} pts</Text>
              </Text>
            </View>
          )}

          <TouchableOpacity style={styles.btn} onPress={generateQR} disabled={loading}>
            {loading
              ? <ActivityIndicator color="#fff" />
              : <Text style={styles.btnTxt}>⚡ Generar QR</Text>
            }
          </TouchableOpacity>
        </View>
      ) : (
        <View style={styles.qrContainer}>
          {/* Countdown */}
          <View style={[
            styles.countdown,
            secondsLeft <= 30 ? styles.countdownWarn : null,
            secondsLeft <= 10 ? styles.countdownDanger : null
          ]}>
            <Text style={styles.countdownTxt}>⏱ {secondsLeft}s</Text>
          </View>

          {/* QR */}
          <View style={styles.qrBox}>
            <QRCode
              value={qrValue}
              size={220}
              color="#000"
              backgroundColor="#fff"
            />
          </View>

          <Text style={styles.qrAmount}>Q{parseFloat(amount).toFixed(2)}</Text>
          <Text style={styles.qrPts}>{pointsPreview} puntos para el cliente</Text>

          <TouchableOpacity style={styles.resetBtn} onPress={resetQR}>
            <Text style={styles.resetTxt}>Generar nuevo QR</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1, backgroundColor: '#0F0F0F',
    paddingHorizontal: 24, paddingTop: 60
  },
  title: { fontSize: 26, fontWeight: '800', color: '#fff' },
  subtitle: { fontSize: 14, color: '#888', marginTop: 4, marginBottom: 32 },
  form: { gap: 12 },
  label: { color: '#aaa', fontSize: 13 },
  input: {
    backgroundColor: '#1E1E1E', color: '#fff', borderRadius: 12,
    paddingHorizontal: 16, paddingVertical: 14, fontSize: 18,
    borderWidth: 1, borderColor: '#2E2E2E'
  },
  preview: {
    backgroundColor: '#1A1430', borderRadius: 10, padding: 12,
    borderWidth: 1, borderColor: '#6C47FF'
  },
  previewTxt: { color: '#aaa', fontSize: 14, textAlign: 'center' },
  previewPts: { color: '#6C47FF', fontWeight: '800' },
  btn: {
    backgroundColor: '#6C47FF', borderRadius: 12,
    paddingVertical: 15, alignItems: 'center', marginTop: 8
  },
  btnTxt: { color: '#fff', fontSize: 16, fontWeight: '700' },
  qrContainer: { alignItems: 'center', gap: 16 },
  countdown: {
    backgroundColor: '#1E1E1E', borderRadius: 20, paddingHorizontal: 20,
    paddingVertical: 8, borderWidth: 1, borderColor: '#2E2E2E'
  },
  countdownWarn: { borderColor: '#F59E0B', backgroundColor: '#1A1500' },
  countdownDanger: { borderColor: '#FF4444', backgroundColor: '#1A0000' },
  countdownTxt: { color: '#fff', fontWeight: '700', fontSize: 16 },
  qrBox: {
    backgroundColor: '#fff', padding: 20, borderRadius: 16,
  },
  qrAmount: { fontSize: 32, fontWeight: '800', color: '#fff' },
  qrPts: { fontSize: 14, color: '#888' },
  resetBtn: {
    borderWidth: 1, borderColor: '#2E2E2E', borderRadius: 12,
    paddingVertical: 12, paddingHorizontal: 24, marginTop: 8
  },
  resetTxt: { color: '#aaa', fontWeight: '600' }
})