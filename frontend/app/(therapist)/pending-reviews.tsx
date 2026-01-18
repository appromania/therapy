import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
  ActivityIndicator,
  RefreshControl,
  Alert,
  Modal,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import api from '../../services/api';
import { router } from 'expo-router';

interface PendingReview {
  review_id: string;
  client_id: string;
  message_text: string;
  reason: string;
  created_at: string;
}

interface Client {
  user_id: string;
  name: string;
  email: string;
}

export default function PendingReviewsScreen() {
  const [reviews, setReviews] = useState<PendingReview[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedReview, setSelectedReview] = useState<PendingReview | null>(null);
  const [response, setResponse] = useState('');
  const [sending, setSending] = useState(false);

  useEffect(() => {
    loadReviews();
    loadClients();
  }, []);

  const loadReviews = async () => {
    try {
      setLoading(true);
      const response = await api.get('/therapist/pending-reviews');
      setReviews(response.data || []);
    } catch (error: any) {
      console.error('Error loading reviews:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const loadClients = async () => {
    try {
      const response = await api.get('/therapist/clients');
      setClients(response.data || []);
    } catch (error: any) {
      console.error('Error loading clients:', error);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadReviews();
  };

  const getClientName = (clientId: string) => {
    const client = clients.find((c) => c.user_id === clientId);
    return client?.name || 'Unknown Client';
  };

  const handleReviewPress = (review: PendingReview) => {
    setSelectedReview(review);
    setResponse('');
  };

  const sendResponse = async () => {
    if (!response.trim()) {
      Alert.alert('Error', 'Please enter a response');
      return;
    }

    if (!selectedReview) return;

    try {
      setSending(true);
      await api.post('/therapist/respond', {
        review_id: selectedReview.review_id,
        response_text: response.trim(),
      });
      Alert.alert('Success', 'Response sent to client');
      setSelectedReview(null);
      setResponse('');
      await loadReviews();
    } catch (error: any) {
      Alert.alert('Error', error.response?.data?.detail || 'Failed to send response');
    } finally {
      setSending(false);
    }
  };

  const formatDate = (timestamp: string) => {
    const date = new Date(timestamp);
    return date.toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={28} color="white" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Pending Reviews</Text>
        <View style={{ width: 28 }} />
      </View>

      <ScrollView
        style={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#9333EA" />
        }
      >
        {loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#9333EA" />
          </View>
        ) : reviews.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="checkmark-circle-outline" size={64} color="#10B981" />
            <Text style={styles.emptyTitle}>All Caught Up!</Text>
            <Text style={styles.emptyText}>
              No messages require your attention at the moment
            </Text>
          </View>
        ) : (
          <View style={styles.reviewsList}>
            {reviews.map((review) => (
              <TouchableOpacity
                key={review.review_id}
                style={styles.reviewCard}
                onPress={() => handleReviewPress(review)}
              >
                <View style={styles.reviewHeader}>
                  <View style={styles.reviewIcon}>
                    <Ionicons name="warning" size={24} color="#F59E0B" />
                  </View>
                  <View style={styles.reviewInfo}>
                    <Text style={styles.clientName}>{getClientName(review.client_id)}</Text>
                    <Text style={styles.reviewDate}>{formatDate(review.created_at)}</Text>
                  </View>
                </View>

                <View style={styles.reasonBadge}>
                  <Text style={styles.reasonText}>{review.reason}</Text>
                </View>

                <Text style={styles.messageText}>{review.message_text}</Text>

                <TouchableOpacity style={styles.respondButton}>
                  <Text style={styles.respondButtonText}>Respond</Text>
                  <Ionicons name="arrow-forward" size={20} color="white" />
                </TouchableOpacity>
              </TouchableOpacity>
            ))}
          </View>
        )}
      </ScrollView>

      <Modal
        visible={selectedReview !== null}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setSelectedReview(null)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Respond to Client</Text>
              <TouchableOpacity onPress={() => setSelectedReview(null)}>
                <Ionicons name="close" size={28} color="white" />
              </TouchableOpacity>
            </View>

            {selectedReview && (
              <>
                <View style={styles.modalInfo}>
                  <Text style={styles.modalClientName}>
                    {getClientName(selectedReview.client_id)}
                  </Text>
                  <View style={styles.modalReasonBadge}>
                    <Text style={styles.modalReasonText}>{selectedReview.reason}</Text>
                  </View>
                </View>

                <View style={styles.originalMessage}>
                  <Text style={styles.originalMessageLabel}>Original Message:</Text>
                  <Text style={styles.originalMessageText}>{selectedReview.message_text}</Text>
                </View>

                <View style={styles.responseSection}>
                  <Text style={styles.responseLabel}>Your Response:</Text>
                  <TextInput
                    style={styles.responseInput}
                    placeholder="Type your therapeutic response..."
                    placeholderTextColor="#6B7280"
                    value={response}
                    onChangeText={setResponse}
                    multiline
                    numberOfLines={6}
                    textAlignVertical="top"
                  />
                </View>

                <TouchableOpacity
                  style={[styles.sendButton, sending && styles.sendButtonDisabled]}
                  onPress={sendResponse}
                  disabled={sending}
                >
                  {sending ? (
                    <ActivityIndicator size="small" color="white" />
                  ) : (
                    <Text style={styles.sendButtonText}>Send Response</Text>
                  )}
                </TouchableOpacity>
              </>
            )}
          </View>
        </View>
      </Modal>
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
  loadingContainer: {
    padding: 48,
    alignItems: 'center',
  },
  emptyState: {
    alignItems: 'center',
    padding: 64,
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
  reviewsList: {
    padding: 16,
  },
  reviewCard: {
    backgroundColor: '#1F2937',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderLeftWidth: 4,
    borderLeftColor: '#F59E0B',
  },
  reviewHeader: {
    flexDirection: 'row',
    marginBottom: 12,
  },
  reviewIcon: {
    marginRight: 12,
  },
  reviewInfo: {
    flex: 1,
  },
  clientName: {
    fontSize: 18,
    fontWeight: '600',
    color: 'white',
    marginBottom: 2,
  },
  reviewDate: {
    fontSize: 12,
    color: '#6B7280',
  },
  reasonBadge: {
    backgroundColor: '#111827',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    alignSelf: 'flex-start',
    marginBottom: 12,
  },
  reasonText: {
    fontSize: 12,
    color: '#F59E0B',
    fontWeight: '600',
  },
  messageText: {
    fontSize: 14,
    color: '#D1D5DB',
    marginBottom: 12,
    lineHeight: 20,
  },
  respondButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#9333EA',
    padding: 12,
    borderRadius: 8,
  },
  respondButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
    marginRight: 8,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#1F2937',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    maxHeight: '90%',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 24,
  },
  modalTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: 'white',
  },
  modalInfo: {
    marginBottom: 16,
  },
  modalClientName: {
    fontSize: 20,
    fontWeight: '600',
    color: 'white',
    marginBottom: 8,
  },
  modalReasonBadge: {
    backgroundColor: '#111827',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    alignSelf: 'flex-start',
  },
  modalReasonText: {
    fontSize: 14,
    color: '#F59E0B',
    fontWeight: '600',
  },
  originalMessage: {
    backgroundColor: '#111827',
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
  },
  originalMessageLabel: {
    fontSize: 14,
    color: '#9CA3AF',
    marginBottom: 8,
  },
  originalMessageText: {
    fontSize: 16,
    color: 'white',
    lineHeight: 22,
  },
  responseSection: {
    marginBottom: 16,
  },
  responseLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: 'white',
    marginBottom: 8,
  },
  responseInput: {
    backgroundColor: '#111827',
    color: 'white',
    padding: 16,
    borderRadius: 12,
    fontSize: 16,
    minHeight: 120,
  },
  sendButton: {
    backgroundColor: '#9333EA',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  sendButtonDisabled: {
    opacity: 0.5,
  },
  sendButtonText: {
    color: 'white',
    fontSize: 18,
    fontWeight: '600',
  },
});