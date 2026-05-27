import { useCallback, useState } from 'react'
import {
  View, Text, StyleSheet, FlatList,
  TouchableOpacity, RefreshControl, ActivityIndicator
} from 'react-native'
import { useFocusEffect } from 'expo-router'
import { supabase } from '../../lib/supabase'

type BusinessPoints = {
  business_id: string
  business_name: string
  category: string
  available_points: number
  total_earned: number
  last_visit: string
}

type TransactionRow = {
  business_id: string
  points_earned: number
  created_at: string
  businesses: {
    name: string
    category: string
  } | null
}

export default function ClientHome() {
  const [points, setPoints] = useState<BusinessPoints[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [userName, setUserName] = useState('')

  async function loadData() {
    const { data: { session } } = await supabase.auth.getSession()

    try {
      if (!session) return

      setUserName(session.user.user_metadata?.full_name?.split(' ')[0] ?? 'Usuario')

      const { data, error } = await supabase
        .from('transactions')
        .select('business_id, points_earned, created_at, businesses(name, category)')
        .eq('user_id', session.user.id)
        .order('created_at', { ascending: false })

      if (error) {
        throw error
      }

      const grouped = new Map<string, BusinessPoints>()

      ;(data as TransactionRow[] | null ?? []).forEach((transaction) => {
        const businessName = transaction.businesses?.name ?? 'Negocio'
        const category = transaction.businesses?.category ?? 'otro'
        const current = grouped.get(transaction.business_id)

        if (!current) {
          grouped.set(transaction.business_id, {
            business_id: transaction.business_id,
            business_name: businessName,
            category,
            available_points: transaction.points_earned,
            total_earned: transaction.points_earned,
            last_visit: transaction.created_at,
          })
          return
        }

        grouped.set(transaction.business_id, {
          ...current,
          available_points: current.available_points + transaction.points_earned,
          total_earned: current.total_earned + transaction.points_earned,
          last_visit: current.last_visit > transaction.created_at ? current.last_visit : transaction.created_at,
        })
      })

      setPoints(Array.from(grouped.values()))
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }

  useFocusEffect(
    useCallback(() => {
      loadData()
    }, [])
  )

  const categoryEmoji: Record<string, string> = {
    restaurante: '🍽️', cafeteria: '☕', salon: '💅',
    farmacia: '💊', tienda: '🛍️', gimnasio: '💪', otro: '🏪'
  }

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#6C47FF" />
      </View>
    )
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.greeting}>Hola, {userName} 👋</Text>
        <Text style={styles.subtitle}>Tus puntos acumulados</Text>
      </View>

      {/* Lista de negocios */}
      {points.length === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.emptyIcon}>⭐</Text>
          <Text style={styles.emptyTitle}>Aún no tenés puntos</Text>
          <Text style={styles.emptyText}>
            Escaneá el QR de cualquier negocio participante para empezar a acumular
          </Text>
        </View>
      ) : (
        <FlatList
          data={points}
          keyExtractor={(item) => item.business_id}
          contentContainerStyle={{ padding: 16, gap: 12 }}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => { setRefreshing(true); loadData() }}
              tintColor="#6C47FF"
            />
          }
          renderItem={({ item }) => (
            <View style={styles.card}>
              <View style={styles.cardLeft}>
                <Text style={styles.cardEmoji}>
                  {categoryEmoji[item.category?.toLowerCase()] ?? '🏪'}
                </Text>
                <View>
                  <Text style={styles.cardName}>{item.business_name}</Text>
                  <Text style={styles.cardCategory}>{item.category}</Text>
                  <Text style={styles.cardVisit}>
                    Última visita: {new Date(item.last_visit).toLocaleDateString('es-GT')}
                  </Text>
                </View>
              </View>
              <View style={styles.cardRight}>
                <Text style={styles.cardPoints}>{item.available_points}</Text>
                <Text style={styles.cardPtsLabel}>pts</Text>
              </View>
            </View>
          )}
        />
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0F0F0F' },
  center: { flex: 1, backgroundColor: '#0F0F0F', justifyContent: 'center', alignItems: 'center' },
  header: {
    paddingHorizontal: 20, paddingTop: 60, paddingBottom: 20,
    borderBottomWidth: 1, borderBottomColor: '#1E1E1E'
  },
  greeting: { fontSize: 24, fontWeight: '800', color: '#fff' },
  subtitle: { fontSize: 14, color: '#888', marginTop: 4 },
  empty: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 40 },
  emptyIcon: { fontSize: 56, marginBottom: 16 },
  emptyTitle: { fontSize: 20, fontWeight: '700', color: '#fff', marginBottom: 8 },
  emptyText: { fontSize: 14, color: '#888', textAlign: 'center', lineHeight: 22 },
  card: {
    backgroundColor: '#1E1E1E', borderRadius: 16, padding: 16,
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', borderWidth: 1, borderColor: '#2E2E2E'
  },
  cardLeft: { flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 },
  cardEmoji: { fontSize: 36 },
  cardName: { fontSize: 16, fontWeight: '700', color: '#fff' },
  cardCategory: { fontSize: 12, color: '#888', marginTop: 2, textTransform: 'capitalize' },
  cardVisit: { fontSize: 11, color: '#555', marginTop: 4 },
  cardRight: { alignItems: 'center' },
  cardPoints: { fontSize: 28, fontWeight: '800', color: '#6C47FF' },
  cardPtsLabel: { fontSize: 11, color: '#888', marginTop: -4 },
})