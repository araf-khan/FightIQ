import { 
  mockLeaderboardData, 
  mockFriendsData, 
  mockFriendRequests, 
  mockSentRequests,
  mockLeaderboardStats 
} from './mockData';

export const mockLeaderboardApi = {
  getGlobalLeaderboard: async (options?: { limit?: number; offset?: number }) => {
    await new Promise(resolve => setTimeout(resolve, 1000)); // Simulate network delay
    console.log('🔥 Mock API: Getting global leaderboard');
    return mockLeaderboardData;
  },
  
  getFriendsLeaderboard: async (userId: string) => {
    await new Promise(resolve => setTimeout(resolve, 800));
    console.log('👥 Mock API: Getting friends leaderboard for user:', userId);
    return { leaderboard: mockFriendsData };
  },
  
  getLeaderboardStats: async () => {
    await new Promise(resolve => setTimeout(resolve, 500));
    console.log('📊 Mock API: Getting leaderboard stats');
    return mockLeaderboardStats;
  },

  // Helper functions (add these to match your real API)
  formatRank: (rank: number): string => {
    if (rank <= 0) return 'Unranked';
    
    const suffix = (rank >= 11 && rank <= 13) ? 'th' : 
                   (rank % 10 === 1) ? 'st' :
                   (rank % 10 === 2) ? 'nd' :
                   (rank % 10 === 3) ? 'rd' : 'th';
    return `${rank}${suffix}`;
  },

  getRankIcon: (rank: number): string => {
    if (rank === 1) return '🥇';
    if (rank === 2) return '🥈';
    if (rank === 3) return '🥉';
    if (rank <= 10) return '🏆';
    return '📊';
  },

  getRankColor: (rank: number): string => {
    if (rank === 1) return '#FFD700';
    if (rank === 2) return '#C0C0C0';
    if (rank === 3) return '#CD7F32';
    if (rank <= 10) return '#4CAF50';
    if (rank <= 100) return '#2196F3';
    return '#757575';
  },

  getLeaderboardTier: (rank: number, totalUsers: number) => {
    const percentage = (rank / totalUsers) * 100;
    
    if (percentage <= 1) {
      return { tier: 'Elite', color: '#FFD700', description: 'Top 1%' };
    } else if (percentage <= 5) {
      return { tier: 'Expert', color: '#FF4081', description: 'Top 5%' };
    } else if (percentage <= 10) {
      return { tier: 'Advanced', color: '#9C27B0', description: 'Top 10%' };
    } else if (percentage <= 25) {
      return { tier: 'Skilled', color: '#2196F3', description: 'Top 25%' };
    } else if (percentage <= 50) {
      return { tier: 'Average', color: '#4CAF50', description: 'Top 50%' };
    } else {
      return { tier: 'Beginner', color: '#757575', description: 'Improving' };
    }
  }
};

export const mockFriendsApi = {
  getFriends: async (userId: string) => {
    await new Promise(resolve => setTimeout(resolve, 800));
    console.log('👥 Mock API: Getting friends for user:', userId);
    return mockFriendsData;
  },
  
  getPendingRequests: async (userId: string) => {
    await new Promise(resolve => setTimeout(resolve, 600));
    console.log('📬 Mock API: Getting pending requests for user:', userId);
    return mockFriendRequests;
  },
  
  getSentRequests: async (userId: string) => {
    await new Promise(resolve => setTimeout(resolve, 600));
    console.log('📤 Mock API: Getting sent requests for user:', userId);
    return mockSentRequests;
  },
  
  searchUsers: async (query: string) => {
    await new Promise(resolve => setTimeout(resolve, 1000));
    console.log('🔍 Mock API: Searching users with query:', query);
    return mockLeaderboardData.leaderboard.filter(user => 
      user.username.toLowerCase().includes(query.toLowerCase()) &&
      user.id !== 'dev-user-123' // Don't show current user in search
    );
  },
  
  sendFriendRequest: async (senderId: string, receiverId: string) => {
    await new Promise(resolve => setTimeout(resolve, 800));
    console.log('📨 Mock API: Sending friend request from', senderId, 'to', receiverId);
    return { 
      id: `req_${Date.now()}`,
      senderId,
      receiverId,
      status: 'pending' as const,
      createdAt: new Date().toISOString(),
      sender: {
        id: senderId,
        username: 'DevUser',
        email: 'dev@example.com',
      },
      receiver: {
        id: receiverId,
        username: 'TargetUser',
        email: 'target@example.com',
      }
    };
  },
  
  acceptFriendRequest: async (requestId: string) => {
    await new Promise(resolve => setTimeout(resolve, 800));
    console.log('✅ Mock API: Accepting friend request:', requestId);
    return { 
      id: `friendship_${Date.now()}`,
      user1Id: 'dev-user-123',
      user2Id: 'friend-id',
      createdAt: new Date().toISOString(),
      user1: mockFriendsData[0],
      user2: mockFriendsData[1],
    };
  },
  
  declineFriendRequest: async (requestId: string) => {
    await new Promise(resolve => setTimeout(resolve, 800));
    console.log('❌ Mock API: Declining friend request:', requestId);
    return { success: true };
  },
  
  removeFriend: async (userId: string, friendId: string) => {
    await new Promise(resolve => setTimeout(resolve, 800));
    console.log('🗑️ Mock API: Removing friend', friendId, 'from user', userId);
    return { success: true };
  },

  areFriends: async (userId: string, otherUserId: string) => {
    await new Promise(resolve => setTimeout(resolve, 400));
    console.log('🤝 Mock API: Checking friendship between', userId, 'and', otherUserId);
    // Mock logic: check if otherUserId is in friends list
    const isFriend = mockFriendsData.some(friend => friend.id === otherUserId);
    return { areFriends: isFriend };
  },

  // Helper function for friendship status
  getFriendshipStatus: (
    currentUserId: string,
    targetUserId: string,
    friends: any[],
    sentRequests: any[],
    receivedRequests: any[]
  ) => {
    if (friends.some(friend => friend.id === targetUserId)) {
      return 'friends';
    }
    if (sentRequests.some(req => req.receiverId === targetUserId && req.status === 'pending')) {
      return 'pending_sent';
    }
    if (receivedRequests.some(req => req.senderId === targetUserId && req.status === 'pending')) {
      return 'pending_received';
    }
    return 'none';
  }
};