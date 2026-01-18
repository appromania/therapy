import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  RefreshControl,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import api from '../../services/api';
import { router } from 'expo-router';
import * as Clipboard from 'expo-clipboard';

interface Client {
  user_id: string;
  name: string;
  email: string;
  created_at: string;
}

interface TherapistSettings {
  invite_code: string;
}

export default function ClientsScreen() {
  const [clients, setClients] = useState<Client[]>([]);
  const [inviteCode, setInviteCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadClients();
    loadInviteCode();
  }, []);

  const loadClients = async () => {
    try {
      setLoading(true);
      const response = await api.get('/therapist/clients');
      setClients(response.data || []);
    } catch (error: any) {
      console.error('Error loading clients:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const loadInviteCode = async () => {
    try {
      const response = await api.get('/therapist/settings');
      setInviteCode(response.data.invite_code || '');
    } catch (error: any) {
      console.error('Error loading invite code:', error);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadClients();
  };

  const copyInviteCode = async () => {
    if (inviteCode) {
      await Clipboard.setStringAsync(inviteCode);
      Alert.alert('Copied!', 'Invite code copied to clipboard');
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
        <Text style={styles.headerTitle}>Clients</Text>
        <View style={{ width: 28 }} />
      </View>

      <ScrollView
        style={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#9333EA" />
        }
      >
        <View style={styles.inviteSection}>
          <Text style={styles.sectionTitle}>Your Invite Code</Text>
          <Text style={styles.sectionDescription}>
            Share this code with potential clients to connect them to your practice
          </Text>

          <View style={styles.inviteCodeCard}>
            <View style={styles.inviteCodeContainer}>
              <Text style={styles.inviteCode}>{inviteCode}</Text>
            </View>
            <TouchableOpacity style={styles.copyButton} onPress={copyInviteCode}>
              <Ionicons name="copy" size={20} color="white" />
              <Text style={styles.copyButtonText}>Copy Code</Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            Active Clients ({clients.length})
          </Text>

          {loading ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color="#9333EA" />
            </View>
          ) : clients.length === 0 ? (
            <View style={styles.emptyState}>
              <Ionicons name="people-outline" size={64} color="#6B7280" />
              <Text style={styles.emptyTitle}>No Clients Yet</Text>
              <Text style={styles.emptyText}>
                Share your invite code to start onboarding clients
              </Text>
            </View>
          ) : (
            clients.map((client) => (
              <View key={client.user_id} style={styles.clientCard}>
                <View style={styles.clientAvatar}>
                  <Ionicons name="person" size={28} color="white" />
                </View>
                <View style={styles.clientInfo}>
                  <Text style={styles.clientName}>{client.name}</Text>
                  <Text style={styles.clientEmail}>{client.email}</Text>
                  <View style={styles.clientMeta}>
                    <Ionicons name="calendar" size={14} color="#6B7280" />
                    <Text style={styles.clientDate}>
                      Joined {formatDate(client.created_at)}
                    </Text>
                  </View>
                </View>
                <TouchableOpacity style={styles.viewButton}>
                  <Ionicons name="eye" size={24} color="#9333EA" />
                </TouchableOpacity>
              </View>
            ))
          )}
        </View>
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
  },
  inviteSection: {
    padding: 16,
    backgroundColor: '#111827',
    borderBottomWidth: 1,
    borderBottomColor: '#1F2937',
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
    fontSize: 28,
    fontWeight: 'bold',
    color: '#9333EA',
    textAlign: 'center',
    letterSpacing: 2,
  },
  copyButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#9333EA',
    padding: 12,
    borderRadius: 8,
  },
  copyButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
  section: {
    padding: 16,
  },
  loadingContainer: {
    padding: 32,
    alignItems: 'center',
  },
  emptyState: {
    alignItems: 'center',
    padding: 48,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: 'white',
    marginTop: 16,
  },
  emptyText: {
    fontSize: 14,
    color: '#9CA3AF',
    textAlign: 'center',
    marginTop: 8,
  },
  clientCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1F2937',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
  },
  clientAvatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#9333EA',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  clientInfo: {
    flex: 1,
  },
  clientName: {
    fontSize: 18,
    fontWeight: '600',
    color: 'white',
    marginBottom: 4,
  },
  clientEmail: {
    fontSize: 14,
    color: '#9CA3AF',
    marginBottom: 4,
  },
  clientMeta: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  clientDate: {
    fontSize: 12,
    color: '#6B7280',
    marginLeft: 4,
  },
  viewButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#111827',
    alignItems: 'center',
    justifyContent: 'center',
  },
});