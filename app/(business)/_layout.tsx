import { Tabs } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'

export default function BusinessLayout() {
  return (
    <Tabs screenOptions={{
      headerShown: false,
      tabBarStyle: { backgroundColor: '#0F0F0F', borderTopColor: '#2E2E2E' },
      tabBarActiveTintColor: '#6C47FF',
      tabBarInactiveTintColor: '#888',
    }}>
      <Tabs.Screen name="home" options={{ title: 'Dashboard',
        tabBarIcon: ({ color }) => <Ionicons name="bar-chart" size={22} color={color} /> }} />
      <Tabs.Screen name="generate" options={{ title: 'Generar QR',
        tabBarIcon: ({ color }) => <Ionicons name="qr-code" size={22} color={color} /> }} />
      <Tabs.Screen name="rewards" options={{ title: 'Recompensas',
        tabBarIcon: ({ color }) => <Ionicons name="gift" size={22} color={color} /> }} />
      <Tabs.Screen name="profile" options={{ title: 'Perfil',
        tabBarIcon: ({ color }) => <Ionicons name="person" size={22} color={color} /> }} />
    </Tabs>
  )
}