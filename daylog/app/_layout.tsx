import AsyncStorage from '@react-native-async-storage/async-storage';
import { Stack, useRouter, useSegments } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { AttendanceProvider } from '../lib/utils';
import "./globals.css";

export default function RootLayout() {
  const router = useRouter();
  const segments = useSegments();
  const currentPath = '/' + segments.join('/');
  useEffect(() => {
    (async () => {
      const volunteer = await AsyncStorage.getItem('volunteer');
      if (!volunteer && currentPath !== '/login') {
        router.replace('/login');
      }
    })();
  }, [router]);
  return (
    <AttendanceProvider>
      <GestureHandlerRootView style={{ flex: 1 }}>
        <StatusBar style="light" />
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: "#6A00FF" },
            gestureEnabled: true,
          }}
        >
          <Stack.Screen name="login" options={{ animation: "slide_from_right" }} />
          <Stack.Screen name="index" options={{ animation: "slide_from_right" }} />
          <Stack.Screen name="dashboard" options={{ animation: "slide_from_left" }} />
          <Stack.Screen name="absentees" options={{ animation: "slide_from_right" }} />
        </Stack>
      </GestureHandlerRootView>
    </AttendanceProvider>
  );
}
