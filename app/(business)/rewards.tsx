import { View, Text, StyleSheet } from 'react-native'

export default function Rewards() {
  return (
    <View style={styles.container}>
      <Text style={styles.text}>🎁 Recompensas</Text>
    </View>
  )
}
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0F0F0F', justifyContent: 'center', alignItems: 'center' },
  text: { color: '#fff', fontSize: 20 }
})