// mobile/src/context/AuthContext.tsx
import React, { createContext, useContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { usersApi } from '../services/usersApi';
import type { User, LoginResponse } from '../types';

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  error: string | null;
  login: (email: string, username: string) => Promise<void>;
  logout: () => Promise<void>;
  clearError: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Check for existing auth on app start
  useEffect(() => {
    checkExistingAuth();
  }, []);

  const checkExistingAuth = async () => {
    try {
      console.log('🔍 Checking for existing authentication...');
      
      // Check for stored token and user data
      const token = await AsyncStorage.getItem('authToken');
      const storedUserId = await AsyncStorage.getItem('userId');
      
      if (token && storedUserId) {
        console.log('✅ Found stored auth, validating...');
        
        try {
          // Verify token is still valid by fetching current user
          const userData = await usersApi.getCurrentUser(storedUserId);
          setUser(userData);
          console.log('✅ Authentication restored successfully for:', userData.username);
        } catch (authError) {
          console.log('❌ Stored auth invalid, clearing...');
          await clearStoredAuth();
        }
      } else {
        console.log('ℹ️ No stored authentication found');
      }
    } catch (error) {
      console.error('❌ Auth check failed:', error);
      await clearStoredAuth();
    } finally {
      setIsLoading(false);
    }
  };

  const clearStoredAuth = async () => {
    try {
      await AsyncStorage.multiRemove(['authToken', 'userId']);
      console.log('🗑️ Cleared stored auth data');
    } catch (error) {
      console.error('❌ Error clearing auth data:', error);
    }
  };

  const login = async (email: string, username: string) => {
    try {
      setIsLoading(true);
      setError(null);
      
      console.log('🔑 Attempting login...');
      
      // Call login API
      const response: LoginResponse = await usersApi.login({ email, username });
      
      console.log('✅ Login API successful');
      
      // Validate response
      if (!response.token || !response.user) {
        throw new Error('Invalid login response - missing token or user data');
      }
      
      // Store authentication data
      await AsyncStorage.setItem('authToken', response.token);
      await AsyncStorage.setItem('userId', response.user.id);
      
      console.log('💾 Auth token and user ID stored in AsyncStorage');
      console.log('🔑 Token preview:', `${response.token.substring(0, 20)}...`);
      
      setUser(response.user);
      console.log('✅ Login successful for user:', response.user.username);
      
      if (response.isNewUser) {
        console.log('🎉 Welcome new user!');
      }
      
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Login failed';
      console.error('❌ Login error:', errorMessage);
      setError(errorMessage);
      await clearStoredAuth();
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const logout = async () => {
    try {
      setIsLoading(true);
      console.log('👋 Logging out...');
      
      await clearStoredAuth();
      setUser(null);
      setError(null);
      
      console.log('✅ Logout successful');
    } catch (error) {
      console.error('❌ Logout error:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const clearError = () => {
    setError(null);
  };

  const value: AuthContextType = {
    user,
    isLoading,
    isAuthenticated: !!user,
    error,
    login,
    logout,
    clearError,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};