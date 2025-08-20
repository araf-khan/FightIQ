// mobile/src/services/leaderboardApi.ts (FIXED)
import { apiGet, apiPost } from './api';
import type {
  LeaderboardUser,
  GlobalLeaderboardResponse,
  FriendsLeaderboardResponse,
  EventLeaderboardResponse,
  LeaderboardStats,
  UpdateRanksResponse
} from '../types';

// Leaderboard API functions
export const leaderboardApi = {
  // Get global leaderboard
  getGlobalLeaderboard: async (options?: { 
    limit?: number; 
    offset?: number; 
  }): Promise<GlobalLeaderboardResponse> => {
    try {
      console.log('🏆 Fetching global leaderboard...', options);
      
      const params: Record<string, string> = {};
      if (options?.limit) params.limit = options.limit.toString();
      if (options?.offset) params.offset = options.offset.toString();
      
      // FIXED: Remove /api prefix since API_BASE_URL already includes it
      const result = await apiGet<GlobalLeaderboardResponse>('/leaderboard/global', params);
      
      console.log('✅ Global leaderboard fetched:', result.leaderboard?.length, 'users');
      return result;
    } catch (error) {
      console.error('❌ Get global leaderboard error:', error);
      throw error;
    }
  },

  // Get friends leaderboard
  getFriendsLeaderboard: async (userId: string): Promise<FriendsLeaderboardResponse> => {
    try {
      console.log('👥 Fetching friends leaderboard for user:', userId);
      
      // FIXED: Remove /api prefix since API_BASE_URL already includes it
      const result = await apiGet<FriendsLeaderboardResponse>(`/leaderboard/friends/${userId}`);
      
      console.log('✅ Friends leaderboard fetched:', result.leaderboard?.length, 'users');
      return result;
    } catch (error) {
      console.error('❌ Get friends leaderboard error:', error);
      throw error;
    }
  },

  // Get event-specific leaderboard
  getEventLeaderboard: async (eventId: string, options?: { 
    limit?: number; 
  }): Promise<EventLeaderboardResponse> => {
    try {
      console.log('🎯 Fetching event leaderboard for event:', eventId);
      
      const params: Record<string, string> = {};
      if (options?.limit) params.limit = options.limit.toString();
      
      // FIXED: Remove /api prefix since API_BASE_URL already includes it
      const result = await apiGet<EventLeaderboardResponse>(`/leaderboard/event/${eventId}`, params);
      
      console.log('✅ Event leaderboard fetched:', result.leaderboard?.length, 'users');
      return result;
    } catch (error) {
      console.error('❌ Get event leaderboard error:', error);
      throw error;
    }
  },

  // Get leaderboard statistics
  getLeaderboardStats: async (): Promise<LeaderboardStats> => {
    try {
      console.log('📊 Fetching leaderboard statistics...');
      
      // FIXED: Remove /api prefix since API_BASE_URL already includes it
      const result = await apiGet<LeaderboardStats>('/leaderboard/stats');
      
      console.log('✅ Leaderboard stats fetched');
      return result;
    } catch (error) {
      console.error('❌ Get leaderboard stats error:', error);
      throw error;
    }
  },

  // Update global ranks (admin function)
  updateGlobalRanks: async (): Promise<UpdateRanksResponse> => {
    try {
      console.log('🔄 Updating global ranks...');
      
      // FIXED: Remove /api prefix since API_BASE_URL already includes it
      const result = await apiPost<UpdateRanksResponse>('/leaderboard/update-ranks');
      
      console.log('✅ Global ranks updated:', result.updatedUsers, 'users');
      return result;
    } catch (error) {
      console.error('❌ Update global ranks error:', error);
      throw error;
    }
  },
};

// Helper functions (keeping your existing ones)
export const formatRank = (rank: number): string => {
  if (rank <= 0) return 'Unranked';
  
  const suffix = getRankSuffix(rank);
  return `${rank}${suffix}`;
};

export const getRankSuffix = (rank: number): string => {
  if (rank >= 11 && rank <= 13) return 'th';
  
  switch (rank % 10) {
    case 1: return 'st';
    case 2: return 'nd';
    case 3: return 'rd';
    default: return 'th';
  }
};

export const getRankColor = (rank: number): string => {
  if (rank === 1) return '#FFD700'; // Gold
  if (rank === 2) return '#C0C0C0'; // Silver
  if (rank === 3) return '#CD7F32'; // Bronze
  if (rank <= 10) return '#4CAF50'; // Green for top 10
  if (rank <= 100) return '#2196F3'; // Blue for top 100
  return '#757575'; // Gray for others
};

export const getRankIcon = (rank: number): string => {
  if (rank === 1) return '🥇';
  if (rank === 2) return '🥈';
  if (rank === 3) return '🥉';
  if (rank <= 10) return '🏆';
  return '📊';
};

export const calculatePointsDifference = (
  currentUser: LeaderboardUser, 
  targetUser: LeaderboardUser
): { difference: number; direction: 'ahead' | 'behind' } => {
  const difference = Math.abs(currentUser.totalPoints - targetUser.totalPoints);
  const direction = currentUser.totalPoints >= targetUser.totalPoints ? 'ahead' : 'behind';
  
  return { difference, direction };
};

export const getLeaderboardTier = (rank: number, totalUsers: number): {
  tier: string;
  color: string;
  description: string;
} => {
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
};

export const shouldShowRankChange = (
  previousRank?: number, 
  currentRank?: number
): { show: boolean; change: number; direction: 'up' | 'down' | 'same' } => {
  if (!previousRank || !currentRank) {
    return { show: false, change: 0, direction: 'same' };
  }
  
  const change = previousRank - currentRank; // Positive = moved up, negative = moved down
  
  return {
    show: change !== 0,
    change: Math.abs(change),
    direction: change > 0 ? 'up' : change < 0 ? 'down' : 'same'
  };
};

export const getPerformanceEmoji = (winPercentage: number): string => {
  if (winPercentage >= 90) return '🔥';
  if (winPercentage >= 80) return '⭐';
  if (winPercentage >= 70) return '👍';
  if (winPercentage >= 60) return '👌';
  if (winPercentage >= 50) return '📈';
  return '💪';
};

export const sortLeaderboardBy = (
  leaderboard: LeaderboardUser[], 
  sortBy: 'points' | 'winRate' | 'predictions'
): LeaderboardUser[] => {
  return [...leaderboard].sort((a, b) => {
    switch (sortBy) {
      case 'points':
        return b.totalPoints - a.totalPoints;
      case 'winRate':
        if (b.winPercentage !== a.winPercentage) {
          return b.winPercentage - a.winPercentage;
        }
        return b.totalPoints - a.totalPoints; // Tiebreaker
      case 'predictions':
        if (b.totalPicks !== a.totalPicks) {
          return b.totalPicks - a.totalPicks;
        }
        return b.totalPoints - a.totalPoints; // Tiebreaker
      default:
        return 0;
    }
  });
};