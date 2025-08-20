// mobile/src/screens/EventDetailsScreen.tsx
import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  ActivityIndicator,
  TextStyle,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { useRoute, useNavigation } from '@react-navigation/native';
import type { StackNavigationProp } from '@react-navigation/stack';
import type { RouteProp } from '@react-navigation/native';
import { eventsApi } from '../services/eventsApi';
import { predictionsApi } from '../services/predictionApi';
import { useAuth } from '../context/AuthContext';
import type { UFCEvent, Fight, Prediction } from '../types';
import type { EventsStackParamList } from '../../App';

// Navigation types
type EventDetailsScreenRouteProp = RouteProp<EventsStackParamList, 'EventDetails'>;
type EventDetailsScreenNavigationProp = StackNavigationProp<EventsStackParamList, 'EventDetails'>;

// Fight Card Component
const FightCard: React.FC<{
  fight: Fight;
  event: UFCEvent;
  onPress?: () => void;
  onPredictPress?: () => void;
  hasPrediction?: boolean;
}> = ({ fight, event, onPress, onPredictPress, hasPrediction = false }) => {
  const getOddsDisplay = (odds?: number) => {
    if (!odds) return '';
    return odds > 0 ? `+${odds}` : `${odds}`;
  };

  const getResultIcon = () => {
    if (!fight.isCompleted) return null;
    
    if (fight.result === 'fighter1') return '👑';
    if (fight.result === 'fighter2') return '👑';
    if (fight.result === 'draw') return '🤝';
    return '❓';
  };

  const getWinnerStyle = (fighter: 'fighter1' | 'fighter2'): TextStyle => {
    if (!fight.isCompleted) return {};
    if (fight.result === fighter) {
      return { fontWeight: 'bold' as const, color: '#4CAF50' };
    }
    return { opacity: 0.6 };
  };

  return (
    <TouchableOpacity
      style={[
        styles.fightCard,
        fight.isMainEvent && styles.mainEventCard,
        fight.isCompleted && styles.completedCard
      ]}
      onPress={onPress}
      activeOpacity={0.7}
    >
      {/* Main Event Badge */}
      {fight.isMainEvent && (
        <View style={styles.mainEventBadge}>
          <Text style={styles.mainEventText}>MAIN EVENT</Text>
        </View>
      )}

      {/* Weight Class */}
      {fight.weightClass && (
        <Text style={styles.weightClass}>{fight.weightClass}</Text>
      )}

      {/* Fighters */}
      <View style={styles.fightMatchup}>
        {/* Fighter 1 */}
        <View style={styles.fighter}>
          <Text style={[styles.fighterName, getWinnerStyle('fighter1')]}>
            {fight.fighter1Name}
          </Text>
          {fight.fighter1Odds && (
            <Text style={styles.odds}>
              {getOddsDisplay(fight.fighter1Odds)}
            </Text>
          )}
        </View>

        {/* VS or Result */}
        <View style={styles.vsSection}>
          {fight.isCompleted ? (
            <View style={styles.resultSection}>
              <Text style={styles.resultIcon}>{getResultIcon()}</Text>
              {fight.method && (
                <Text style={styles.method}>{fight.method}</Text>
              )}
              {fight.round && fight.time && (
                <Text style={styles.roundTime}>
                  R{fight.round} {fight.time}
                </Text>
              )}
            </View>
          ) : (
            <Text style={styles.vsText}>VS</Text>
          )}
        </View>

        {/* Fighter 2 */}
        <View style={styles.fighter}>
          <Text style={[styles.fighterName, getWinnerStyle('fighter2')]}>
            {fight.fighter2Name}
          </Text>
          {fight.fighter2Odds && (
            <Text style={styles.odds}>
              {getOddsDisplay(fight.fighter2Odds)}
            </Text>
          )}
        </View>
      </View>

      {/* Status Indicator */}
      <View style={styles.fightFooter}>
        <View style={[
          styles.statusIndicator,
          fight.isCompleted ? styles.completedIndicator : styles.upcomingIndicator
        ]}>
          <Text style={[
            styles.statusText,
            fight.isCompleted ? styles.completedText : styles.upcomingText
          ]}>
            {fight.isCompleted ? 'Completed' : 'Upcoming'}
          </Text>
        </View>

        {!fight.isCompleted && (
          <TouchableOpacity 
            style={[
              styles.predictButton,
              hasPrediction && styles.predictButtonWithPrediction
            ]}
            onPress={(e) => {
              e.stopPropagation(); // Prevent triggering the card's onPress
              onPredictPress?.();
            }}
          >
            <Ionicons 
              name={hasPrediction ? "checkmark-circle" : "trophy-outline"} 
              size={16} 
              color={hasPrediction ? "#2196F3" : "#FF6B35"} 
            />
            <Text style={[
              styles.predictButtonText,
              hasPrediction && styles.predictButtonTextWithPrediction
            ]}>
              {hasPrediction ? "Prediction" : "Predict"}
            </Text>
          </TouchableOpacity>
        )}
      </View>
    </TouchableOpacity>
  );
};

