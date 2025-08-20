// mobile/src/screens/FriendsScreen.tsx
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
import { friendsApi, getFriendshipStatus, formatFriendCount } from '../services/friendsApi';
import { leaderboardApi, getRankIcon, getRankColor } from '../services/leaderboardApi';
// un comment above 2 wheen done with mock
// import { mockFriendsApi as friendsApi } from '../services/__mocks__/mockApi';
// import { mockLeaderboardApi as leaderboardApi } from '../services/__mocks__/mockApi';
// import { getRankIcon, getRankColor } from '../services/leaderboardApi';
//import { getFriendshipStatus, formatFriendCount } from '../services/friendsApi';
//get rid of above 4 lines when done mock
import type { FriendRequest, LeaderboardUser } from '../types';


type TabType = 'friends' | 'requests' | 'find';

interface FriendCardProps {
  user: LeaderboardUser;
  onRemove?: (userId: string) => void;
  showRemove?: boolean;
  rank?: number;
}

const FriendCard: React.FC<FriendCardProps> = ({ user, onRemove, showRemove = true, rank }) => {
  return (
    <View style={styles.friendCard}>
      <View style={styles.friendAvatar}>
        {user.avatar ? (
          <Text style={styles.friendAvatarText}>🖼️</Text>
        ) : (
          <Text style={styles.friendAvatarText}>
            {user.username.substring(0, 2).toUpperCase()}
          </Text>
        )}
      </View>
      
      <View style={styles.friendInfo}>
        <View style={styles.friendHeader}>
          <Text style={styles.friendName}>{user.username}</Text>
          {rank && (
            <View style={styles.friendRank}>
              <Text style={styles.rankEmoji}>{getRankIcon(rank)}</Text>
              <Text style={[styles.rankText, { color: getRankColor(rank) }]}>
                #{rank}
              </Text>
            </View>
          )}
        </View>
        <View style={styles.friendStats}>
          <Text style={styles.friendStat}>{user.totalPoints} pts</Text>
          <Text style={styles.friendStat}>•</Text>
          <Text style={styles.friendStat}>{user.winPercentage?.toFixed(1)}% win rate</Text>
          <Text style={styles.friendStat}>•</Text>
          <Text style={styles.friendStat}>{user.totalPicks} picks</Text>
        </View>
        <Text style={styles.friendPerformance}>
          {user.winPercentage >= 80 ? '🔥 On fire!' : 
           user.winPercentage >= 70 ? '⭐ Great performance' : 
           user.winPercentage >= 60 ? '👍 Good picks' : '📈 Improving'}
        </Text>
      </View>

      {showRemove && (
        <TouchableOpacity
          style={styles.removeButton}
          onPress={() => onRemove?.(user.id)}
        >
          <Ionicons name="person-remove" size={20} color="#f44336" />
        </TouchableOpacity>
      )}
    </View>
  );
};

interface RequestCardProps {
  request: FriendRequest;
  type: 'received' | 'sent';
  onAccept?: (requestId: string) => void;
  onDecline?: (requestId: string) => void;
}

const RequestCard: React.FC<RequestCardProps> = ({ request, type, onAccept, onDecline }) => {
  const user = type === 'received' ? request.sender : request.receiver;
  
  return (
    <View style={styles.requestCard}>
      <View style={styles.friendAvatar}>
        <Text style={styles.friendAvatarText}>
          {user.username.substring(0, 2).toUpperCase()}
        </Text>
      </View>
      
      <View style={styles.requestInfo}>
        <Text style={styles.requestName}>{user.username}</Text>
        <Text style={styles.requestText}>
          {type === 'received' ? 'Sent you a friend request' : 'Request sent'}
        </Text>
        <Text style={styles.requestDate}>
          {new Date(request.createdAt).toLocaleDateString()}
        </Text>
      </View>

      {type === 'received' && (
        <View style={styles.requestActions}>
          <TouchableOpacity
            style={styles.acceptButton}
            onPress={() => onAccept?.(request.id)}
          >
            <Ionicons name="checkmark" size={20} color="#fff" />
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.declineButton}
            onPress={() => onDecline?.(request.id)}
          >
            <Ionicons name="close" size={20} color="#fff" />
          </TouchableOpacity>
        </View>
      )}

      {type === 'sent' && (
        <View style={styles.pendingIndicator}>
          <Ionicons name="time" size={20} color="#999" />
          <Text style={styles.pendingText}>Pending</Text>
        </View>
      )}
    </View>
  );
};

