// mobile/src/screens/EventsScreen.tsx
import React, { useState } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  Image,
  Dimensions,
  StatusBar,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { useQuery } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import { eventsApi } from '../services/eventsApi';
import type { UFCEvent } from '../types';
import type { EventsStackParamList } from '../../App';

type NavigationProp = StackNavigationProp<EventsStackParamList, 'EventsList'>;

const { width } = Dimensions.get('window');

const EventCard: React.FC<{ event: UFCEvent; onPress: () => void }> = ({ event, onPress }) => {
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const isToday = date.toDateString() === now.toDateString();
    const isThisWeek = (date.getTime() - now.getTime()) / (1000 * 60 * 60 * 24) <= 7;
    
    if (isToday) {
      return 'Today';
    }
    
    if (isThisWeek) {
      return date.toLocaleDateString('en-US', {
        weekday: 'long',
        month: 'short',
        day: 'numeric',
      });
    }
    
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  const formatTime = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    });
  };

  const getMainEvent = () => {
    const mainEvent = event.fights.find(fight => fight.isMainEvent);
    if (mainEvent) {
      return `${mainEvent.fighter1Name} vs ${mainEvent.fighter2Name}`;
    }
    return event.fights.length > 0 
      ? `${event.fights[0].fighter1Name} vs ${event.fights[0].fighter2Name}`
      : 'No fights scheduled';
  };

  const getDaysUntil = () => {
    const eventDate = new Date(event.date);
    const now = new Date();
    const diffTime = eventDate.getTime() - now.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays === 0) return 'Today';
    if (diffDays === 1) return 'Tomorrow';
    if (diffDays > 1) return `${diffDays} days`;
    return 'Past';
  };

  return (
    <TouchableOpacity 
      style={styles.eventCard} 
      onPress={onPress} 
      activeOpacity={0.95}
    >
      {/* Card Background */}
      <View style={styles.cardBackground}>
        {/* Event Poster Section */}
        <View style={styles.posterSection}>
          {event.poster ? (
            <Image source={{ uri: event.poster }} style={styles.eventPoster} />
          ) : (
            <View style={styles.placeholderPoster}>
              <Ionicons name="calendar" size={40} color="#fff" />
            </View>
          )}
          
          {/* Status Badge */}
          <View style={styles.statusBadge}>
            <View style={[
              styles.statusContainer,
              event.isCompleted ? styles.completedStatus : styles.upcomingStatus
            ]}>
              <Text style={styles.statusText}>
                {event.isCompleted ? 'Completed' : getDaysUntil()}
              </Text>
            </View>
          </View>
        </View>

        {/* Event Information */}
        <View style={styles.eventInfo}>
          {/* Date and Time */}
          <View style={styles.dateTimeContainer}>
            <View style={styles.dateRow}>
              <Ionicons name="calendar-outline" size={14} color="#FF6B35" />
              <Text style={styles.eventDate}>{formatDate(event.date)}</Text>
            </View>
            <View style={styles.timeRow}>
              <Ionicons name="time-outline" size={14} color="#999" />
              <Text style={styles.eventTime}>{formatTime(event.date)}</Text>
            </View>
          </View>

          {/* Event Name */}
          <Text style={styles.eventName} numberOfLines={2}>
            {event.name}
          </Text>

          {/* Location */}
          <View style={styles.locationRow}>
            <Ionicons name="location-outline" size={14} color="#666" />
            <Text style={styles.eventLocation} numberOfLines={1}>
              {event.location}
            </Text>
          </View>

          {/* Main Event */}
          <View style={styles.mainEventContainer}>
            <View style={styles.mainEventHeader}>
              <Ionicons name="trophy" size={16} color="#FFD700" />
              <Text style={styles.mainEventLabel}>Main Event</Text>
            </View>
            <Text style={styles.mainEvent} numberOfLines={2}>
              {getMainEvent()}
            </Text>
          </View>

          {/* Fight Stats */}
          <View style={styles.fightStats}>
            <View style={styles.statItem}>
              <Ionicons name="people-outline" size={16} color="#FF6B35" />
              <Text style={styles.statText}>{event._count.fights} fights</Text>
            </View>
            
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );
};

