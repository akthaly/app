import { useEffect, useMemo, useState } from 'react'
import { View, Text, StyleSheet, TouchableOpacity, Alert, ActivityIndicator } from 'react-native'
import { CameraView, useCameraPermissions } from 'expo-camera'
import { useRouter } from 'expo-router'
import { supabase } from '../../lib/supabase'

type QrPayload = {
  business_id: string
  amount: number
  expires_at: number
  qr_token?: string
  nonce?: string
}

type BusinessInfo = {
  id: string
  name: string
  category: string
}

type TransactionResult = {
  transaction_id: string
  business_id: string
  business_name: string
  category: string
  amount: number
  points_earned: number
}

export default function Scan() {
  const [permission, requestPermission] = useCameraPermissions()
  const [scanned, setScanned] = useState(false)
  const [processing, setProcessing] = useState(false)
  const [payload, setPayload] = useState<QrPayload | null>(null)
  const [business, setBusiness] = useState<BusinessInfo | null>(null)
  const [pointsEarned, setPointsEarned] = useState<number | null>(null)
  const [transactionId, setTransactionId] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const router = useRouter()

  useEffect(() => {
    if (!permission) {
      requestPermission()
    }
  }, [permission, requestPermission])

  const pointsPreview = useMemo(() => {
    return pointsEarned ?? 0
  }, [pointsEarned])

  function resetScan() {
    setScanned(false)
    setProcessing(false)
    setPayload(null)
    setBusiness(null)
    setPointsEarned(null)
    setTransactionId(null)
    setSuccessMessage(null)
    setErrorMessage(null)
  }

  function parsePayload(rawValue: string) {
    try {
      const parsed = JSON.parse(rawValue) as Partial<QrPayload>

      if (
        typeof parsed.business_id !== 'string' ||
        typeof parsed.amount !== 'number' ||
        typeof parsed.expires_at !== 'number' ||
        (typeof parsed.qr_token !== 'string' && typeof parsed.nonce !== 'string')
      ) {
        throw new Error('Formato inválido')
      }

      if (parsed.expires_at <= Date.now()) {
        throw new Error('El QR ya venció')
      }

      return {
        ...parsed,
        qr_token: parsed.qr_token ?? parsed.nonce,
      } as QrPayload
    } catch {
      throw new Error('Ese código no es un QR válido de PuntosApp')
    }
  }

  async function finalizeTransaction(nextPayload: QrPayload) {
    const token = nextPayload.qr_token ?? nextPayload.nonce

    if (!token) {
      throw new Error('El QR no contiene un token válido')
    }

    const { data, error } = await supabase.rpc('consume_qr_session', {
      p_token: token,
    })

    if (error) {
      throw new Error(error.message)
    }

    const result = Array.isArray(data) ? data[0] as TransactionResult | undefined : data as TransactionResult | undefined

    if (!result) {
      throw new Error('No se pudo registrar la transacción')
    }

    setBusiness({
      id: result.business_id,
      name: result.business_name,
      category: result.category,
    })
    setPointsEarned(result.points_earned)
    setTransactionId(result.transaction_id)
    setPayload(nextPayload)
    setSuccessMessage('Puntos registrados correctamente')

    setTimeout(() => {
      router.replace('/(client)/home')
    }, 900)
  }

  async function handleBarcodeScanned(value: string) {
    if (scanned || processing) return

    setScanned(true)
    setProcessing(true)
    setErrorMessage(null)

    try {
      const nextPayload = parsePayload(value)
      await finalizeTransaction(nextPayload)
    } catch (error) {
      const message = error instanceof Error ? error.message : 'No se pudo leer el QR'
      setErrorMessage(message)
      Alert.alert('QR inválido', message)
    } finally {
      setProcessing(false)
    }
  }

  if (!permission) {
    return (
      <View style={styles.container}>
        <ActivityIndicator color="#6C47FF" />
      </View>
    )
  }

  if (!permission.granted) {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>Escanear QR</Text>
        <Text style={styles.text}>Necesitamos acceso a la cámara para leer el código.</Text>
        <TouchableOpacity style={styles.button} onPress={requestPermission}>
          <Text style={styles.buttonTxt}>Permitir cámara</Text>
        </TouchableOpacity>
      </View>
    )
  }

  if (payload) {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>QR procesado</Text>
        <View style={styles.card}>
          <Text style={styles.cardLabel}>Negocio</Text>
          <Text style={styles.cardValue}>{business?.name ?? 'Desconocido'}</Text>

          <Text style={styles.cardLabel}>Monto</Text>
          <Text style={styles.cardValue}>Q{payload.amount.toFixed(2)}</Text>

          <Text style={styles.cardLabel}>Puntos acreditados</Text>
          <Text style={styles.cardValue}>{pointsPreview} pts</Text>

          <Text style={styles.cardLabel}>Transacción</Text>
          <Text style={styles.cardValue}>{transactionId ?? 'Pendiente'}</Text>
        </View>

        <Text style={styles.helper}>
          {successMessage ?? 'El código fue validado y los puntos quedaron registrados.'}
        </Text>

        <TouchableOpacity style={styles.button} onPress={resetScan}>
          <Text style={styles.buttonTxt}>Escanear otro</Text>
        </TouchableOpacity>
      </View>
    )
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Escanear QR</Text>
      <Text style={styles.text}>Apuntá la cámara al código del negocio.</Text>

      <View style={styles.cameraWrap}>
        <CameraView
          style={styles.camera}
          barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
          onBarcodeScanned={({ data }) => handleBarcodeScanned(data)}
        />
        <View style={styles.frame} />
      </View>

      {processing && <Text style={styles.helper}>Validando el código...</Text>}
      {errorMessage && <Text style={styles.error}>{errorMessage}</Text>}
    </View>
  )
}
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0F0F0F',
    paddingTop: 64,
    paddingHorizontal: 20,
    alignItems: 'center',
    gap: 16,
  },
  title: { color: '#fff', fontSize: 26, fontWeight: '800' },
  text: { color: '#A1A1AA', fontSize: 15, textAlign: 'center' },
  helper: { color: '#A1A1AA', fontSize: 13, textAlign: 'center', lineHeight: 18 },
  error: { color: '#FF6B6B', fontSize: 13, textAlign: 'center' },
  button: {
    backgroundColor: '#6C47FF',
    paddingVertical: 14,
    paddingHorizontal: 22,
    borderRadius: 12,
    width: '100%',
    alignItems: 'center',
  },
  buttonTxt: { color: '#fff', fontWeight: '700', fontSize: 16 },
  cameraWrap: {
    width: '100%',
    aspectRatio: 0.78,
    borderRadius: 24,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#2E2E2E',
    backgroundColor: '#111',
    justifyContent: 'center',
    alignItems: 'center',
  },
  camera: {
    ...StyleSheet.absoluteFillObject,
  },
  frame: {
    width: '68%',
    aspectRatio: 1,
    borderRadius: 24,
    borderWidth: 2,
    borderColor: '#6C47FF',
    backgroundColor: 'transparent',
  },
  card: {
    width: '100%',
    backgroundColor: '#1E1E1E',
    borderRadius: 16,
    padding: 18,
    borderWidth: 1,
    borderColor: '#2E2E2E',
    gap: 8,
  },
  cardLabel: { color: '#A1A1AA', fontSize: 12, textTransform: 'uppercase', letterSpacing: 0.5 },
  cardValue: { color: '#fff', fontSize: 20, fontWeight: '700', marginBottom: 4 },
})