interface FindUserCardProps {
  user: LeaderboardUser;
  onAddFriend: (userId: string) => void;
  currentUserId: string;
  friendshipStatus: 'friends' | 'pending_sent' | 'pending_received' | 'none';
}

const FindUserCard: React.FC<FindUserCardProps> = ({ 
  user, 
  onAddFriend, 
  currentUserId, 
  friendshipStatus 
}) => {
  if (user.id === currentUserId) return null;

  const getActionButton = () => {
    switch (friendshipStatus) {
      case 'friends':
        return (
          <View style={styles.friendsButton}>
            <Ionicons name="checkmark-circle" size={20} color="#4CAF50" />
            <Text style={styles.friendsButtonText}>Friends</Text>
          </View>
        );
      case 'pending_sent':
        return (
          <View style={styles.pendingButton}>
            <Ionicons name="time" size={20} color="#999" />
            <Text style={styles.pendingButtonText}>Sent</Text>
          </View>
        );
      case 'pending_received':
        return (
          <View style={styles.pendingButton}>
            <Ionicons name="mail" size={20} color="#FF6B35" />
            <Text style={styles.pendingButtonText}>Pending</Text>
          </View>
        );
      default:
        return (
          <TouchableOpacity
            style={styles.addFriendButton}
            onPress={() => onAddFriend(user.id)}
          >
            <Ionicons name="person-add" size={20} color="#FF6B35" />
          </TouchableOpacity>
        );
    }
  };

  return (
    <View style={styles.findUserCard}>
      <View style={styles.friendAvatar}>
        <Text style={styles.friendAvatarText}>
          {user.username.substring(0, 2).toUpperCase()}
        </Text>
      </View>
      
      <View style={styles.findUserInfo}>
        <View style={styles.findUserHeader}>
          <Text style={styles.findUserName}>{user.username}</Text>
          {user.globalRank && (
            <View style={styles.userGlobalRank}>
              <Text style={[styles.globalRankText, { color: getRankColor(user.globalRank) }]}>
                #{user.globalRank}
              </Text>
            </View>
          )}
        </View>
        <View style={styles.findUserStats}>
          <Text style={styles.findUserStat}>{user.totalPoints} points</Text>
          <Text style={styles.findUserStat}>•</Text>
          <Text style={styles.findUserStat}>{user.winPercentage?.toFixed(1)}% win rate</Text>
          <Text style={styles.findUserStat}>•</Text>
          <Text style={styles.findUserStat}>{user.totalPicks} picks</Text>
        </View>
      </View>

      {getActionButton()}
    </View>
  );
};

