import { useEffect, useState } from 'react'
import { Slot, useRouter, useSegments } from 'expo-router'
import { supabase } from '../lib/supabase'
import { Session } from '@supabase/supabase-js'
import { View, ActivityIndicator } from 'react-native'

export default function RootLayout() {
  const [session, setSession] = useState<Session | null>(null)
  const [loading, setLoading] = useState(true)
  const [role, setRole] = useState<string | null>(null)
  const router = useRouter()
  const segments = useSegments()

  async function resolveRole(nextSession: Session) {
    const metadataRole = nextSession.user.user_metadata?.role

    if (metadataRole === 'client' || metadataRole === 'business_owner') {
      return metadataRole
    }

    const { data } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', nextSession.user.id)
      .maybeSingle()

    return data?.role === 'business_owner' ? 'business_owner' : 'client'
  }

  useEffect(() => {
    let active = true

    supabase.auth.getSession().then(async ({ data: { session: nextSession } }) => {
      if (!active) return

      setSession(nextSession)

      if (nextSession) {
        setRole(await resolveRole(nextSession))
      } else {
        setRole(null)
      }

      setLoading(false)
    })

    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (_event, nextSession) => {
      if (!active) return

      setSession(nextSession)

      if (nextSession) {
        setRole(await resolveRole(nextSession))
      } else {
        setRole(null)
      }
    })

    return () => {
      active = false
      subscription.unsubscribe()
    }
  }, [])

  useEffect(() => {
    if (loading) return
    const inAuth = segments[0] === '(auth)'
    if (!session && !inAuth) {
      router.replace('/(auth)/login')
    } else if (session && role === 'business_owner') {
      router.replace('/(business)/home')
    } else if (session && role === 'client') {
      router.replace('/(client)/home')
    }
  }, [session, role, loading])

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color="#6C47FF" />
      </View>
    )
  }

  return <Slot />
}