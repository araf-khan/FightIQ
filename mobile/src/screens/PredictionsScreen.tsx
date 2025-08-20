// mobile/src/screens/PredictionsScreen.tsx
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  Modal,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useRoute, useNavigation, useFocusEffect } from '@react-navigation/native';
import { useAuth } from '../context/AuthContext';
import { eventsApi } from '../services/eventsApi';
import { predictionsApi } from '../services/predictionApi';
import type { UFCEvent, Fight, Prediction, CONFIDENCE_LEVELS } from '../types';

interface PredictionModalProps {
  visible: boolean;
  fight: Fight | null;
  event: UFCEvent | null;
  onClose: () => void;
  onSubmit: (prediction: 'fighter1' | 'fighter2', confidence?: number) => void;
  existingPrediction?: Prediction | null;
  isLoading?: boolean;
}

const PredictionModal: React.FC<PredictionModalProps> = ({
  visible,
  fight,
  event,
  onClose,
  onSubmit,
  existingPrediction,
  isLoading = false,
}) => {
  const [selectedFighter, setSelectedFighter] = useState<'fighter1' | 'fighter2' | null>(
    existingPrediction?.prediction || null
  );
  const [confidence, setConfidence] = useState<number | null>(
    existingPrediction?.confidence && existingPrediction.confidence > 0 ? existingPrediction.confidence : null
  );
  const [useConfidence, setUseConfidence] = useState(
    !!(existingPrediction?.confidence && existingPrediction.confidence > 0)
  );

  useEffect(() => {
    if (existingPrediction) {
      setSelectedFighter(existingPrediction.prediction);
      setConfidence(existingPrediction.confidence && existingPrediction.confidence > 0 ? existingPrediction.confidence : null);
      setUseConfidence(!!(existingPrediction.confidence && existingPrediction.confidence > 0));
    } else {
      setSelectedFighter(null);
      setConfidence(null);
      setUseConfidence(false);
    }
  }, [existingPrediction]);

  if (!fight || !event) return null;

  // Calculate points based on odds
  const calculateOddsPoints = (odds: number): number => {
    if (odds > 0) {
      // Positive odds (underdog) - more points
      return Math.round(odds / 10);
    } else {
      // Negative odds (favorite) - fewer points
      return Math.round((100 / Math.abs(odds)) * 10);
    }
  };

  const getSelectedFighterOdds = () => {
    if (selectedFighter === 'fighter1') return fight.fighter1Odds;
    if (selectedFighter === 'fighter2') return fight.fighter2Odds;
    return null;
  };

  const getBasePoints = () => {
    const odds = getSelectedFighterOdds();
    if (!odds) return 10; // Default points if no odds available
    return calculateOddsPoints(odds);
  };

  const getConfidencePoints = () => {
    if (!useConfidence || !confidence || confidence <= 0) return 0;
    return confidence * 5; // 5 points per confidence level
  };

  const getTotalPotentialPoints = () => {
    return getBasePoints() + getConfidencePoints();
  };

  const handleSubmit = () => {
    if (selectedFighter) {
      onSubmit(selectedFighter, useConfidence && confidence ? confidence : undefined);
    }
  };

  const confidenceLevels = [
    { value: 1, label: 'Low Risk', color: '#4caf50' },
    { value: 2, label: 'Medium Risk', color: '#ff9800' },
    { value: 3, label: 'High Risk', color: '#f44336' },
  ];

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      statusBarTranslucent
    >
      <View style={styles.modalOverlay}>
        <TouchableOpacity 
          style={styles.modalBackdrop} 
          activeOpacity={1} 
          onPress={onClose}
        />
        <View style={styles.modalContent}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Make Your Prediction</Text>
            <TouchableOpacity onPress={onClose}>
              <Ionicons name="close" size={24} color="#999" />
            </TouchableOpacity>
          </View>

          <ScrollView 
            style={styles.modalScrollContent}
            contentContainerStyle={styles.modalScrollContentContainer}
            showsVerticalScrollIndicator={false}
            bounces={false}
          >
            <Text style={styles.fightTitle}>
              {fight.fighter1Name} vs {fight.fighter2Name}
            </Text>
            <Text style={styles.fightDetails}>
              {fight.weightClass || 'Catchweight'} • {fight.isMainEvent ? 'Main Event' : `Fight #${fight.fightOrder}`}
            </Text>

          {/* Fighter Selection */}
          <View style={styles.fighterSelection}>
            <TouchableOpacity
              style={[
                styles.fighterCard,
                selectedFighter === 'fighter1' && styles.fighterCardSelected,
              ]}
              onPress={() => setSelectedFighter('fighter1')}
            >
              <View style={styles.fighterAvatar}>
                <Text style={styles.fighterInitials}>
                  {fight.fighter1Name.split(' ').map(n => n[0]).join('')}
                </Text>
              </View>
              <Text style={styles.fighterName}>{fight.fighter1Name}</Text>
              {fight.fighter1Odds && (
                <>
                  <Text style={styles.fighterOdds}>
                    {fight.fighter1Odds > 0 ? '+' : ''}{fight.fighter1Odds}
                  </Text>
                  <Text style={styles.pointsPreview}>
                    {calculateOddsPoints(fight.fighter1Odds)} pts
                  </Text>
                </>
              )}
              {selectedFighter === 'fighter1' && (
                <View style={styles.selectedBadge}>
                  <Ionicons name="checkmark-circle" size={24} color="#4CAF50" />
                </View>
              )}
            </TouchableOpacity>

            <Text style={styles.vsText}>VS</Text>

            <TouchableOpacity
              style={[
                styles.fighterCard,
                selectedFighter === 'fighter2' && styles.fighterCardSelected,
              ]}
              onPress={() => setSelectedFighter('fighter2')}
            >
              <View style={styles.fighterAvatar}>
                <Text style={styles.fighterInitials}>
                  {fight.fighter2Name.split(' ').map(n => n[0]).join('')}
                </Text>
              </View>
              <Text style={styles.fighterName}>{fight.fighter2Name}</Text>
              {fight.fighter2Odds && (
                <>
                  <Text style={styles.fighterOdds}>
                    {fight.fighter2Odds > 0 ? '+' : ''}{fight.fighter2Odds}
                  </Text>
                  <Text style={styles.pointsPreview}>
                    {calculateOddsPoints(fight.fighter2Odds)} pts
                  </Text>
                </>
              )}
              {selectedFighter === 'fighter2' && (
                <View style={styles.selectedBadge}>
                  <Ionicons name="checkmark-circle" size={24} color="#4CAF50" />
                </View>
              )}
            </TouchableOpacity>
          </View>

          {/* Points Breakdown */}
          {selectedFighter && (
            <View style={styles.pointsBreakdown}>
              <Text style={styles.pointsBreakdownTitle}>Points Breakdown</Text>
              <View style={styles.pointsRow}>
                <Text style={styles.pointsLabel}>Base Points (from odds):</Text>
                <Text style={styles.pointsValue}>+{getBasePoints()}</Text>
              </View>
              {useConfidence && confidence && confidence > 0 && (
                <View style={styles.pointsRow}>
                  <Text style={styles.pointsLabel}>Confidence Bonus:</Text>
                  <Text style={styles.confidenceBonus}>+{getConfidencePoints()}</Text>
                </View>
              )}
              <View style={styles.pointsRowTotal}>
                <Text style={styles.pointsLabelTotal}>Total if Correct:</Text>
                <Text style={styles.pointsValueTotal}>+{getTotalPotentialPoints()}</Text>
              </View>
              {useConfidence && confidence && confidence > 0 && (
                <View style={styles.pointsRow}>
                  <Text style={styles.pointsLabelRisk}>Risk if Wrong:</Text>
                  <Text style={styles.pointsValueRisk}>-{getConfidencePoints()}</Text>
                </View>
              )}
            </View>
          )}

          {/* Confidence Toggle */}
          {selectedFighter && (
            <View style={styles.confidenceToggleSection}>
              <TouchableOpacity
                style={styles.confidenceToggle}
                onPress={() => {
                  setUseConfidence(!useConfidence);
                  if (!useConfidence) {
                    setConfidence(1);
                  } else {
                    setConfidence(null);
                  }
                }}
              >
                <View style={[
                  styles.toggleCircle,
                  useConfidence && styles.toggleCircleActive
                ]}>
                  {useConfidence && <Ionicons name="checkmark" size={16} color="#fff" />}
                </View>
                <Text style={styles.toggleLabel}>Add Confidence Multiplier (Optional)</Text>
              </TouchableOpacity>
              <Text style={styles.toggleDescription}>
                Gain bonus points if correct, but lose points if wrong
              </Text>
            </View>
          )}

          {/* Confidence Level Selection */}
          {selectedFighter && useConfidence && (
            <View style={styles.confidenceSection}>
              <Text style={styles.confidenceTitle}>Select Risk Level</Text>
              <View style={styles.confidenceLevels}>
                {confidenceLevels.map((level) => (
                  <TouchableOpacity
                    key={level.value}
                    style={[
                      styles.confidenceButton,
                      confidence === level.value && styles.confidenceButtonSelected,
                      { borderColor: level.color },
                      confidence === level.value && { backgroundColor: level.color + '20' },
                    ]}
                    onPress={() => setConfidence(level.value)}
                  >
                    <Text
                      style={[
                        styles.confidenceValue,
                        confidence === level.value && { color: level.color },
                      ]}
                    >
                      +{level.value * 5}
                    </Text>
                    <Text
                      style={[
                        styles.confidenceLabel,
                        confidence === level.value && { color: level.color },
                      ]}
                    >
                      {level.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          )}
          </ScrollView>
          {/* Submit Button */}
          <TouchableOpacity
            style={[
              styles.submitButton,
              ((!selectedFighter || (useConfidence && !confidence)) || isLoading) && styles.submitButtonDisabled,
            ]}
            onPress={handleSubmit}
            disabled={!selectedFighter || (useConfidence && !confidence) || isLoading}
            activeOpacity={0.8}
          >
            <View style={styles.submitButtonContent}>
              {isLoading ? (
                <ActivityIndicator size="small" color="#fff" style={styles.submitButtonIcon} />
              ) : (
                <Ionicons 
                  name={existingPrediction ? "refresh" : "checkmark-circle"} 
                  size={20} 
                  color="#fff" 
                  style={styles.submitButtonIcon}
                />
              )}
              <Text style={styles.submitButtonText}>
                {isLoading 
                  ? 'Saving...' 
                  : existingPrediction 
                    ? 'Update Prediction' 
                    : 'Save Prediction'
                }
              </Text>
            </View>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};

const PredictionsScreen: React.FC = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const route = useRoute();
  const navigation = useNavigation();
  const [refreshing, setRefreshing] = useState(false);
  const [selectedFight, setSelectedFight] = useState<{
    fight: Fight;
    event: UFCEvent;
  } | null>(null);
  const [showPredictionModal, setShowPredictionModal] = useState(false);

  // Handle navigation parameters for auto-opening prediction modal
  useFocusEffect(
    React.useCallback(() => {
      const params = route.params as any;
      if (params?.selectedFight && params?.selectedEvent && params?.openModal) {
        setSelectedFight({
          fight: params.selectedFight,
          event: params.selectedEvent,
        });
        setShowPredictionModal(true);
      }
    }, [route.params])
  );

  // Fetch upcoming events
  const { data: events, isLoading, refetch } = useQuery({
    queryKey: ['events', 'upcoming'],
    queryFn: () => eventsApi.getEvents({ status: 'upcoming' }),
  });

  // Fetch user predictions
  const { data: predictions } = useQuery({
    queryKey: ['predictions', user?.id],
    queryFn: () => predictionsApi.getUserPredictions(user!.id),
    enabled: !!user,
  });

  // Create/Update prediction mutation
  const predictionMutation = useMutation({
    mutationFn: (data: {
      fightId: string;
      prediction: 'fighter1' | 'fighter2';
      confidence?: number;
    }) => {
      const existingPrediction = predictions?.find(
          (        p: { fightId: string; }) => p.fightId === data.fightId
      );
      
      if (existingPrediction) {
        return predictionsApi.updatePrediction(existingPrediction.id, {
          prediction: data.prediction,
          confidence: data.confidence || 0, // Provide default value
        });
      }
      return predictionsApi.createPrediction({
        userId: user!.id,
        fightId: data.fightId,
        prediction: data.prediction,
        confidence: data.confidence || 0, // Provide default value
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['predictions'] });
      setShowPredictionModal(false);
      setSelectedFight(null);
      
      // Show success feedback
      Alert.alert(
        "Success! 🎉",
        "Your prediction has been saved successfully.",
        [{ text: "OK", style: "default" }]
      );
    },
    onError: (error) => {
      // Show error feedback
      Alert.alert(
        "Error",
        "Failed to save prediction. Please try again.",
        [{ text: "OK", style: "default" }]
      );
      console.error('Prediction save error:', error);
    },
  });

  const handleRefresh = async () => {
    setRefreshing(true);
    await refetch();
    await queryClient.invalidateQueries({ queryKey: ['predictions'] });
    setRefreshing(false);
  };

  const handlePredictionPress = (fight: Fight, event: UFCEvent) => {
    setSelectedFight({ fight, event });
    setShowPredictionModal(true);
  };

  const handlePredictionSubmit = (prediction: 'fighter1' | 'fighter2', confidence?: number) => {
    if (selectedFight && user) {
      predictionMutation.mutate({
        fightId: selectedFight.fight.id,
        prediction,
        confidence,
      });
    }
  };

  const handleModalClose = () => {
    setShowPredictionModal(false);
    setSelectedFight(null);
  };

  const getPredictionForFight = (fightId: string) => {
    return predictions?.find((p: { fightId: string; }) => p.fightId === fightId);
  };

  const getUpcomingFights = () => {
    const fights: Array<{ fight: Fight; event: UFCEvent }> = [];
    events?.forEach(event => {
      if (!event.isCompleted) {
        event.fights.forEach(fight => {
          if (!fight.isCompleted) {
            fights.push({ fight, event });
          }
        });
      }
    });
    return fights.sort((a, b) => 
      new Date(a.event.date).getTime() - new Date(b.event.date).getTime()
    );
  };

  const formatEventDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#FF6B35" />
      </View>
    );
  }

  const upcomingFights = getUpcomingFights();

  return (
    <ScrollView
      style={styles.container}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={handleRefresh}
          tintColor="#FF6B35"
        />
      }
    >
      {/* Stats Summary */}
      <View style={styles.statsCard}>
        <Text style={styles.statsTitle}>Your Prediction Stats</Text>
        <View style={styles.statsRow}>
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{user?.totalPicks || 0}</Text>
            <Text style={styles.statLabel}>Total Picks</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{user?.correctPicks || 0}</Text>
            <Text style={styles.statLabel}>Correct</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={styles.statValue}>
              {user?.winPercentage?.toFixed(1) || '0'}%
            </Text>
            <Text style={styles.statLabel}>Win Rate</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{user?.totalPoints || 0}</Text>
            <Text style={styles.statLabel}>Points</Text>
          </View>
        </View>
      </View>

      {/* Upcoming Fights */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Upcoming Fights</Text>
        {upcomingFights.length === 0 ? (
          <Text style={styles.emptyText}>No upcoming fights available</Text>
        ) : (
          upcomingFights.map(({ fight, event }) => {
            const prediction = getPredictionForFight(fight.id);
            const fighterPredicted = prediction?.prediction === 'fighter1' 
              ? fight.fighter1Name 
              : prediction?.prediction === 'fighter2'
              ? fight.fighter2Name
              : null;
              
            return (
              <TouchableOpacity
                key={fight.id}
                style={styles.fightCard}
                onPress={() => handlePredictionPress(fight, event)}
              >
                <View style={styles.fightHeader}>
                  <Text style={styles.eventName}>{event.name}</Text>
                  <Text style={styles.eventDate}>{formatEventDate(event.date)}</Text>
                </View>
                
                <View style={styles.fightInfo}>
                  <View style={styles.fighterInfo}>
                    <Text style={[
                      styles.fighterName,
                      prediction?.prediction === 'fighter1' && styles.predictedFighter
                    ]}>
                      {fight.fighter1Name}
                    </Text>
                  </View>
                  
                  <Text style={styles.vs}>VS</Text>
                  
                  <View style={styles.fighterInfo}>
                    <Text style={[
                      styles.fighterName,
                      prediction?.prediction === 'fighter2' && styles.predictedFighter
                    ]}>
                      {fight.fighter2Name}
                    </Text>
                  </View>
                </View>

                {prediction && (
                  <View style={styles.predictionBadge}>
                    <Ionicons name="checkmark-circle" size={16} color="#4CAF50" />
                    <Text style={styles.predictionText}>
                      {fighterPredicted}
                     {/* {prediction.confidence && prediction.confidence > 0 && ` • Risk Level: ${prediction.confidence}`}*/}
                    </Text>
                  </View>
                )}

                <Text style={styles.weightClass}>
                  {fight.weightClass || 'Catchweight'} • {fight.isMainEvent ? 'Main Event' : `#${fight.fightOrder}`}
                </Text>
              </TouchableOpacity>
            );
          })
        )}
      </View>

      {/* Prediction Modal */}
      <PredictionModal
        visible={showPredictionModal}
        fight={selectedFight?.fight || null}
        event={selectedFight?.event || null}
        onClose={handleModalClose}
        onSubmit={handlePredictionSubmit}
        isLoading={predictionMutation.isPending}
        existingPrediction={
          selectedFight ? getPredictionForFight(selectedFight.fight.id) : null
        }
      />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1a1a1a',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#1a1a1a',
  },
  statsCard: {
    backgroundColor: '#2a2a2a',
    margin: 16,
    padding: 20,
    borderRadius: 12,
  },
  statsTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 16,
    textAlign: 'center',
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  statItem: {
    alignItems: 'center',
  },
  statValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#FF6B35',
  },
  statLabel: {
    fontSize: 12,
    color: '#999',
    marginTop: 4,
  },
  section: {
    padding: 16,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 16,
  },
  emptyText: {
    color: '#666',
    textAlign: 'center',
    paddingVertical: 32,
  },
  fightCard: {
    backgroundColor: '#2a2a2a',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  fightHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  eventName: {
    fontSize: 14,
    color: '#FF6B35',
    flex: 1,
  },
  eventDate: {
    fontSize: 12,
    color: '#666',
  },
  fightInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  fighterInfo: {
    flex: 1,
  },
  fighterName: {
    fontSize: 16,
    color: '#fff',
    textAlign: 'center',
  },
  predictedFighter: {
    color: '#4CAF50',
    fontWeight: 'bold',
  },
  vs: {
    fontSize: 14,
    color: '#666',
    marginHorizontal: 12,
  },
  weightClass: {
    fontSize: 12,
    color: '#999',
    textAlign: 'center',
    marginTop: 4,
  },
  predictionBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(76, 175, 80, 0.1)',
    borderRadius: 16,
    paddingVertical: 4,
    paddingHorizontal: 12,
    marginTop: 8,
  },
  predictionText: {
    fontSize: 12,
    color: '#4CAF50',
    marginLeft: 4,
  },
  // Modal Styles
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  modalContent: {
    backgroundColor: '#2a2a2a',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '85%',
    display: 'flex',
    flexDirection: 'column',
  },
  modalScrollContent: {
    flex: 1,
    paddingHorizontal: 24,
  },
  modalScrollContentContainer: {
    paddingBottom: 20,
  },
  submitButtonContainer: {
    paddingHorizontal: 24,
    paddingTop: 16,
    paddingBottom: 24,
    borderTopWidth: 1,
    borderTopColor: '#333',
    backgroundColor: '#2a2a2a',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
    paddingHorizontal: 24,
    paddingTop: 24,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
  },
  fightTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#fff',
    textAlign: 'center',
    marginBottom: 4,
  },
  fightDetails: {
    fontSize: 14,
    color: '#999',
    textAlign: 'center',
    marginBottom: 24,
  },
  fighterSelection: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  fighterCard: {
    flex: 1,
    backgroundColor: '#1a1a1a',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  fighterCardSelected: {
    borderColor: '#4CAF50',
    backgroundColor: 'rgba(76, 175, 80, 0.1)',
  },
  fighterAvatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#FF6B35',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  fighterInitials: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
  },
  fighterOdds: {
    fontSize: 12,
    color: '#666',
    marginTop: 4,
  },
  pointsPreview: {
    fontSize: 10,
    color: '#FF6B35',
    fontWeight: '600',
    marginTop: 2,
  },
  selectedBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
  },
  vsText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#666',
    marginHorizontal: 12,
  },
  pointsBreakdown: {
    backgroundColor: '#1a1a1a',
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
  },
  pointsBreakdownTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
    marginBottom: 12,
    textAlign: 'center',
  },
  pointsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  pointsRowTotal: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#333',
  },
  pointsLabel: {
    fontSize: 14,
    color: '#999',
  },
  pointsLabelTotal: {
    fontSize: 14,
    color: '#fff',
    fontWeight: '600',
  },
  pointsLabelRisk: {
    fontSize: 14,
    color: '#f44336',
  },
  pointsValue: {
    fontSize: 14,
    color: '#4CAF50',
    fontWeight: '600',
  },
  pointsValueTotal: {
    fontSize: 16,
    color: '#4CAF50',
    fontWeight: 'bold',
  },
  pointsValueRisk: {
    fontSize: 14,
    color: '#f44336',
    fontWeight: '600',
  },
  confidenceBonus: {
    fontSize: 14,
    color: '#FF6B35',
    fontWeight: '600',
  },
  confidenceToggleSection: {
    marginBottom: 20,
  },
  confidenceToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  toggleCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#666',
    marginRight: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  toggleCircleActive: {
    borderColor: '#4CAF50',
    backgroundColor: '#4CAF50',
  },
  toggleLabel: {
    fontSize: 16,
    color: '#fff',
    fontWeight: '500',
  },
  toggleDescription: {
    fontSize: 12,
    color: '#999',
    marginLeft: 36,
  },
  confidenceSection: {
    marginBottom: 24,
  },
  confidenceTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
    marginBottom: 12,
    textAlign: 'center',
  },
  confidenceLevels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  confidenceButton: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 12,
    marginHorizontal: 4,
    borderRadius: 8,
    borderWidth: 2,
  },
  confidenceButtonSelected: {
    borderWidth: 2,
  },
  confidenceValue: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#999',
  },
  confidenceLabel: {
    fontSize: 10,
    color: '#666',
    marginTop: 4,
  },
  submitButton: {
    backgroundColor: '#FF6B35',
    borderRadius: 12,
    paddingVertical: 16,
    paddingHorizontal: 24,
    alignItems: 'center',
    elevation: 3,
    shadowColor: '#FF6B35',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
  },
  submitButtonDisabled: {
    backgroundColor: '#666',
    opacity: 0.5,
    elevation: 0,
    shadowOpacity: 0,
  },
  submitButtonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitButtonIcon: {
    marginRight: 8,
  },
  submitButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
});

export default PredictionsScreen;