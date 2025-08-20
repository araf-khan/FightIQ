// mobile/src/config/index.ts

// API Configuration
export const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:3000';

// Note: Make sure your backend is running on the correct port
// For iOS simulator: use 'http://localhost:3000'
// For Android emulator: use 'http://10.0.2.2:3000'
// For physical device: use your computer's IP address, e.g., 'http://192.168.1.100:3000'

// App Configuration
export const APP_CONFIG = {
  appName: 'UFC Predictions',
  version: '1.0.0',
  
  // Pagination
  defaultPageSize: 20,
  
  // Cache times (in milliseconds)
  cacheTime: 5 * 60 * 1000, // 5 minutes
  staleTime: 2 * 60 * 1000, // 2 minutes
  
  // UI Configuration
  confidenceLevels: {
    min: 1,
    max: 5,
    default: 3,
  },
  
  // Points calculation
  pointsPerConfidenceLevel: 10,
};

// Feature Flags
export const FEATURES = {
  enablePushNotifications: true,
  enableAchievements: false,
  enableSocialSharing: false,
  enableDetailedStats: true,
};

// API Endpoints
export const API_ENDPOINTS = {
  // Auth
  login: '/users/login',
  logout: '/users/logout',
  profile: '/users/profile',
  
  // Events
  events: '/events',
  eventDetails: (id: string) => `/events/${id}`,
  
  // Predictions
  predictions: '/predictions',
  userPredictions: (userId: string) => `/predictions/user/${userId}`,
  eventPredictions: (eventId: string) => `/predictions/event/${eventId}`,
  predictionStats: (userId: string) => `/predictions/stats/${userId}`,
  leaderboard: '/predictions/leaderboard',
  
  // Fighters
  fighters: '/fighters',
  fighterDetails: (id: string) => `/fighters/${id}`,
};

// Storage Keys
export const STORAGE_KEYS = {
  authToken: '@ufc_predictions_auth_token',
  user: '@ufc_predictions_user',
  userId: '@ufc_predictions_user_id',
  preferences: '@ufc_predictions_preferences',
};

// Date Formats
export const DATE_FORMATS = {
  display: 'MMM DD, YYYY',
  api: 'YYYY-MM-DD',
  time: 'h:mm A',
  full: 'MMM DD, YYYY h:mm A',
};