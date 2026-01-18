import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { useAuth } from '../../contexts/AuthContext';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Audio } from 'expo-av';
import api from '../../services/api';
import { router } from 'expo-router';

interface Meditation {
  meditation_id: string;
  script: string;
  audio_base64: string;
  created_at: string;
}

export default function MeditationsScreen() {
  const [meditations, setMeditations] = useState<Meditation[]>([]);
  const [loading, setLoading] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [playing, setPlaying] = useState<string | null>(null);
  const [sound, setSound] = useState<Audio.Sound | null>(null);
  const [selectedMeditation, setSelectedMeditation] = useState<Meditation | null>(null);

  useEffect(() => {
    loadMeditations();
    setupAudio();
    
    return () => {
      if (sound) {
        sound.unloadAsync();
      }
    };
  }, []);

  const setupAudio = async () => {
    await Audio.setAudioModeAsync({
      allowsRecordingIOS: false,
      playsInSilentModeIOS: true,
      staysActiveInBackground: true,
      shouldDuckAndroid: true,
    });
  };

  const loadMeditations = async () => {
    try {
      setLoading(true);
      const response = await api.get('/meditation/history');
      setMeditations(response.data || []);
    } catch (error: any) {
      console.error('Error loading meditations:', error);
    } finally {
      setLoading(false);
    }
  };

  const generateMeditation = async () => {
    try {
      setGenerating(true);
      const response = await api.post('/meditation/generate');
      Alert.alert('Success!', 'Your personalized meditation has been created');
      await loadMeditations();
    } catch (error: any) {
      Alert.alert(
        'Error',
        error.response?.data?.detail || 'Failed to generate meditation'
      );
    } finally {
      setGenerating(false);
    }
  };

  const playMeditation = async (meditation: Meditation) => {
    try {
      // Stop current sound if playing
      if (sound) {
        await sound.stopAsync();
        await sound.unloadAsync();
        setSound(null);
      }

      // Check if clicking on same meditation
      if (playing === meditation.meditation_id) {
        setPlaying(null);
        return;
      }

      setPlaying(meditation.meditation_id);
      setSelectedMeditation(meditation);

      // Create audio from base64
      const { sound: newSound } = await Audio.Sound.createAsync(
        { uri: `data:audio/mpeg;base64,${meditation.audio_base64}` },
        { shouldPlay: true }
      );

      setSound(newSound);

      // Handle playback status
      newSound.setOnPlaybackStatusUpdate((status) => {
        if (status.isLoaded && status.didJustFinish) {
          setPlaying(null);
          setSelectedMeditation(null);
        }
      });
    } catch (error) {
      console.error('Error playing meditation:', error);
      Alert.alert('Error', 'Failed to play meditation');
      setPlaying(null);
    }
  };

  const pauseMeditation = async () => {
    if (sound) {
      await sound.pauseAsync();
      setPlaying(null);
    }
  };

  const formatDate = (timestamp: string) => {
    const date = new Date(timestamp);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={28} color="white" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>My Meditations</Text>
        <TouchableOpacity onPress={() => router.push('/(client)/profile')}>
          <Ionicons name="settings" size={28} color="white" />
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.content}>
        <TouchableOpacity
          style={[styles.generateCard, generating && styles.generateCardDisabled]}
          onPress={generateMeditation}
          disabled={generating}
        >
          <Ionicons name="sparkles" size={48} color="#10B981" />
          <Text style={styles.generateTitle}>Generate New Meditation</Text>
          <Text style={styles.generateText}>
            Create a personalized meditation based on your therapeutic profile
          </Text>
          {generating && (
            <ActivityIndicator size="large" color="#10B981" style={styles.loader} />
          )}
        </TouchableOpacity>

        {loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#9333EA" />
            <Text style={styles.loadingText}>Loading your meditations...</Text>
          </View>
        ) : meditations.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="moon-outline" size={64} color="#6B7280" />
            <Text style={styles.emptyTitle}>No Meditations Yet</Text>
            <Text style={styles.emptyText}>
              Chat with the AI first to build your profile, then generate your first
              personalized meditation
            </Text>
          </View>
        ) : (
          <View style={styles.meditationsList}>
            <Text style={styles.sectionTitle}>Your Journey</Text>
            {meditations.map((meditation) => (
              <View key={meditation.meditation_id} style={styles.meditationCard}>
                <View style={styles.meditationHeader}>
                  <View style={styles.meditationInfo}>
                    <Text style={styles.meditationDate}>
                      {formatDate(meditation.created_at)}
                    </Text>
                    <Text style={styles.meditationPreview} numberOfLines={2}>
                      {meditation.script.substring(0, 100)}...
                    </Text>
                  </View>
                  <TouchableOpacity
                    style={styles.playButton}
                    onPress={() =>
                      playing === meditation.meditation_id
                        ? pauseMeditation()
                        : playMeditation(meditation)
                    }
                  >
                    <Ionicons
                      name={playing === meditation.meditation_id ? 'pause' : 'play'}
                      size={32}
                      color="white"
                    />
                  </TouchableOpacity>
                </View>

                {selectedMeditation?.meditation_id === meditation.meditation_id && (
                  <View style={styles.scriptContainer}>
                    <Text style={styles.scriptTitle}>Full Script:</Text>
                    <Text style={styles.scriptText}>{meditation.script}</Text>
                  </View>
                )}
              </View>
            ))}
          </View>
        )}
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
  content: {
    flex: 1,
    padding: 16,
  },
  generateCard: {
    backgroundColor: '#1F2937',
    padding: 24,
    borderRadius: 16,
    alignItems: 'center',
    marginBottom: 24,
  },
  generateCardDisabled: {
    opacity: 0.7,
  },
  generateTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: 'white',
    marginTop: 16,
  },
  generateText: {
    fontSize: 14,
    color: '#9CA3AF',
    textAlign: 'center',
    marginTop: 8,
  },
  loader: {
    marginTop: 16,
  },
  loadingContainer: {
    alignItems: 'center',
    padding: 32,
  },
  loadingText: {
    color: '#9CA3AF',
    marginTop: 16,
  },
  emptyState: {
    alignItems: 'center',
    padding: 48,
  },
  emptyTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: 'white',
    marginTop: 16,
  },
  emptyText: {
    fontSize: 16,
    color: '#9CA3AF',
    textAlign: 'center',
    marginTop: 8,
  },
  meditationsList: {
    paddingBottom: 32,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: 'white',
    marginBottom: 16,
  },
  meditationCard: {
    backgroundColor: '#1F2937',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  meditationHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  meditationInfo: {
    flex: 1,
    marginRight: 12,
  },
  meditationDate: {
    fontSize: 14,
    color: '#9CA3AF',
    marginBottom: 4,
  },
  meditationPreview: {
    fontSize: 14,
    color: 'white',
  },
  playButton: {
    backgroundColor: '#9333EA',
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scriptContainer: {
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#374151',
  },
  scriptTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: 'white',
    marginBottom: 8,
  },
  scriptText: {
    fontSize: 14,
    color: '#D1D5DB',
    lineHeight: 22,
  },
});