// Main Event Details Screen
const EventDetailsScreen: React.FC = () => {
  const route = useRoute<EventDetailsScreenRouteProp>();
  const navigation = useNavigation<any>(); // Using any for tab navigation
  const { user } = useAuth();
  const { eventId } = route.params;

  // Fetch event details
  const {
    data: event,
    isLoading,
    error,
    refetch
  } = useQuery({
    queryKey: ['event', eventId],
    queryFn: () => eventsApi.getEventById(eventId),
    retry: 2,
  });

  // Fetch user predictions
  const { data: predictions } = useQuery({
    queryKey: ['predictions', user?.id],
    queryFn: () => predictionsApi.getUserPredictions(user!.id),
    enabled: !!user,
  });

  const handleFightPress = (fight: Fight) => {
    // Navigate to fight details or other action for the card press
    console.log('Fight card pressed:', fight.fighter1Name, 'vs', fight.fighter2Name);
  };

  const handlePredictPress = (fight: Fight, event: UFCEvent) => {
    // Navigate to the predictions tab and pass the fight and event data
    navigation.navigate('Predictions', {
      screen: 'PredictionsMain', // Adjust this based on your actual screen name
      params: {
        selectedFight: fight,
        selectedEvent: event,
        openModal: true,
      },
    });
  };

  const getPredictionForFight = (fightId: string): Prediction | undefined => {
    return predictions?.find((p: { fightId: string; }) => p.fightId === fightId);
  };

  const formatEventDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const isUpcoming = date > now;
    
    const formatted = date.toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
    
    const time = date.toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    });
    
    return { formatted, time, isUpcoming };
  };

  // Loading state
  if (isLoading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#FF6B35" />
        <Text style={styles.loadingText}>Loading event details...</Text>
      </View>
    );
  }

  // Error state
  if (error || !event) {
    return (
      <View style={styles.centerContainer}>
        <Ionicons name="alert-circle-outline" size={64} color="#f44336" />
        <Text style={styles.errorTitle}>Failed to Load Event</Text>
        <Text style={styles.errorMessage}>
          {error instanceof Error ? error.message : 'Event not found'}
        </Text>
        <TouchableOpacity style={styles.retryButton} onPress={() => refetch()}>
          <Text style={styles.retryButtonText}>Retry</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const { formatted: dateFormatted, time, isUpcoming } = formatEventDate(event.date);
  const sortedFights = [...event.fights].sort((a, b) => a.fightOrder - b.fightOrder);
  const mainEvent = sortedFights.find(fight => fight.isMainEvent);
  const otherFights = sortedFights.filter(fight => !fight.isMainEvent);

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      {/* Event Header */}
      <View style={styles.header}>
        {event.poster ? (
          <Image source={{ uri: event.poster }} style={styles.eventPoster} />
        ) : (
          <View style={styles.placeholderPoster}>
            <Ionicons name="calendar" size={60} color="#666" />
          </View>
        )}
        
        <View style={styles.eventInfo}>
          <Text style={styles.eventName}>{event.name}</Text>
          
          <View style={styles.eventDetails}>
            <View style={styles.detailRow}>
              <Ionicons name="calendar-outline" size={18} color="#FF6B35" />
              <Text style={styles.detailText}>{dateFormatted}</Text>
            </View>
            
            <View style={styles.detailRow}>
              <Ionicons name="time-outline" size={18} color="#FF6B35" />
              <Text style={styles.detailText}>{time}</Text>
            </View>
            
            <View style={styles.detailRow}>
              <Ionicons name="location-outline" size={18} color="#FF6B35" />
              <Text style={styles.detailText}>{event.location}</Text>
            </View>
          </View>

          <View style={[
            styles.eventStatusBadge,
            isUpcoming ? styles.upcomingEventBadge : styles.completedEventBadge
          ]}>
            <Text style={[
              styles.eventStatusText,
              isUpcoming ? styles.upcomingEventText : styles.completedEventText
            ]}>
              {isUpcoming ? 'Upcoming Event' : 'Event Completed'}
            </Text>
          </View>
        </View>
      </View>

      {/* Fight Cards */}
      <View style={styles.fightsSection}>
        <Text style={styles.sectionTitle}>
          Fight Card ({event.fights.length} fights)
        </Text>

        {/* Main Event */}
        {mainEvent && (
          <View style={styles.mainEventSection}>
            <FightCard 
              fight={mainEvent}
              event={event}
              onPress={() => handleFightPress(mainEvent)}
              onPredictPress={() => handlePredictPress(mainEvent, event)}
              hasPrediction={!!getPredictionForFight(mainEvent.id)}
            />
          </View>
        )}

        {/* Other Fights */}
        {otherFights.length > 0 && (
          <View style={styles.otherFightsSection}>
            {otherFights.map((fight) => (
              <FightCard
                key={fight.id}
                fight={fight}
                event={event}
                onPress={() => handleFightPress(fight)}
                onPredictPress={() => handlePredictPress(fight, event)}
                hasPrediction={!!getPredictionForFight(fight.id)}
              />
            ))}
          </View>
        )}

        {event.fights.length === 0 && (
          <View style={styles.noFightsContainer}>
            <Ionicons name="trophy-outline" size={48} color="#666" />
            <Text style={styles.noFightsText}>No fights announced yet</Text>
          </View>
        )}
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1a1a1a',
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#1a1a1a',
    paddingHorizontal: 20,
  },
  header: {
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#333',
  },
  eventPoster: {
    width: '100%',
    height: 200,
    borderRadius: 12,
    marginBottom: 16,
  },
  placeholderPoster: {
    width: '100%',
    height: 200,
    backgroundColor: '#333',
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  eventInfo: {
    alignItems: 'center',
  },
  eventName: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
    textAlign: 'center',
    marginBottom: 16,
  },
  eventDetails: {
    alignItems: 'center',
    marginBottom: 16,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  detailText: {
    fontSize: 16,
    color: '#fff',
    marginLeft: 8,
  },
  eventStatusBadge: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
  upcomingEventBadge: {
    backgroundColor: 'rgba(76, 175, 80, 0.2)',
  },
  completedEventBadge: {
    backgroundColor: 'rgba(158, 158, 158, 0.2)',
  },
  eventStatusText: {
    fontSize: 14,
    fontWeight: '600',
  },
  upcomingEventText: {
    color: '#4CAF50',
  },
  completedEventText: {
    color: '#9E9E9E',
  },
  fightsSection: {
    padding: 20,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 16,
  },
  mainEventSection: {
    marginBottom: 24,
  },
  otherFightsSection: {
    // Additional styling if needed
  },
  fightCard: {
    backgroundColor: '#2a2a2a',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#333',
  },
  mainEventCard: {
    borderColor: '#FF6B35',
    borderWidth: 2,
  },
  completedCard: {
    backgroundColor: '#252525',
  },
  mainEventBadge: {
    backgroundColor: '#FF6B35',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    alignSelf: 'flex-start',
    marginBottom: 8,
  },
  mainEventText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: 'bold',
  },
  weightClass: {
    fontSize: 12,
    color: '#999',
    marginBottom: 12,
    textAlign: 'center',
  },
  fightMatchup: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  fighter: {
    flex: 1,
    alignItems: 'center',
  },
  fighterName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
    textAlign: 'center',
    marginBottom: 4,
  },
  odds: {
    fontSize: 12,
    color: '#FF6B35',
    fontWeight: '500',
  },
  vsSection: {
    marginHorizontal: 16,
    alignItems: 'center',
  },
  vsText: {
    fontSize: 14,
    color: '#666',
    fontWeight: 'bold',
  },
  resultSection: {
    alignItems: 'center',
  },
  resultIcon: {
    fontSize: 20,
    marginBottom: 4,
  },
  method: {
    fontSize: 12,
    color: '#4CAF50',
    fontWeight: '600',
    marginBottom: 2,
  },
  roundTime: {
    fontSize: 10,
    color: '#999',
  },
  fightFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  statusIndicator: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  upcomingIndicator: {
    backgroundColor: 'rgba(76, 175, 80, 0.2)',
  },
  completedIndicator: {
    backgroundColor: 'rgba(158, 158, 158, 0.2)',
  },
  statusText: {
    fontSize: 12,
    fontWeight: '500',
  },
  upcomingText: {
    color: '#4CAF50',
  },
  completedText: {
    color: '#9E9E9E',
  },
  predictButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 107, 53, 0.1)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#FF6B35',
  },
  predictButtonWithPrediction: {
    backgroundColor: 'rgba(33, 150, 243, 0.1)',
    borderColor: '#2196F3',
  },
  predictButtonText: {
    color: '#FF6B35',
    fontSize: 12,
    fontWeight: '600',
    marginLeft: 4,
  },
  predictButtonTextWithPrediction: {
    color: '#2196F3',
  },
  noFightsContainer: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  noFightsText: {
    color: '#666',
    fontSize: 16,
    marginTop: 12,
  },
  loadingText: {
    color: '#999',
    marginTop: 16,
    fontSize: 16,
  },
  errorTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#f44336',
    marginTop: 16,
    marginBottom: 8,
  },
  errorMessage: {
    fontSize: 16,
    color: '#999',
    textAlign: 'center',
    marginBottom: 24,
  },
  retryButton: {
    backgroundColor: '#FF6B35',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  retryButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});

export default EventDetailsScreen;