const FriendsScreen: React.FC = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<TabType>('friends');
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  // Fetch friends
  const { data: friends, isLoading: friendsLoading } = useQuery({
    queryKey: ['friends', user?.id],
    queryFn: () => friendsApi.getFriends(user!.id),
    enabled: !!user,
  });

  // Fetch friends leaderboard for ranking
  const { data: friendsLeaderboard } = useQuery({
    queryKey: ['leaderboard', 'friends', user?.id],
    queryFn: () => leaderboardApi.getFriendsLeaderboard(user!.id),
    enabled: !!user && !!friends && friends.length > 0,
  });

  // Fetch pending requests (received)
  const { data: pendingRequests, isLoading: requestsLoading } = useQuery({
    queryKey: ['friend-requests', 'pending', user?.id],
    queryFn: () => friendsApi.getPendingRequests(user!.id),
    enabled: !!user && activeTab === 'requests',
  });

  // Fetch sent requests
  const { data: sentRequests } = useQuery({
    queryKey: ['friend-requests', 'sent', user?.id],
    queryFn: () => friendsApi.getSentRequests(user!.id),
    enabled: !!user && activeTab === 'requests',
  });

  // Search users
  const { data: searchResults, isLoading: searchLoading } = useQuery({
    queryKey: ['user-search', searchQuery],
    queryFn: () => friendsApi.searchUsers(searchQuery),
    enabled: activeTab === 'find' && searchQuery.length > 2,
  });

  // Accept friend request
  const acceptRequestMutation = useMutation({
    mutationFn: friendsApi.acceptFriendRequest,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['friend-requests'] });
      queryClient.invalidateQueries({ queryKey: ['friends'] });
      queryClient.invalidateQueries({ queryKey: ['leaderboard', 'friends'] });
      Alert.alert("Success!", "Friend request accepted.");
    },
    onError: () => {
      Alert.alert("Error", "Failed to accept friend request.");
    },
  });

  // Decline friend request
  const declineRequestMutation = useMutation({
    mutationFn: friendsApi.declineFriendRequest,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['friend-requests'] });
      Alert.alert("Request declined.");
    },
    onError: () => {
      Alert.alert("Error", "Failed to decline friend request.");
    },
  });

  // Send friend request
  const sendRequestMutation = useMutation({
    mutationFn: (friendId: string) => friendsApi.sendFriendRequest(user!.id, friendId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['friend-requests'] });
      queryClient.invalidateQueries({ queryKey: ['user-search'] });
      Alert.alert("Success!", "Friend request sent.");
    },
    onError: () => {
      Alert.alert("Error", "Failed to send friend request.");
    },
  });

  // Remove friend
  const removeFriendMutation = useMutation({
    mutationFn: (friendId: string) => friendsApi.removeFriend(user!.id, friendId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['friends'] });
      queryClient.invalidateQueries({ queryKey: ['leaderboard', 'friends'] });
      Alert.alert("Friend removed.");
    },
    onError: () => {
      Alert.alert("Error", "Failed to remove friend.");
    },
  });

  const handleRefresh = async () => {
    setRefreshing(true);
    await queryClient.invalidateQueries({ queryKey: ['friends'] });
    await queryClient.invalidateQueries({ queryKey: ['friend-requests'] });
    await queryClient.invalidateQueries({ queryKey: ['leaderboard', 'friends'] });
    setRefreshing(false);
  };

  const handleAcceptRequest = (requestId: string) => {
    acceptRequestMutation.mutate(requestId);
  };

  const handleDeclineRequest = (requestId: string) => {
    Alert.alert(
      "Decline Request",
      "Are you sure you want to decline this friend request?",
      [
        { text: "Cancel", style: "cancel" },
        { text: "Decline", onPress: () => declineRequestMutation.mutate(requestId) },
      ]
    );
  };

  const handleAddFriend = (friendId: string) => {
    sendRequestMutation.mutate(friendId);
  };

  const handleRemoveFriend = (friendId: string) => {
    Alert.alert(
      "Remove Friend",
      "Are you sure you want to remove this friend?",
      [
        { text: "Cancel", style: "cancel" },
        { text: "Remove", style: "destructive", onPress: () => removeFriendMutation.mutate(friendId) },
      ]
    );
  };

  const getTabCount = (tab: TabType) => {
    switch (tab) {
      case 'friends':
        return friends?.length || 0;
      case 'requests':
        return (pendingRequests?.length || 0) + (sentRequests?.length || 0);
      default:
        return 0;
    }
  };

  const getFriendRank = (friendId: string): number | undefined => {
    if (!friendsLeaderboard?.leaderboard) return undefined;
    const index = friendsLeaderboard.leaderboard.findIndex(f => f.id === friendId);
    return index !== -1 ? index + 1 : undefined;
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />
      
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Friends</Text>
        <Text style={styles.headerSubtitle}>
          {formatFriendCount(friends?.length || 0)} • Compete and compare rankings
        </Text>
      </View>

      {/* Tabs */}
      <View style={styles.tabsContainer}>
        {(['friends', 'requests', 'find'] as TabType[]).map((tab) => (
          <TouchableOpacity
            key={tab}
            style={[styles.tab, activeTab === tab && styles.activeTab]}
            onPress={() => setActiveTab(tab)}
          >
            <Text style={[styles.tabText, activeTab === tab && styles.activeTabText]}>
              {tab === 'friends' ? 'Friends' : tab === 'requests' ? 'Requests' : 'Find Friends'}
            </Text>
            {tab !== 'find' && getTabCount(tab) > 0 && (
              <View style={styles.tabBadge}>
                <Text style={styles.tabBadgeText}>{getTabCount(tab)}</Text>
              </View>
            )}
          </TouchableOpacity>
        ))}
      </View>

      {/* Search for Find Tab */}
      {activeTab === 'find' && (
        <View style={styles.searchContainer}>
          <View style={styles.searchInputContainer}>
            <Ionicons name="search" size={20} color="#666" />
            <TextInput
              style={styles.searchInput}
              placeholder="Search for users..."
              placeholderTextColor="#666"
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity onPress={() => setSearchQuery('')}>
                <Ionicons name="close-circle" size={20} color="#666" />
              </TouchableOpacity>
            )}
          </View>
        </View>
      )}

      {/* Content */}
      <ScrollView
        style={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor="#FF6B35"
          />
        }
        showsVerticalScrollIndicator={false}
      >
        {/* Friends Tab */}
        {activeTab === 'friends' && (
          <View style={styles.tabContent}>
            {friendsLoading ? (
              <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color="#FF6B35" />
                <Text style={styles.loadingText}>Loading friends...</Text>
              </View>
            ) : !friends || friends.length === 0 ? (
              <View style={styles.emptyContainer}>
                <Ionicons name="people-outline" size={64} color="#666" />
                <Text style={styles.emptyTitle}>No friends yet</Text>
                <Text style={styles.emptyText}>
                  Add friends to compete and see their rankings
                </Text>
              </View>
            ) : (
              friends.map((friend) => (
                <FriendCard
                  key={friend.id}
                  user={friend}
                  rank={getFriendRank(friend.id)}
                  onRemove={handleRemoveFriend}
                />
              ))
            )}
          </View>
        )}

        {/* Requests Tab */}
        {activeTab === 'requests' && (
          <View style={styles.tabContent}>
            {requestsLoading ? (
              <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color="#FF6B35" />
                <Text style={styles.loadingText}>Loading requests...</Text>
              </View>
            ) : (
              <>
                {/* Pending Requests */}
                {pendingRequests && pendingRequests.length > 0 && (
                  <View style={styles.requestSection}>
                    <Text style={styles.sectionTitle}>Friend Requests</Text>
                    {pendingRequests.map((request) => (
                      <RequestCard
                        key={request.id}
                        request={request}
                        type="received"
                        onAccept={handleAcceptRequest}
                        onDecline={handleDeclineRequest}
                      />
                    ))}
                  </View>
                )}

                {/* Sent Requests */}
                {sentRequests && sentRequests.length > 0 && (
                  <View style={styles.requestSection}>
                    <Text style={styles.sectionTitle}>Sent Requests</Text>
                    {sentRequests.map((request) => (
                      <RequestCard
                        key={request.id}
                        request={request}
                        type="sent"
                      />
                    ))}
                  </View>
                )}

                {(!pendingRequests || pendingRequests.length === 0) && 
                 (!sentRequests || sentRequests.length === 0) && (
                  <View style={styles.emptyContainer}>
                    <Ionicons name="mail-outline" size={64} color="#666" />
                    <Text style={styles.emptyTitle}>No friend requests</Text>
                    <Text style={styles.emptyText}>
                      Friend requests will appear here
                    </Text>
                  </View>
                )}
              </>
            )}
          </View>
        )}

        {/* Find Friends Tab */}
        {activeTab === 'find' && (
          <View style={styles.tabContent}>
            {searchQuery.length < 3 ? (
              <View style={styles.emptyContainer}>
                <Ionicons name="search" size={64} color="#666" />
                <Text style={styles.emptyTitle}>Search for Users</Text>
                <Text style={styles.emptyText}>
                  Type at least 3 characters to search for users
                </Text>
              </View>
            ) : searchLoading ? (
              <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color="#FF6B35" />
                <Text style={styles.loadingText}>Searching...</Text>
              </View>
            ) : !searchResults || searchResults.length === 0 ? (
              <View style={styles.emptyContainer}>
                <Ionicons name="person-outline" size={64} color="#666" />
                <Text style={styles.emptyTitle}>No users found</Text>
                <Text style={styles.emptyText}>
                  Try a different search term
                </Text>
              </View>
            ) : (
              searchResults.map((searchUser) => (
                <FindUserCard
                  key={searchUser.id}
                  user={searchUser}
                  onAddFriend={handleAddFriend}
                  currentUserId={user?.id || ''}
                  friendshipStatus={getFriendshipStatus(
                    user?.id || '',
                    searchUser.id,
                    friends || [],
                    sentRequests || [],
                    pendingRequests || []
                  )}
                />
              ))
            )}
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
    paddingHorizontal: 20,
    paddingVertical: 20,
    backgroundColor: 'rgba(255, 107, 53, 0.05)',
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
  searchContainer: {
    paddingHorizontal: 16,
    paddingVertical: 16,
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
  content: {
    flex: 1,
  },
  tabContent: {
    padding: 16,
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
  friendCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#2a2a2a',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  friendAvatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#FF6B35',
    justifyContent: 'center',
    alignItems: 'center',
  },
  friendAvatarText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#fff',
  },
  friendInfo: {
    flex: 1,
    marginLeft: 16,
  },
  friendHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  friendName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
  friendRank: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  rankEmoji: {
    fontSize: 14,
    marginRight: 4,
  },
  rankText: {
    fontSize: 12,
    fontWeight: 'bold',
  },
  friendStats: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  friendStat: {
    fontSize: 12,
    color: '#999',
    marginRight: 8,
  },
  friendPerformance: {
    fontSize: 12,
    color: '#666',
  },
  removeButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(244, 67, 54, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  requestSection: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 16,
  },
  requestCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#2a2a2a',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  requestInfo: {
    flex: 1,
    marginLeft: 16,
  },
  requestName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
    marginBottom: 4,
  },
  requestText: {
    fontSize: 14,
    color: '#999',
    marginBottom: 4,
  },
  requestDate: {
    fontSize: 12,
    color: '#666',
  },
  requestActions: {
    flexDirection: 'row',
  },
  acceptButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#4CAF50',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 8,
  },
  declineButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#f44336',
    justifyContent: 'center',
    alignItems: 'center',
  },
  pendingIndicator: {
    alignItems: 'center',
  },
  pendingText: {
    fontSize: 12,
    color: '#999',
    marginTop: 4,
  },
  findUserCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#2a2a2a',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  findUserInfo: {
    flex: 1,
    marginLeft: 16,
  },
  findUserHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  findUserName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
  userGlobalRank: {
    backgroundColor: 'rgba(255, 107, 53, 0.1)',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
  },
  globalRankText: {
    fontSize: 12,
    fontWeight: 'bold',
  },
  findUserStats: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  findUserStat: {
    fontSize: 12,
    color: '#999',
    marginRight: 8,
  },
  addFriendButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 107, 53, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  friendsButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(76, 175, 80, 0.1)',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 16,
  },
  friendsButtonText: {
    color: '#4CAF50',
    fontSize: 12,
    fontWeight: '600',
    marginLeft: 4,
  },
  pendingButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(153, 153, 153, 0.1)',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 16,
  },
  pendingButtonText: {
    color: '#999',
    fontSize: 12,
    fontWeight: '600',
    marginLeft: 4,
  },
});

export default FriendsScreen;