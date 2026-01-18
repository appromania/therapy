import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ActivityIndicator } from 'react-native';
import { useAuth } from '../contexts/AuthContext';
import { router } from 'expo-router';
import * as Linking from 'expo-linking';

export default function Index() {
  const { user, loading } = useAuth();
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    checkSessionId();
  }, []);

  const checkSessionId = async () => {
    // Check if URL has session_id (for web)
    if (typeof window !== 'undefined') {
      const hash = window.location.hash;
      const search = window.location.search;
      
      let sessionId = null;
      if (hash.includes('session_id=')) {
        sessionId = hash.split('session_id=')[1].split('&')[0];
      } else if (search.includes('session_id=')) {
        sessionId = search.split('session_id=')[1].split('&')[0];
      }
      
      if (sessionId) {
        // Let AuthContext handle it
        await new Promise(resolve => setTimeout(resolve, 1000));
      }
    }
    
    setChecking(false);
  };

  useEffect(() => {
    if (!checking && !loading) {
      handleNavigation();
    }
  }, [user, loading, checking]);

  const handleNavigation = () => {
    if (!user) {
      router.replace('/(auth)/login');
    } else if (user.role === 'therapist') {
      router.replace('/(therapist)/dashboard');
    } else if (user.therapist_id) {
      router.replace('/(client)/chat');
    } else {
      router.replace('/(auth)/role-selection');
    }
  };

  return (
    <View style={styles.container}>
      <ActivityIndicator size="large" color="#9333EA" />
      <Text style={styles.text}>Loading...</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0f0f0f',
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    color: 'white',
    marginTop: 16,
    fontSize: 16,
  },
});