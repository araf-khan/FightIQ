// mobile/src/screens/RankingsScreen.tsx
import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  TextInput,
  Alert,
  StatusBar,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../context/AuthContext';
import { leaderboardApi } from '../services/leaderboardApi';
import { getRankIcon, getRankColor, getLeaderboardTier, formatRank } from '../services/leaderboardApi';
import type { LeaderboardUser } from '../types';
// import { mockLeaderboardApi as leaderboardApi } from '../services/__mocks__/mockApi';
// import { mockFriendsApi as friendsApi } from '../services/__mocks__/mockApi';

type TabType = 'global' | 'friends';

interface UserRankCardProps {
  user: LeaderboardUser;
  rank: number;
  currentUserId: string;
  showAddFriend?: boolean;
  onAddFriend?: (userId: string) => void;
  isCurrentUser?: boolean;
}

const UserRankCard: React.FC<UserRankCardProps> = ({
  user,
  rank,
  currentUserId,
  showAddFriend = false,
  onAddFriend,
  isCurrentUser = false,
}) => {
  const rankInfo = {
    icon: getRankIcon(rank),
    color: getRankColor(rank),
  };

  return (
    <View style={[
      styles.userCard,
      isCurrentUser && styles.currentUserCard
    ]}>
      {/* Rank Position */}
      <View style={styles.rankSection}>
        <Text style={[styles.rankEmoji, { color: rankInfo.color }]}>
          {rankInfo.icon}
        </Text>
        <Text style={[styles.rankText, { color: rankInfo.color }]}>
          {formatRank(rank)}
        </Text>
      </View>

      {/* User Avatar */}
      <View style={styles.avatarSection}>
        <View style={[styles.avatar, isCurrentUser && styles.currentUserAvatar]}>
          {user.avatar ? (
            <Text style={styles.avatarText}>🖼️</Text>
          ) : (
            <Text style={styles.avatarText}>
              {user.username.substring(0, 2).toUpperCase()}
            </Text>
          )}
        </View>
        {isCurrentUser && (
          <View style={styles.youBadge}>
            <Text style={styles.youBadgeText}>YOU</Text>
          </View>
        )}
      </View>

      {/* User Info */}
      <View style={styles.userInfo}>
        <Text style={[styles.username, isCurrentUser && styles.currentUserText]}>
          {user.username}
        </Text>
        <View style={styles.statsRow}>
          <View style={styles.stat}>
            <Text style={styles.statValue}>{user.totalPoints}</Text>
            <Text style={styles.statLabel}>Points</Text>
          </View>
          <View style={styles.stat}>
            <Text style={styles.statValue}>{user.winPercentage?.toFixed(1)}%</Text>
            <Text style={styles.statLabel}>Win Rate</Text>
          </View>
          <View style={styles.stat}>
            <Text style={styles.statValue}>{user.totalPicks}</Text>
            <Text style={styles.statLabel}>Picks</Text>
          </View>
        </View>
      </View>

      {/* Action Button */}
      {showAddFriend && !isCurrentUser && (
        <TouchableOpacity
          style={styles.addFriendButton}
          onPress={() => onAddFriend?.(user.id)}
        >
          <Ionicons name="person-add" size={20} color="#FF6B35" />
        </TouchableOpacity>
      )}

      {/* Performance Indicator */}
      <View style={styles.performanceSection}>
        <Text style={styles.performanceEmoji}>
          {user.winPercentage >= 80 ? '🔥' : user.winPercentage >= 70 ? '⭐' : user.winPercentage >= 60 ? '👍' : '📈'}
        </Text>
      </View>
    </View>
  );
};

