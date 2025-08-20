// mobile/src/services/friendsApi.ts (CORRECTED)
import { apiGet, apiPost, apiDelete } from './api';
import type { User, FriendRequest, LeaderboardUser } from '../types';

class FriendsApi {
  // Get user's friends list
  async getFriends(userId: string): Promise<LeaderboardUser[]> {
    try {
      console.log('👥 Fetching friends for user:', userId);
      return await apiGet<LeaderboardUser[]>(`/friends/${userId}`);
    } catch (error) {
      console.error('❌ Get friends error:', error);
      throw error;
    }
  }

  // Get pending friend requests (received)
  async getPendingRequests(userId: string): Promise<FriendRequest[]> {
    try {
      console.log('📬 Fetching pending requests for user:', userId);
      return await apiGet<FriendRequest[]>(`/friends/requests/pending/${userId}`);
    } catch (error) {
      console.error('❌ Get pending requests error:', error);
      throw error;
    }
  }

  // Get sent friend requests
  async getSentRequests(userId: string): Promise<FriendRequest[]> {
    try {
      console.log('📤 Fetching sent requests for user:', userId);
      return await apiGet<FriendRequest[]>(`/friends/requests/sent/${userId}`);
    } catch (error) {
      console.error('❌ Get sent requests error:', error);
      throw error;
    }
  }

  // Search users by username - FIXED: Now uses correct backend endpoint
  async searchUsers(query: string): Promise<LeaderboardUser[]> {
    try {
      console.log('🔍 Searching users with query:', query);

      if (query.length < 1) {
        console.log('⚠️ Query too short, returning empty results');
        return [];
      }

      // FIXED: Use the correct backend endpoint /friends/search (not /users/search)
      const results = await apiGet<LeaderboardUser[]>('/friends/search', { q: query });

      console.log('✅ User search successful:', results.length, 'results found');
      return results;
    } catch (error) {
      console.error('❌ Search users error:', error);

      if (error instanceof Error) {
        if (error.message.includes('Route not found')) {
          console.error('❌ Backend route /api/friends/search not found');
        } else if (error.message.includes('401') || error.message.includes('403')) {
          console.error('❌ Authentication error - make sure you are logged in');
        } else if (error.message.includes('Access token required')) {
          console.error('❌ No authentication token found - please login again');
        }
      }

      throw error;
    }
  }

  // Send friend request - FIXED: Now uses correct parameter names
  async sendFriendRequest(fromUserId: string, toUserId: string): Promise<FriendRequest> {
    try {
      console.log('📤 Sending friend request from', fromUserId, 'to', toUserId);
      
      // FIXED: Backend expects 'senderId' and 'receiverId', not 'fromUserId' and 'toUserId'
      const result = await apiPost<FriendRequest>('/friends/request', {
        senderId: fromUserId,    // ✅ FIXED: was 'fromUserId'
        receiverId: toUserId,    // ✅ FIXED: was 'toUserId'
      });
      
      console.log('✅ Friend request sent successfully');
      return result;
    } catch (error) {
      console.error('❌ Send friend request error:', error);
      throw error;
    }
  }

  // Accept friend request
  async acceptFriendRequest(requestId: string): Promise<void> {
    try {
      console.log('✅ Accepting friend request:', requestId);
      
      await apiPost<void>(`/friends/request/${requestId}/accept`);
      
      console.log('✅ Friend request accepted successfully');
    } catch (error) {
      console.error('❌ Accept friend request error:', error);
      throw error;
    }
  }

  // Decline friend request
  async declineFriendRequest(requestId: string): Promise<void> {
    try {
      console.log('❌ Declining friend request:', requestId);
      
      await apiDelete<void>(`/friends/request/${requestId}`);
      
      console.log('✅ Friend request declined successfully');
    } catch (error) {
      console.error('❌ Decline friend request error:', error);
      throw error;
    }
  }

  // Remove friend
  async removeFriend(userId: string, friendId: string): Promise<void> {
    try {
      console.log('🗑️ Removing friend:', friendId, 'from user:', userId);
      
      await apiDelete<void>(`/friends/${userId}/${friendId}`);
      
      console.log('✅ Friend removed successfully');
    } catch (error) {
      console.error('❌ Remove friend error:', error);
      throw error;
    }
  }
}

export const friendsApi = new FriendsApi();

// Helper functions for friendship status
export const getFriendshipStatus = (
  currentUserId: string,
  targetUserId: string,
  friends: LeaderboardUser[],
  sentRequests: FriendRequest[],
  pendingRequests: FriendRequest[]
): 'friends' | 'pending_sent' | 'pending_received' | 'none' => {
  // Check if already friends
  if (friends.some(friend => friend.id === targetUserId)) {
    return 'friends';
  }
  
  // Check if there's a pending request sent to this user
  if (sentRequests.some(request => request.receiverId === targetUserId)) {
    return 'pending_sent';
  }
  
  // Check if there's a pending request received from this user
  if (pendingRequests.some(request => request.senderId === targetUserId)) {
    return 'pending_received';
  }
  
  return 'none';
};

// Helper function to format friend count
export const formatFriendCount = (count: number): string => {
  if (count === 0) return 'No friends';
  if (count === 1) return '1 friend';
  return `${count} friends`;
};