import { Stack } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import { DataProvider } from '@/lib/context'
import { C } from '@/lib/colors'

export default function RootLayout() {
  return (
    <DataProvider>
      <StatusBar style="light" />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: C.bg } }}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      </Stack>
    </DataProvider>
  )
}
