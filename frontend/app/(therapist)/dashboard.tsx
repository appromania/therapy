import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { useAuth } from '../../contexts/AuthContext';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import api from '../../services/api';
import { router } from 'expo-router';

interface Client {
  user_id: string;
  name: string;
  email: string;
  created_at: string;
}

interface PendingReview {
  review_id: string;
  client_id: string;
  message_text: string;
  reason: string;
  created_at: string;
}

export default function TherapistDashboard() {
  const { user, logout } = useAuth();
  const [clients, setClients] = useState<Client[]>([]);
  const [pendingReviews, setPendingReviews] = useState<PendingReview[]>([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      const [clientsRes, reviewsRes] = await Promise.all([
        api.get('/therapist/clients'),
        api.get('/therapist/pending-reviews'),
      ]);
      setClients(clientsRes.data || []);
      setPendingReviews(reviewsRes.data || []);
    } catch (error: any) {
      console.error('Error loading dashboard:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadDashboardData();
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.greeting}>Welcome back,</Text>
          <Text style={styles.name}>{user?.name}</Text>
        </View>
        <TouchableOpacity onPress={() => router.push('/(therapist)/settings')}>
          <Ionicons name="settings" size={28} color="white" />
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#9333EA" />
        }
      >
        <View style={styles.statsContainer}>
          <View style={styles.statCard}>
            <Ionicons name="people" size={32} color="#9333EA" />
            <Text style={styles.statNumber}>{clients.length}</Text>
            <Text style={styles.statLabel}>Active Clients</Text>
          </View>

          <View style={styles.statCard}>
            <Ionicons name="alert-circle" size={32} color="#F59E0B" />
            <Text style={styles.statNumber}>{pendingReviews.length}</Text>
            <Text style={styles.statLabel}>Pending Reviews</Text>
          </View>
        </View>

        {pendingReviews.length > 0 && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Requires Attention</Text>
              <TouchableOpacity onPress={() => router.push('/(therapist)/pending-reviews')}>
                <Text style={styles.seeAll}>See All</Text>
              </TouchableOpacity>
            </View>

            {pendingReviews.slice(0, 3).map((review) => {
              const client = clients.find((c) => c.user_id === review.client_id);
              return (
                <TouchableOpacity
                  key={review.review_id}
                  style={styles.alertCard}
                  onPress={() => router.push('/(therapist)/pending-reviews')}
                >
                  <View style={styles.alertIcon}>
                    <Ionicons name="warning" size={24} color="#F59E0B" />
                  </View>
                  <View style={styles.alertContent}>
                    <Text style={styles.alertTitle}>{client?.name || 'Client'}</Text>
                    <Text style={styles.alertReason}>{review.reason}</Text>
                    <Text style={styles.alertMessage} numberOfLines={2}>
                      {review.message_text}
                    </Text>
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        )}

        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Recent Clients</Text>
            <TouchableOpacity onPress={() => router.push('/(therapist)/clients')}>
              <Text style={styles.seeAll}>See All</Text>
            </TouchableOpacity>
          </View>

          {loading ? (
            <ActivityIndicator size="large" color="#9333EA" style={styles.loader} />
          ) : clients.length === 0 ? (
            <View style={styles.emptyState}>
              <Ionicons name="people-outline" size={64} color="#6B7280" />
              <Text style={styles.emptyTitle}>No Clients Yet</Text>
              <Text style={styles.emptyText}>
                Share your invite code to start onboarding clients
              </Text>
            </View>
          ) : (
            clients.slice(0, 5).map((client) => (
              <View key={client.user_id} style={styles.clientCard}>
                <View style={styles.clientAvatar}>
                  <Ionicons name="person" size={24} color="white" />
                </View>
                <View style={styles.clientInfo}>
                  <Text style={styles.clientName}>{client.name}</Text>
                  <Text style={styles.clientEmail}>{client.email}</Text>
                </View>
                <Ionicons name="chevron-forward" size={24} color="#6B7280" />
              </View>
            ))
          )}
        </View>

        <View style={styles.quickActions}>
          <Text style={styles.sectionTitle}>Quick Actions</Text>
          
          <TouchableOpacity
            style={styles.actionButton}
            onPress={() => router.push('/(therapist)/settings')}
          >
            <Ionicons name="mic" size={24} color="white" />
            <Text style={styles.actionText}>Configure Voice</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.actionButton}
            onPress={() => router.push('/(therapist)/clients')}
          >
            <Ionicons name="person-add" size={24} color="white" />
            <Text style={styles.actionText}>View Invite Code</Text>
          </TouchableOpacity>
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
  greeting: {
    fontSize: 14,
    color: '#9CA3AF',
  },
  name: {
    fontSize: 24,
    fontWeight: 'bold',
    color: 'white',
    marginTop: 4,
  },
  content: {
    flex: 1,
  },
  statsContainer: {
    flexDirection: 'row',
    padding: 16,
    gap: 12,
  },
  statCard: {
    flex: 1,
    backgroundColor: '#1F2937',
    padding: 20,
    borderRadius: 16,
    alignItems: 'center',
  },
  statNumber: {
    fontSize: 32,
    fontWeight: 'bold',
    color: 'white',
    marginTop: 8,
  },
  statLabel: {
    fontSize: 14,
    color: '#9CA3AF',
    marginTop: 4,
  },
  section: {
    padding: 16,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: 'white',
  },
  seeAll: {
    fontSize: 14,
    color: '#9333EA',
    fontWeight: '600',
  },
  alertCard: {
    flexDirection: 'row',
    backgroundColor: '#1F2937',
    padding: 16,
    borderRadius: 12,
    marginBottom: 8,
    borderLeftWidth: 4,
    borderLeftColor: '#F59E0B',
  },
  alertIcon: {
    marginRight: 12,
  },
  alertContent: {
    flex: 1,
  },
  alertTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: 'white',
    marginBottom: 4,
  },
  alertReason: {
    fontSize: 14,
    color: '#F59E0B',
    marginBottom: 4,
  },
  alertMessage: {
    fontSize: 14,
    color: '#9CA3AF',
  },
  loader: {
    marginVertical: 32,
  },
  emptyState: {
    alignItems: 'center',
    padding: 32,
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
    marginBottom: 8,
  },
  clientAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#9333EA',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  clientInfo: {
    flex: 1,
  },
  clientName: {
    fontSize: 16,
    fontWeight: '600',
    color: 'white',
    marginBottom: 2,
  },
  clientEmail: {
    fontSize: 14,
    color: '#9CA3AF',
  },
  quickActions: {
    padding: 16,
    paddingBottom: 32,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#9333EA',
    padding: 16,
    borderRadius: 12,
    marginBottom: 8,
  },
  actionText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 12,
  },
});