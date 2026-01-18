import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Alert,
  ActivityIndicator,
  Share,
} from 'react-native';
import { useAuth } from '../../contexts/AuthContext';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import api from '../../services/api';
import { router } from 'expo-router';
import * as Clipboard from 'expo-clipboard';

interface TherapistSettings {
  user_id: string;
  elevenlabs_api_key: string | null;
  voice_id: string | null;
  invite_code: string;
}

export default function TherapistSettingsScreen() {
  const { logout } = useAuth();
  const [settings, setSettings] = useState<TherapistSettings | null>(null);
  const [elevenLabsKey, setElevenLabsKey] = useState('');
  const [voiceId, setVoiceId] = useState('');
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      setLoading(true);
      const response = await api.get('/therapist/settings');
      setSettings(response.data);
      setElevenLabsKey(response.data.elevenlabs_api_key || '');
      setVoiceId(response.data.voice_id || '');
    } catch (error: any) {
      console.error('Error loading settings:', error);
      Alert.alert('Error', 'Failed to load settings');
    } finally {
      setLoading(false);
    }
  };

  const saveSettings = async () => {
    if (!elevenLabsKey.trim() || !voiceId.trim()) {
      Alert.alert('Error', 'Please fill in all fields');
      return;
    }

    try {
      setSaving(true);
      await api.put('/therapist/settings', {
        elevenlabs_api_key: elevenLabsKey.trim(),
        voice_id: voiceId.trim(),
      });
      Alert.alert('Success', 'Settings saved successfully!');
      await loadSettings();
    } catch (error: any) {
      Alert.alert('Error', error.response?.data?.detail || 'Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  const copyInviteCode = async () => {
    if (settings?.invite_code) {
      await Clipboard.setStringAsync(settings.invite_code);
      Alert.alert('Copied!', 'Invite code copied to clipboard');
    }
  };

  const shareInviteCode = async () => {
    if (settings?.invite_code) {
      try {
        await Share.share({
          message: `Join my therapy practice on SoulGenie! Use invite code: ${settings.invite_code}`,
        });
      } catch (error) {
        console.error('Error sharing:', error);
      }
    }
  };

  const handleLogout = () => {
    Alert.alert('Logout', 'Are you sure you want to logout?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Logout',
        style: 'destructive',
        onPress: async () => {
          await logout();
          router.replace('/(auth)/login');
        },
      },
    ]);
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#9333EA" />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={28} color="white" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Settings</Text>
        <View style={{ width: 28 }} />
      </View>

      <ScrollView style={styles.content}>
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Invite Code</Text>
          <Text style={styles.sectionDescription}>
            Share this code with clients to connect them to your practice
          </Text>

          <View style={styles.inviteCodeCard}>
            <View style={styles.inviteCodeContainer}>
              <Text style={styles.inviteCode}>{settings?.invite_code}</Text>
            </View>
            <View style={styles.inviteActions}>
              <TouchableOpacity style={styles.iconButton} onPress={copyInviteCode}>
                <Ionicons name="copy" size={24} color="#9333EA" />
              </TouchableOpacity>
              <TouchableOpacity style={styles.iconButton} onPress={shareInviteCode}>
                <Ionicons name="share" size={24} color="#9333EA" />
              </TouchableOpacity>
            </View>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>ElevenLabs Configuration</Text>
          <Text style={styles.sectionDescription}>
            Configure your voice cloning settings for personalized meditations
          </Text>

          <View style={styles.infoBox}>
            <Ionicons name="information-circle" size={24} color="#3B82F6" />
            <View style={styles.infoTextContainer}>
              <Text style={styles.infoText}>
                Get your API key and Voice ID from ElevenLabs dashboard
              </Text>
              <Text style={styles.infoLink}>elevenlabs.io</Text>
            </View>
          </View>

          <View style={styles.formGroup}>
            <Text style={styles.label}>ElevenLabs API Key</Text>
            <TextInput
              style={styles.input}
              placeholder="sk_..."
              placeholderTextColor="#6B7280"
              value={elevenLabsKey}
              onChangeText={setElevenLabsKey}
              autoCapitalize="none"
              autoCorrect={false}
              secureTextEntry
            />
          </View>

          <View style={styles.formGroup}>
            <Text style={styles.label}>Voice ID</Text>
            <TextInput
              style={styles.input}
              placeholder="21m00Tcm4TlvDq8ikWAM"
              placeholderTextColor="#6B7280"
              value={voiceId}
              onChangeText={setVoiceId}
              autoCapitalize="none"
              autoCorrect={false}
            />
          </View>

          <TouchableOpacity
            style={[styles.saveButton, saving && styles.saveButtonDisabled]}
            onPress={saveSettings}
            disabled={saving}
          >
            {saving ? (
              <ActivityIndicator size="small" color="white" />
            ) : (
              <Text style={styles.saveButtonText}>Save Configuration</Text>
            )}
          </TouchableOpacity>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Voice Cloning Guide</Text>
          
          <View style={styles.guideStep}>
            <View style={styles.stepNumber}>
              <Text style={styles.stepNumberText}>1</Text>
            </View>
            <Text style={styles.stepText}>
              Sign up at elevenlabs.io and create a Professional Voice Clone
            </Text>
          </View>

          <View style={styles.guideStep}>
            <View style={styles.stepNumber}>
              <Text style={styles.stepNumberText}>2</Text>
            </View>
            <Text style={styles.stepText}>
              Record ~30 minutes of clear, calm therapy-style speech
            </Text>
          </View>

          <View style={styles.guideStep}>
            <View style={styles.stepNumber}>
              <Text style={styles.stepNumberText}>3</Text>
            </View>
            <Text style={styles.stepText}>
              Copy your API key from the Settings page
            </Text>
          </View>

          <View style={styles.guideStep}>
            <View style={styles.stepNumber}>
              <Text style={styles.stepNumberText}>4</Text>
            </View>
            <Text style={styles.stepText}>
              Copy your Voice ID from the cloned voice in your Voices library
            </Text>
          </View>
        </View>

        <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
          <Ionicons name="log-out" size={24} color="#EF4444" />
          <Text style={styles.logoutText}>Logout</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0f0f0f',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#1F2937',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: 'white',
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    flex: 1,
  },
  section: {
    padding: 16,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: 'white',
    marginBottom: 8,
  },
  sectionDescription: {
    fontSize: 14,
    color: '#9CA3AF',
    marginBottom: 16,
  },
  inviteCodeCard: {
    backgroundColor: '#1F2937',
    borderRadius: 12,
    padding: 16,
  },
  inviteCodeContainer: {
    backgroundColor: '#111827',
    padding: 16,
    borderRadius: 8,
    marginBottom: 12,
  },
  inviteCode: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#9333EA',
    textAlign: 'center',
    letterSpacing: 2,
  },
  inviteActions: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 16,
  },
  iconButton: {
    backgroundColor: '#111827',
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoBox: {
    flexDirection: 'row',
    backgroundColor: '#1F2937',
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
  },
  infoTextContainer: {
    flex: 1,
    marginLeft: 12,
  },
  infoText: {
    fontSize: 14,
    color: '#D1D5DB',
    marginBottom: 4,
  },
  infoLink: {
    fontSize: 14,
    color: '#3B82F6',
    fontWeight: '600',
  },
  formGroup: {
    marginBottom: 16,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    color: 'white',
    marginBottom: 8,
  },
  input: {
    backgroundColor: '#1F2937',
    color: 'white',
    padding: 16,
    borderRadius: 12,
    fontSize: 16,
  },
  saveButton: {
    backgroundColor: '#9333EA',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  saveButtonDisabled: {
    opacity: 0.5,
  },
  saveButtonText: {
    color: 'white',
    fontSize: 18,
    fontWeight: '600',
  },
  guideStep: {
    flexDirection: 'row',
    marginBottom: 16,
  },
  stepNumber: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#9333EA',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  stepNumberText: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 16,
  },
  stepText: {
    flex: 1,
    fontSize: 14,
    color: '#D1D5DB',
    paddingTop: 6,
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#1F2937',
    padding: 16,
    borderRadius: 12,
    margin: 16,
  },
  logoutText: {
    fontSize: 16,
    color: '#EF4444',
    marginLeft: 8,
    fontWeight: '600',
  },
});