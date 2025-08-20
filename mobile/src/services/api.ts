// mobile/src/services/api.ts (Enhanced with automatic token expiration handling)
import Constants from 'expo-constants';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Alert } from 'react-native';

// API Configuration
const API_BASE_URL = __DEV__ 
  ? 'http://localhost:3000/api'
  : 'https://your-production-api.com/api';

// Helper function to get authentication token
const getAuthToken = async (): Promise<string | null> => {
  try {
    const possibleKeys = [
      'authToken',
      '@auth_token', 
      'token',
      'accessToken',
      'userToken',
      'jwt',
      'user_token'
    ];

    for (const key of possibleKeys) {
      const token = await AsyncStorage.getItem(key);
      if (token) {
        console.log('🔑 Found auth token with key:', key);
        return token;
      }
    }

    console.log('⚠️ No auth token found in AsyncStorage');
    return null;
  } catch (error) {
    console.error('❌ Error getting auth token:', error);
    return null;
  }
};

// Helper to clear expired auth data and show user-friendly message
const handleTokenExpiration = async () => {
  try {
    console.log('⏰ Handling token expiration...');
    
    // Clear all auth data
    await AsyncStorage.multiRemove(['authToken', 'userId']);
    
    // Show user-friendly alert
    Alert.alert(
      'Session Expired',
      'Your login session has expired. Please log in again.',
      [{ text: 'OK' }]
    );
    
    console.log('✅ Expired auth data cleared');
    
    // You could also trigger a navigation to login screen here
    // NavigationService.navigate('Auth');
    
  } catch (error) {
    console.error('❌ Error handling token expiration:', error);
  }
};

// Check if token is expired before making requests
const isTokenExpired = (token: string): boolean => {
  try {
    const payload = JSON.parse(atob(token.split('.')[1]));
    const exp = payload.exp;
    const now = Math.floor(Date.now() / 1000);
    
    if (exp && exp < now) {
      console.log('⏰ Token is expired');
      return true;
    }
    
    return false;
  } catch (error) {
    console.log('❌ Could not decode token, treating as expired');
    return true;
  }
};

// Default headers for all requests
const getDefaultHeaders = async (): Promise<Record<string, string>> => {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };

  const token = await getAuthToken();
  if (token) {
    // Check if token is expired before using it
    if (isTokenExpired(token)) {
      console.log('⏰ Token expired, clearing and skipping request');
      await handleTokenExpiration();
      throw new Error('SESSION_EXPIRED');
    }
    
    headers['Authorization'] = `Bearer ${token}`;
    console.log('🔑 Added Authorization header to request');
  } else {
    console.log('⚠️ Making unauthenticated request - no token available');
  }

  return headers;
};

// Generic API request function with enhanced token expiration handling
export const apiRequest = async <T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> => {
  const url = `${API_BASE_URL}${endpoint}`;
  
  try {
    const defaultHeaders = await getDefaultHeaders();
    
    const config: RequestInit = {
      headers: {
        ...defaultHeaders,
        ...options.headers,
      },
      ...options,
    };

    console.log(`🌐 API Request: ${config.method || 'GET'} ${url}`);
    
    const response = await fetch(url, config);
    
    console.log(`📥 API Response Status: ${response.status}`);
    
    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      const errorMessage = errorData.error || `HTTP ${response.status}: ${response.statusText}`;
      
      console.error(`❌ API Error Response:`, errorData);
      
      // Handle authentication errors
      if (response.status === 401 || response.status === 403) {
        console.log('🔒 Authentication error detected');
        
        if (errorMessage.includes('expired') || 
            errorMessage.includes('verification failed') || 
            errorMessage.includes('invalid') || 
            errorMessage.includes('token')) {
          console.log('⏰ Token issue detected, handling expiration...');
          await handleTokenExpiration();
          throw new Error('SESSION_EXPIRED');
        }
      }
      
      throw new Error(errorMessage);
    }

    const data = await response.json();
    console.log(`✅ API Response Success: ${endpoint}`, Array.isArray(data) ? `${data.length} items` : 'data received');
    return data;
    
  } catch (error) {
    console.error(`❌ API Error: ${endpoint}`, error);
    
    // Handle session expiration gracefully
    if (error instanceof Error && error.message === 'SESSION_EXPIRED') {
      // Don't re-throw this error, just return empty data or handle appropriately
      throw new Error('Please login again to continue');
    }
    
    throw error;
  }
};

// GET request helper
export const apiGet = <T>(endpoint: string, params?: Record<string, any>): Promise<T> => {
  const queryString = params 
    ? '?' + new URLSearchParams(
        Object.entries(params).reduce((acc, [key, value]) => {
          acc[key] = String(value);
          return acc;
        }, {} as Record<string, string>)
      ).toString()
    : '';
  
  return apiRequest<T>(`${endpoint}${queryString}`, {
    method: 'GET',
  });
};

// POST request helper
export const apiPost = <T>(endpoint: string, data?: any): Promise<T> => {
  return apiRequest<T>(endpoint, {
    method: 'POST',
    body: data ? JSON.stringify(data) : undefined,
  });
};

// PUT request helper
export const apiPut = <T>(endpoint: string, data?: any): Promise<T> => {
  return apiRequest<T>(endpoint, {
    method: 'PUT',
    body: data ? JSON.stringify(data) : undefined,
  });
};

// DELETE request helper
export const apiDelete = <T>(endpoint: string): Promise<T> => {
  return apiRequest<T>(endpoint, {
    method: 'DELETE',
  });
};

// Manual function to clear auth (useful for logout)
export const clearAuth = async (): Promise<void> => {
  await AsyncStorage.multiRemove(['authToken', 'userId']);
  console.log('🗑️ Auth data cleared manually');
};

// Debug helper to check auth status
export const debugAuthStatus = async (): Promise<void> => {
  console.log('🔍 Debugging auth status...');
  
  try {
    const token = await getAuthToken();
    console.log('🔑 Auth token status:', token ? 'Present' : 'Missing');
    
    if (token) {
      console.log('🔑 Token preview:', `${token.substring(0, 20)}...`);
      console.log('🔑 Token expired:', isTokenExpired(token));
    }
    
    const allKeys = await AsyncStorage.getAllKeys();
    console.log('📦 All AsyncStorage keys:', allKeys);
    
  } catch (error) {
    console.error('❌ Auth debug failed:', error);
  }
};

export { API_BASE_URL };