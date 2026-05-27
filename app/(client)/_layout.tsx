import { Tabs } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'

export default function ClientLayout() {
  return (
    <Tabs screenOptions={{
      headerShown: false,
      tabBarStyle: { backgroundColor: '#0F0F0F', borderTopColor: '#2E2E2E' },
      tabBarActiveTintColor: '#6C47FF',
      tabBarInactiveTintColor: '#888',
    }}>
      <Tabs.Screen name="home" options={{ title: 'Inicio',
        tabBarIcon: ({ color }) => <Ionicons name="home" size={22} color={color} /> }} />
      <Tabs.Screen name="scan" options={{ title: 'Escanear',
        tabBarIcon: ({ color }) => <Ionicons name="qr-code" size={22} color={color} /> }} />
      <Tabs.Screen name="profile" options={{ title: 'Perfil',
        tabBarIcon: ({ color }) => <Ionicons name="person" size={22} color={color} /> }} />
    </Tabs>
  )
}