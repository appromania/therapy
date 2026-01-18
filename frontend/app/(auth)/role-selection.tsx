import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Alert, TextInput } from 'react-native';
import { useAuth } from '../../contexts/AuthContext';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import api from '../../services/api';

export default function RoleSelectionScreen() {
  const { user, refreshUser } = useAuth();
  const [mode, setMode] = useState<'select' | 'join' | 'register'>('select');
  const [inviteCode, setInviteCode] = useState('');
  const [loading, setLoading] = useState(false);

  const handleRegisterTherapist = async () => {
    try {
      setLoading(true);
      await api.post('/therapist/register');
      await refreshUser();
      Alert.alert('Success', 'You are now registered as a therapist!');
      router.replace('/(therapist)/dashboard');
    } catch (error: any) {
      Alert.alert('Error', error.response?.data?.detail || 'Failed to register as therapist');
    } finally {
      setLoading(false);
    }
  };

  const handleJoinTherapist = async () => {
    if (!inviteCode.trim()) {
      Alert.alert('Error', 'Please enter an invite code');
      return;
    }

    try {
      setLoading(true);
      await api.post(`/auth/join-therapist?invite_code=${inviteCode.trim()}`);
      await refreshUser();
      Alert.alert('Success', 'You have been connected to your therapist!');
      router.replace('/(client)/chat');
    } catch (error: any) {
      Alert.alert('Error', error.response?.data?.detail || 'Invalid invite code');
    } finally {
      setLoading(false);
    }
  };

  if (mode === 'select') {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.content}>
          <View style={styles.header}>
            <Ionicons name="person-circle" size={80} color="#9333EA" />
            <Text style={styles.title}>Choose Your Role</Text>
            <Text style={styles.subtitle}>How would you like to use SoulGenie?</Text>
          </View>

          <TouchableOpacity 
            style={styles.roleCard}
            onPress={() => setMode('join')}
          >
            <Ionicons name="heart" size={48} color="#9333EA" />
            <Text style={styles.roleTitle}>I'm a Client</Text>
            <Text style={styles.roleDescription}>
              Connect with a therapist and receive personalized AI-powered meditation sessions
            </Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={styles.roleCard}
            onPress={() => setMode('register')}
          >
            <Ionicons name="medical" size={48} color="#10B981" />
            <Text style={styles.roleTitle}>I'm a Therapist</Text>
            <Text style={styles.roleDescription}>
              Create AI-powered personalized therapy experiences for your clients
            </Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  if (mode === 'join') {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.content}>
          <TouchableOpacity 
            style={styles.backButton}
            onPress={() => setMode('select')}
          >
            <Ionicons name="arrow-back" size={24} color="white" />
          </TouchableOpacity>

          <View style={styles.header}>
            <Ionicons name="key" size={80} color="#9333EA" />
            <Text style={styles.title}>Enter Invite Code</Text>
            <Text style={styles.subtitle}>
              Your therapist will provide you with a unique invite code
            </Text>
          </View>

          <TextInput
            style={styles.input}
            placeholder="THERAPY-XXXXXXXX"
            placeholderTextColor="#6B7280"
            value={inviteCode}
            onChangeText={setInviteCode}
            autoCapitalize="characters"
            autoCorrect={false}
          />

          <TouchableOpacity 
            style={[styles.button, loading && styles.buttonDisabled]}
            onPress={handleJoinTherapist}
            disabled={loading}
          >
            <Text style={styles.buttonText}>
              {loading ? 'Connecting...' : 'Connect to Therapist'}
            </Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        <TouchableOpacity 
          style={styles.backButton}
          onPress={() => setMode('select')}
        >
          <Ionicons name="arrow-back" size={24} color="white" />
        </TouchableOpacity>

        <View style={styles.header}>
          <Ionicons name="briefcase" size={80} color="#10B981" />
          <Text style={styles.title}>Become a Therapist</Text>
          <Text style={styles.subtitle}>
            Set up your therapist profile and start helping clients
          </Text>
        </View>

        <View style={styles.featureList}>
          <View style={styles.feature}>
            <Ionicons name="checkmark-circle" size={24} color="#10B981" />
            <Text style={styles.featureText}>Clone your voice for personalized sessions</Text>
          </View>
          <View style={styles.feature}>
            <Ionicons name="checkmark-circle" size={24} color="#10B981" />
            <Text style={styles.featureText}>AI-powered psychological profiling</Text>
          </View>
          <View style={styles.feature}>
            <Ionicons name="checkmark-circle" size={24} color="#10B981" />
            <Text style={styles.featureText}>Manual intervention when needed</Text>
          </View>
          <View style={styles.feature}>
            <Ionicons name="checkmark-circle" size={24} color="#10B981" />
            <Text style={styles.featureText}>Generate unique invite codes</Text>
          </View>
        </View>

        <TouchableOpacity 
          style={[styles.button, loading && styles.buttonDisabled]}
          onPress={handleRegisterTherapist}
          disabled={loading}
        >
          <Text style={styles.buttonText}>
            {loading ? 'Setting up...' : 'Register as Therapist'}
          </Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0f0f0f',
  },
  content: {
    flex: 1,
    padding: 24,
  },
  backButton: {
    marginBottom: 24,
  },
  header: {
    alignItems: 'center',
    marginBottom: 32,
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: 'white',
    marginTop: 16,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 16,
    color: '#9CA3AF',
    marginTop: 8,
    textAlign: 'center',
  },
  roleCard: {
    backgroundColor: '#1F2937',
    padding: 24,
    borderRadius: 16,
    marginBottom: 16,
    alignItems: 'center',
  },
  roleTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: 'white',
    marginTop: 16,
  },
  roleDescription: {
    fontSize: 14,
    color: '#9CA3AF',
    marginTop: 8,
    textAlign: 'center',
  },
  input: {
    backgroundColor: '#1F2937',
    color: 'white',
    padding: 16,
    borderRadius: 12,
    fontSize: 18,
    marginBottom: 24,
    textAlign: 'center',
  },
  button: {
    backgroundColor: '#9333EA',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  buttonDisabled: {
    opacity: 0.5,
  },
  buttonText: {
    color: 'white',
    fontSize: 18,
    fontWeight: '600',
  },
  featureList: {
    marginBottom: 32,
  },
  feature: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  featureText: {
    fontSize: 16,
    color: '#D1D5DB',
    marginLeft: 12,
    flex: 1,
  },
});