const EventsScreen: React.FC = () => {
  const navigation = useNavigation<NavigationProp>();
  const [refreshing, setRefreshing] = useState(false);

  // Fetch upcoming events only
  const { data: events, isLoading, error, refetch } = useQuery({
    queryKey: ['events', 'upcoming'],
    queryFn: async () => {
      console.log('Fetching upcoming events');
      return eventsApi.getEvents({ status: 'upcoming' });
    },
    staleTime: 5 * 60 * 1000, // 5 minutes
  });

  const handleRefresh = async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  };

  const handleEventPress = (eventId: string) => {
    navigation.navigate('EventDetails', { eventId });
  };

  const renderEventItem = ({ item }: { item: UFCEvent }) => (
    <EventCard event={item} onPress={() => handleEventPress(item.id)} />
  );

  // Loading state
  if (isLoading && !refreshing) {
    return (
      <View style={[styles.container, styles.darkBackground]}>
        <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />
        <View style={styles.loadingContainer}>
          <View style={styles.loadingContent}>
            <ActivityIndicator size="large" color="#FF6B35" />
            <Text style={styles.loadingText}>Loading upcoming events...</Text>
            <Text style={styles.loadingSubtext}>Getting the latest fight cards</Text>
          </View>
        </View>
      </View>
    );
  }

  // Error state
  if (error) {
    return (
      <View style={[styles.container, styles.darkBackground]}>
        <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />
        <View style={styles.errorContainer}>
          <View style={styles.errorContent}>
            <Ionicons name="alert-circle" size={64} color="#FF6B35" />
            <Text style={styles.errorTitle}>Oops! Something went wrong</Text>
            <Text style={styles.errorText}>Failed to load upcoming events</Text>
            <TouchableOpacity style={styles.retryButton} onPress={() => refetch()}>
              <View style={styles.retryButtonBackground}>
                <Text style={styles.retryText}>Try Again</Text>
              </View>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.container, styles.darkBackground]}>
      <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />
      
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerBackground}>
          <View style={styles.headerContent}>
            <View>
              <Text style={styles.headerTitle}>Upcoming Events</Text>
              <Text style={styles.headerSubtitle}>
                {events?.length || 0} event{events?.length !== 1 ? 's' : ''} scheduled
              </Text>
            </View>
            <View style={styles.headerIcon}>
              <Ionicons name="calendar" size={28} color="#FF6B35" />
            </View>
          </View>
        </View>
      </View>

      {/* Events List */}
      <FlatList
        data={events || []}
        renderItem={renderEventItem}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor="#FF6B35"
            colors={['#FF6B35']}
          />
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <View style={styles.emptyContent}>
              <View style={styles.emptyIconContainer}>
                <Ionicons name="calendar-outline" size={64} color="#666" />
              </View>
              <Text style={styles.emptyTitle}>No Events Scheduled</Text>
              <Text style={styles.emptyText}>
                Check back soon for upcoming UFC events
              </Text>
            </View>
          </View>
        }
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  darkBackground: {
    backgroundColor: '#1a1a1a',
  },
  header: {
    paddingTop: StatusBar.currentHeight || 44,
    marginBottom: 8,
  },
  headerBackground: {
    backgroundColor: 'rgba(255, 107, 53, 0.05)',
    paddingHorizontal: 20,
    paddingVertical: 20,
  },
  headerContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#999',
  },
  headerIcon: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: 'rgba(255, 107, 53, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 20,
  },
  eventCard: {
    marginBottom: 20,
    borderRadius: 16,
    overflow: 'hidden',
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  cardBackground: {
    backgroundColor: '#2a2a2a',
    flexDirection: 'row',
    padding: 16,
  },
  posterSection: {
    position: 'relative',
    marginRight: 16,
  },
  eventPoster: {
    width: 100,
    height: 140,
    borderRadius: 12,
    backgroundColor: '#333',
  },
  placeholderPoster: {
    width: 100,
    height: 140,
    borderRadius: 12,
    backgroundColor: '#FF6B35',
    justifyContent: 'center',
    alignItems: 'center',
  },
  statusBadge: {
    position: 'absolute',
    top: -8,
    right: -8,
    borderRadius: 12,
    overflow: 'hidden',
  },
  statusContainer: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  upcomingStatus: {
    backgroundColor: '#FF6B35',
  },
  completedStatus: {
    backgroundColor: '#4CAF50',
  },
  statusText: {
    fontSize: 10,
    fontWeight: 'bold',
    color: '#fff',
  },
  eventInfo: {
    flex: 1,
    justifyContent: 'space-between',
  },
  dateTimeContainer: {
    marginBottom: 8,
  },
  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  timeRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  eventDate: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FF6B35',
    marginLeft: 6,
  },
  eventTime: {
    fontSize: 12,
    color: '#999',
    marginLeft: 6,
  },
  eventName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 8,
    lineHeight: 22,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  eventLocation: {
    fontSize: 13,
    color: '#999',
    marginLeft: 6,
    flex: 1,
  },
  mainEventContainer: {
    backgroundColor: 'rgba(255, 215, 0, 0.1)',
    borderRadius: 8,
    padding: 10,
    marginBottom: 12,
    borderLeftWidth: 3,
    borderLeftColor: '#FFD700',
  },
  mainEventHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  mainEventLabel: {
    fontSize: 10,
    fontWeight: 'bold',
    color: '#FFD700',
    marginLeft: 4,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  mainEvent: {
    fontSize: 14,
    fontWeight: '600',
    color: '#fff',
    lineHeight: 18,
  },
  fightStats: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  statItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statText: {
    fontSize: 12,
    color: '#999',
    marginLeft: 4,
    fontWeight: '500',
  },
  viewButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 107, 53, 0.1)',
  },
  viewButtonText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#FF6B35',
    marginRight: 4,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  loadingContent: {
    alignItems: 'center',
  },
  loadingText: {
    color: '#fff',
    marginTop: 16,
    fontSize: 18,
    fontWeight: '600',
  },
  loadingSubtext: {
    color: '#999',
    marginTop: 8,
    fontSize: 14,
    textAlign: 'center',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  errorContent: {
    alignItems: 'center',
  },
  errorTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
    marginTop: 20,
    marginBottom: 8,
    textAlign: 'center',
  },
  errorText: {
    color: '#999',
    fontSize: 16,
    marginBottom: 32,
    textAlign: 'center',
  },
  retryButton: {
    borderRadius: 12,
    overflow: 'hidden',
  },
  retryButtonBackground: {
    backgroundColor: '#FF6B35',
    paddingHorizontal: 32,
    paddingVertical: 14,
    borderRadius: 12,
  },
  retryText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 80,
  },
  emptyContent: {
    alignItems: 'center',
  },
  emptyIconContainer: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: 'rgba(255, 107, 53, 0.05)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 24,
  },
  emptyTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 8,
  },
  emptyText: {
    color: '#666',
    fontSize: 16,
    textAlign: 'center',
    lineHeight: 22,
  },
});

export default EventsScreen;