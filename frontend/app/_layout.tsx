import { Stack } from 'expo-router';
import { AuthProvider } from '../contexts/AuthContext';
import { useEffect } from 'react';
import * as Linking from 'expo-linking';

export default function RootLayout() {
  useEffect(() => {
    // Check for initial URL on cold start
    Linking.getInitialURL().then(url => {
      if (url) {
        console.log('Initial URL:', url);
      }
    });
  }, []);

  return (
    <AuthProvider>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="(auth)/login" />
        <Stack.Screen name="(auth)/role-selection" />
        <Stack.Screen name="(therapist)/dashboard" />
        <Stack.Screen name="(therapist)/settings" />
        <Stack.Screen name="(therapist)/clients" />
        <Stack.Screen name="(therapist)/pending-reviews" />
        <Stack.Screen name="(client)/chat" />
        <Stack.Screen name="(client)/meditations" />
        <Stack.Screen name="(client)/profile" />
      </Stack>
    </AuthProvider>
  );
}