const RankingsScreen: React.FC = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<TabType>('global');
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [showSearch, setShowSearch] = useState(false);

  // Fetch global leaderboard
  const { data: globalLeaderboard, isLoading: globalLoading } = useQuery({
    queryKey: ['leaderboard', 'global'],
    queryFn: () => leaderboardApi.getGlobalLeaderboard(), // commented this out for mock '{ limit: 100 }'
    staleTime: 2 * 60 * 1000, // 2 minutes
  });

  // Fetch friends leaderboard
  const { data: friendsLeaderboard, isLoading: friendsLoading } = useQuery({
    queryKey: ['leaderboard', 'friends', user?.id],
    queryFn: () => leaderboardApi.getFriendsLeaderboard(user!.id),
    enabled: !!user && activeTab === 'friends',
    staleTime: 2 * 60 * 1000,
  });

  // Fetch leaderboard stats
  const { data: leaderboardStats } = useQuery({
    queryKey: ['leaderboard', 'stats'],
    queryFn: () => leaderboardApi.getLeaderboardStats(),
    staleTime: 5 * 60 * 1000, // 5 minutes
  });

  const handleRefresh = async () => {
    setRefreshing(true);
    await queryClient.invalidateQueries({ queryKey: ['leaderboard'] });
    setRefreshing(false);
  };

  const handleAddFriend = (friendId: string) => {
    Alert.alert(
      "Add Friend",
      "Friend system coming soon! This will send a friend request.",
      [{ text: "OK", style: "default" }]
    );
  };

  const filteredLeaderboard = () => {
    const leaderboard = activeTab === 'global' 
      ? globalLeaderboard?.leaderboard 
      : friendsLeaderboard?.leaderboard;
    
    if (!leaderboard || !searchQuery.trim()) return leaderboard;
    
    return leaderboard.filter(user =>
      user.username.toLowerCase().includes(searchQuery.toLowerCase())
    );
  };

  const getCurrentUserRank = () => {
    const leaderboard = activeTab === 'global' 
      ? globalLeaderboard?.leaderboard 
      : friendsLeaderboard?.leaderboard;
    
    if (!leaderboard || !user) return null;
    
    const userInLeaderboard = leaderboard.find(u => u.id === user.id);
    if (userInLeaderboard) {
      const position = leaderboard.findIndex(u => u.id === user.id) + 1;
      return { ...userInLeaderboard, rank: position };
    }
    
    return null;
  };

  const isLoading = activeTab === 'global' ? globalLoading : friendsLoading;
  const leaderboard = filteredLeaderboard();
  const currentUserRank = getCurrentUserRank();
  const userTier = currentUserRank ? getLeaderboardTier(
    currentUserRank.rank, 
    activeTab === 'global' ? globalLeaderboard?.pagination?.total || 0 : friendsLeaderboard?.leaderboard?.length || 0
  ) : null;

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />
      
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerContent}>
          <View style={styles.headerLeft}>
            <Text style={styles.headerTitle}>Rankings</Text>
            <Text style={styles.headerSubtitle}>
              {activeTab === 'global' ? 'Global Leaderboard' : 'Friends Leaderboard'}
            </Text>
          </View>
          <TouchableOpacity
            style={styles.searchButton}
            onPress={() => setShowSearch(!showSearch)}
          >
            <Ionicons name="search" size={24} color="#FF6B35" />
          </TouchableOpacity>
        </View>

        {/* Search Bar */}
        {showSearch && (
          <View style={styles.searchContainer}>
            <View style={styles.searchInputContainer}>
              <Ionicons name="search" size={20} color="#666" />
              <TextInput
                style={styles.searchInput}
                placeholder="Search users..."
                placeholderTextColor="#666"
                value={searchQuery}
                onChangeText={setSearchQuery}
                autoFocus
              />
              {searchQuery.length > 0 && (
                <TouchableOpacity onPress={() => setSearchQuery('')}>
                  <Ionicons name="close-circle" size={20} color="#666" />
                </TouchableOpacity>
              )}
            </View>
          </View>
        )}
      </View>

      {/* Tabs */}
      <View style={styles.tabsContainer}>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'global' && styles.activeTab]}
          onPress={() => setActiveTab('global')}
        >
          <Ionicons 
            name="globe-outline" 
            size={20} 
            color={activeTab === 'global' ? '#FF6B35' : '#666'} 
          />
          <Text style={[styles.tabText, activeTab === 'global' && styles.activeTabText]}>
            Global
          </Text>
          {globalLeaderboard?.pagination?.total && (
            <View style={styles.tabBadge}>
              <Text style={styles.tabBadgeText}>{globalLeaderboard.pagination.total}</Text>
            </View>
          )}
        </TouchableOpacity>
        
        <TouchableOpacity
          style={[styles.tab, activeTab === 'friends' && styles.activeTab]}
          onPress={() => setActiveTab('friends')}
        >
          <Ionicons 
            name="people-outline" 
            size={20} 
            color={activeTab === 'friends' ? '#FF6B35' : '#666'} 
          />
          <Text style={[styles.tabText, activeTab === 'friends' && styles.activeTabText]}>
            Friends
          </Text>
          {friendsLeaderboard?.leaderboard?.length && (
            <View style={styles.tabBadge}>
              <Text style={styles.tabBadgeText}>{friendsLeaderboard.leaderboard.length}</Text>
            </View>
          )}
        </TouchableOpacity>
      </View>

      {/* Your Rank Card */}
      {currentUserRank && (
        <View style={styles.yourRankSection}>
          <Text style={styles.yourRankTitle}>Your Current Position</Text>
          <View style={styles.yourRankCard}>
            <View style={styles.yourRankInfo}>
              <View style={styles.yourRankHeader}>
                <Text style={styles.yourRankPosition}>
                  {formatRank(currentUserRank.rank)}
                </Text>
                {userTier && (
                  <View style={[styles.tierBadge, { backgroundColor: userTier.color + '20' }]}>
                    <Text style={[styles.tierText, { color: userTier.color }]}>
                      {userTier.tier}
                    </Text>
                  </View>
                )}
              </View>
              <View style={styles.yourRankStats}>
                <Text style={styles.yourRankLabel}>
                  {activeTab === 'global' ? 'Global Rank' : 'Among Friends'}
                </Text>
                <Text style={styles.yourRankSubtext}>
                  {currentUserRank.totalPoints} points • {currentUserRank.winPercentage?.toFixed(1)}% win rate
                </Text>
                {userTier && (
                  <Text style={styles.tierDescription}>{userTier.description}</Text>
                )}
              </View>
            </View>
            <View style={styles.yourRankIcon}>
              <Text style={styles.yourRankEmoji}>
                {getRankIcon(currentUserRank.rank)}
              </Text>
            </View>
          </View>
        </View>
      )}

      {/* Stats Summary */}
      {activeTab === 'global' && leaderboardStats && (
        <View style={styles.statsSection}>
          <View style={styles.statsGrid}>
            <View style={styles.statCard}>
              <Text style={styles.statNumber}>{leaderboardStats.totalActiveUsers.toLocaleString()}</Text>
              <Text style={styles.statLabel}>Active Users</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statNumber}>{leaderboardStats.totalPredictions.toLocaleString()}</Text>
              <Text style={styles.statLabel}>Total Predictions</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statNumber}>{leaderboardStats.averageStats.winPercentage.toFixed(1)}%</Text>
              <Text style={styles.statLabel}>Avg Win Rate</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statNumber}>{leaderboardStats.records.highestPoints.toLocaleString()}</Text>
              <Text style={styles.statLabel}>Record Points</Text>
            </View>
          </View>
        </View>
      )}

      {/* Rankings List */}
      <ScrollView
        style={styles.rankingsContainer}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor="#FF6B35"
          />
        }
        showsVerticalScrollIndicator={false}
      >
        {isLoading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#FF6B35" />
            <Text style={styles.loadingText}>Loading rankings...</Text>
          </View>
        ) : !leaderboard || leaderboard.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Ionicons 
              name={activeTab === 'global' ? "globe-outline" : "people-outline"} 
              size={64} 
              color="#666" 
            />
            <Text style={styles.emptyTitle}>
              {searchQuery ? 'No users found' : activeTab === 'global' ? 'No rankings available' : 'No friends yet'}
            </Text>
            <Text style={styles.emptyText}>
              {searchQuery 
                ? 'Try a different search term' 
                : activeTab === 'global' 
                  ? 'Rankings will appear as users make predictions' 
                  : 'Add friends to see their rankings here'
              }
            </Text>
          </View>
        ) : (
          <View style={styles.rankingsList}>
            {leaderboard.map((rankUser, index) => (
              <UserRankCard
                key={rankUser.id}
                user={rankUser}
                rank={index + 1}
                currentUserId={user?.id || ''}
                showAddFriend={activeTab === 'global'}
                onAddFriend={handleAddFriend}
                isCurrentUser={rankUser.id === user?.id}
              />
            ))}
          </View>
        )}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1a1a1a',
  },
  header: {
    paddingTop: StatusBar.currentHeight || 44,
    backgroundColor: 'rgba(255, 107, 53, 0.05)',
  },
  headerContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 20,
  },
  headerLeft: {
    flex: 1,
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
  searchButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255, 107, 53, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  searchContainer: {
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  searchInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#2a2a2a',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  searchInput: {
    flex: 1,
    color: '#fff',
    fontSize: 16,
    marginLeft: 12,
  },
  tabsContainer: {
    flexDirection: 'row',
    backgroundColor: '#2a2a2a',
    marginHorizontal: 16,
    marginTop: 8,
    borderRadius: 12,
    padding: 4,
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
  },
  activeTab: {
    backgroundColor: '#FF6B35',
  },
  tabText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#666',
    marginLeft: 8,
  },
  activeTabText: {
    color: '#fff',
  },
  tabBadge: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 10,
    paddingHorizontal: 6,
    paddingVertical: 2,
    marginLeft: 6,
  },
  tabBadgeText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: 'bold',
  },
  yourRankSection: {
    margin: 16,
  },
  yourRankTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
    marginBottom: 12,
  },
  yourRankCard: {
    flexDirection: 'row',
    backgroundColor: '#2a2a2a',
    borderRadius: 12,
    padding: 20,
    borderLeftWidth: 4,
    borderLeftColor: '#FF6B35',
  },
  yourRankInfo: {
    flex: 1,
  },
  yourRankHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  yourRankPosition: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#FF6B35',
    marginRight: 12,
  },
  tierBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  tierText: {
    fontSize: 12,
    fontWeight: 'bold',
  },
  yourRankStats: {
    flex: 1,
  },
  yourRankLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
    marginBottom: 4,
  },
  yourRankSubtext: {
    fontSize: 14,
    color: '#999',
    marginBottom: 4,
  },
  tierDescription: {
    fontSize: 12,
    color: '#666',
  },
  yourRankIcon: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  yourRankEmoji: {
    fontSize: 32,
  },
  statsSection: {
    marginHorizontal: 16,
    marginBottom: 16,
  },
  statsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  statCard: {
    flex: 1,
    backgroundColor: '#2a2a2a',
    borderRadius: 8,
    padding: 12,
    marginHorizontal: 2,
    alignItems: 'center',
  },
  statNumber: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#FF6B35',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 10,
    color: '#999',
    textAlign: 'center',
    marginTop: 2
  },
  rankingsContainer: {
    flex: 1,
  },
  loadingContainer: {
    padding: 40,
    alignItems: 'center',
  },
  loadingText: {
    color: '#999',
    marginTop: 16,
    fontSize: 16,
  },
  emptyContainer: {
    padding: 40,
    alignItems: 'center',
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
    marginTop: 16,
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    lineHeight: 20,
  },
  rankingsList: {
    paddingHorizontal: 16,
    paddingBottom: 20,
  },
  userCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#2a2a2a',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  currentUserCard: {
    borderWidth: 2,
    borderColor: '#FF6B35',
    backgroundColor: 'rgba(255, 107, 53, 0.05)',
  },
  rankSection: {
    width: 60,
    alignItems: 'center',
  },
  rankEmoji: {
    fontSize: 24,
    marginBottom: 4,
  },
  rankText: {
    fontSize: 12,
    fontWeight: 'bold',
  },
  avatarSection: {
    marginLeft: 12,
    alignItems: 'center',
  },
  avatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#FF6B35',
    justifyContent: 'center',
    alignItems: 'center',
  },
  currentUserAvatar: {
    backgroundColor: '#4CAF50',
  },
  avatarText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#fff',
  },
  youBadge: {
    position: 'absolute',
    top: -8,
    backgroundColor: '#4CAF50',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
  },
  youBadgeText: {
    fontSize: 8,
    fontWeight: 'bold',
    color: '#fff',
  },
  userInfo: {
    flex: 1,
    marginLeft: 16,
  },
  username: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
    marginBottom: 8,
  },
  currentUserText: {
    color: '#4CAF50',
  },
  statsRow: {
    flexDirection: 'row',
  },
  stat: {
    marginRight: 16,
    alignItems: 'center',
  },
  statValue: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#FF6B35',
  },
  addFriendButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 107, 53, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 12,
  },
  performanceSection: {
    marginLeft: 8,
    alignItems: 'center',
  },
  performanceEmoji: {
    fontSize: 20,
  },
});

export default RankingsScreen;