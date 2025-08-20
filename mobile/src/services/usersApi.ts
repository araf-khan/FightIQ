// mobile/src/services/usersApi.ts
import { API_BASE_URL } from './api';
import type { 
  User, 
  LoginRequest, 
  LoginResponse, 
  UsernameCheckResponse,
  CreateUserRequest,
  UpdateUserRequest,
  UserStats
} from '../types';

class UsersApi {
  private baseUrl = `${API_BASE_URL}/users`;

  // Login or create user
  async login(data: LoginRequest): Promise<LoginResponse> {
    try {
      // Use the correct auth endpoint from your backend
      const url = `${API_BASE_URL}/auth/login`;
      console.log('🔑 Login URL:', url);
      console.log('📤 Login data:', JSON.stringify(data, null, 2));
      
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(data),
      });
      
      console.log('📥 Response status:', response.status);
      
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: 'Login failed' }));
        console.error('❌ Login error response:', errorData);
        throw new Error(errorData.error || `Login failed with status ${response.status}`);
      }
      
      const loginResponse: LoginResponse = await response.json();
      console.log('✅ Login response received');
      console.log('📋 Response keys:', Object.keys(loginResponse));
      
      // Validate response structure
      if (!loginResponse.token) {
        console.error('❌ Login response missing token');
        console.error('📋 Response:', loginResponse);
        throw new Error('Invalid login response - missing authentication token');
      }
      
      if (!loginResponse.user) {
        console.error('❌ Login response missing user data');
        throw new Error('Invalid login response - missing user data');
      }
      
      console.log('✅ Login response validated successfully');
      console.log('🔑 Token preview:', `${loginResponse.token.substring(0, 20)}...`);
      console.log('👤 User:', loginResponse.user.username);
      
      return loginResponse;
    } catch (error) {
      console.error('❌ Login API error:', error);
      throw error;
    }
  }

  // Check username availability
  async checkUsername(username: string): Promise<UsernameCheckResponse> {
    try {
      console.log('🔍 Checking username availability:', username);
      
      const response = await fetch(
        `${this.baseUrl}/check-username?username=${encodeURIComponent(username)}`
      );
      
      if (!response.ok) {
        throw new Error('Failed to check username');
      }
      
      const result = await response.json();
      console.log('✅ Username check result:', result);
      return result;
    } catch (error) {
      console.error('❌ Username check error:', error);
      throw error;
    }
  }

  // Get current user by ID
  async getCurrentUser(userId: string): Promise<User> {
    try {
      console.log('👤 Fetching current user:', userId);
      
      // Use the auth/me endpoint from your backend
      const response = await fetch(`${API_BASE_URL}/auth/me/${userId}`);
      
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        console.error('❌ Get current user error:', errorData);
        throw new Error(errorData.error || 'Failed to fetch user');
      }
      
      const userData = await response.json();
      console.log('✅ Current user fetched successfully:', userData.username);
      return userData;
    } catch (error) {
      console.error('❌ Get user error:', error);
      throw error;
    }
  }

  // Update user profile
  async updateUser(userId: string, data: UpdateUserRequest): Promise<User> {
    try {
      console.log('📝 Updating user profile:', userId);
      
      const response = await fetch(`${this.baseUrl}/profile/${userId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(data),
      });
      
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to update user');
      }
      
      const updatedUser = await response.json();
      console.log('✅ User profile updated successfully');
      return updatedUser;
    } catch (error) {
      console.error('❌ Update user error:', error);
      throw error;
    }
  }

  // Get user profile
  async getUserProfile(userId: string): Promise<User> {
    try {
      console.log('👤 Fetching user profile:', userId);
      
      const response = await fetch(`${this.baseUrl}/profile/${userId}`);
      
      if (!response.ok) {
        throw new Error('Failed to fetch user profile');
      }
      
      const userData = await response.json();
      console.log('✅ User profile fetched successfully');
      return userData;
    } catch (error) {
      console.error('❌ Get user profile error:', error);
      throw error;
    }
  }

  // Get user by username
  async getUserByUsername(username: string): Promise<User> {
    try {
      console.log('🔍 Fetching user by username:', username);
      
      const response = await fetch(`${this.baseUrl}/username/${encodeURIComponent(username)}`);
      
      if (!response.ok) {
        throw new Error('User not found');
      }
      
      const userData = await response.json();
      console.log('✅ User found by username');
      return userData;
    } catch (error) {
      console.error('❌ Get user by username error:', error);
      throw error;
    }
  }

  // Delete user account
  async deleteUser(userId: string): Promise<void> {
    try {
      console.log('🗑️ Deleting user account:', userId);
      
      const response = await fetch(`${this.baseUrl}/${userId}`, {
        method: 'DELETE',
      });
      
      if (!response.ok) {
        throw new Error('Failed to delete user');
      }
      
      console.log('✅ User account deleted successfully');
    } catch (error) {
      console.error('❌ Delete user error:', error);
      throw error;
    }
  }

  // Get users list (for admin or leaderboard)
  async getUsers(params?: {
    limit?: number;
    offset?: number;
    orderBy?: 'totalPoints' | 'winPercentage' | 'totalPicks';
  }): Promise<User[]> {
    try {
      console.log('📋 Fetching users list with params:', params);
      
      const queryParams = new URLSearchParams();
      if (params?.limit) queryParams.append('limit', params.limit.toString());
      if (params?.offset) queryParams.append('offset', params.offset.toString());
      if (params?.orderBy) queryParams.append('orderBy', params.orderBy);
      
      const url = `${this.baseUrl}${queryParams.toString() ? `?${queryParams.toString()}` : ''}`;
      const response = await fetch(url);
      
      if (!response.ok) {
        throw new Error('Failed to fetch users');
      }
      
      const users = await response.json();
      console.log('✅ Users list fetched successfully:', users.length, 'users');
      return users;
    } catch (error) {
      console.error('❌ Get users error:', error);
      throw error;
    }
  }

  // Search users by username (this is what was failing in your friends screen)
  async searchUsers(query: string): Promise<User[]> {
    try {
      console.log('🔍 Searching users with query:', query);
      
      // Use the correct search endpoint format
      const response = await fetch(`${this.baseUrl}/search?q=${encodeURIComponent(query)}`);
      
      console.log('📥 Search response status:', response.status);
      
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        console.error('❌ Search users error response:', errorData);
        throw new Error(errorData.error || 'Failed to search users');
      }
      
      const searchResults = await response.json();
      console.log('✅ User search successful:', searchResults.length, 'results found');
      return searchResults;
    } catch (error) {
      console.error('❌ Search users error:', error);
      throw error;
    }
  }

  // Get user statistics
  async getUserStats(userId: string): Promise<UserStats> {
    try {
      console.log('📊 Fetching user stats:', userId);
      
      const response = await fetch(`${this.baseUrl}/stats/${userId}`);
      
      if (!response.ok) {
        throw new Error('Failed to fetch user stats');
      }
      
      const stats = await response.json();
      console.log('✅ User stats fetched successfully');
      return stats;
    } catch (error) {
      console.error('❌ Get user stats error:', error);
      throw error;
    }
  }
}

export const usersApi = new UsersApi();