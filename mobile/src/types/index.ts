// mobile/src/types/index.ts (UPDATED - Enhanced Leaderboard Types)

// Core entity types
export interface UFCEvent {
  id: string;
  name: string;
  date: string;
  location: string;
  poster?: string;
  isCompleted: boolean;
  createdAt: string;
  fights: Fight[];
  _count: {
    fights: number;
  };
}

export interface Fight {
  id: string;
  eventId: string;
  fighter1Name: string;
  fighter2Name: string;
  fighter1Odds?: number;
  fighter2Odds?: number;
  weightClass?: string;
  isMainEvent: boolean;
  fightOrder: number;
  result?: string;
  method?: string;
  round?: number;
  time?: string;
  isCompleted: boolean;
  predictions?: any[];
}

export interface User {
  id: string;
  email: string;
  username: string;
  avatar?: string;
  totalPoints: number;
  correctPicks: number;
  totalPicks: number;
  winPercentage: number;
  globalRank?: number;
  createdAt: string;
  _count?: {
    predictions: number;
    friendships: number;
    friendOf?: number;
  };
}

export interface Prediction {
  id: string;
  userId: string;
  fightId: string;
  prediction: 'fighter1' | 'fighter2';
  confidence: number; // 1-5
  points?: number;
  createdAt: string;
  fight?: {
    id: string;
    fighter1Name: string;
    fighter2Name: string;
    isMainEvent: boolean;
    isCompleted: boolean;
    result?: string;
    event: {
      id: string;
      name: string;
      date: string;
    };
  };
  user?: {
    username: string;
  };
}

// ENHANCED: Leaderboard User type with more detailed predictions
export interface LeaderboardUser {
  id: string;
  username: string;
  avatar?: string;
  totalPoints: number;
  correctPicks: number;
  totalPicks: number;
  winPercentage: number;
  globalRank?: number;
  rank: number;
  isCurrentUser?: boolean;
  predictions?: Array<{
    fightId: string;
    prediction: 'fighter1' | 'fighter2';
    confidence: number;
    points?: number;
    fight: {
      fighter1Name: string;
      fighter2Name: string;
      isCompleted: boolean;
    };
  }>;
}

// Request/Response types
export interface CreateEventRequest {
  name: string;
  date: string;
  location: string;
  poster?: string;
}

export interface CreateFightRequest {
  fighter1Name: string;
  fighter2Name: string;
  fighter1Odds?: number;
  fighter2Odds?: number;
  weightClass?: string;
  isMainEvent?: boolean;
  fightOrder: number;
}

export interface UpdateFightResultRequest {
  result: 'fighter1' | 'fighter2' | 'draw' | 'no_contest';
  method?: string;
  round?: number;
  time?: string;
}

export interface CreateUserRequest {
  email: string;
  username: string;
  avatar?: string;
}

export interface UpdateUserRequest {
  username?: string;
  avatar?: string;
}

export interface LoginRequest {
  email: string;
  username: string;
}

export interface LoginResponse {
  user: User;
  isNewUser: boolean;
  message?: string;
  token: string;
}

export interface UsernameCheckResponse {
  username: string;
  isAvailable: boolean;
  message: string;
}

export interface CreatePredictionRequest {
  userId: string;
  fightId: string;
  prediction: 'fighter1' | 'fighter2';
  confidence: number;
}

export interface UpdatePredictionRequest {
  prediction?: 'fighter1' | 'fighter2';
  confidence?: number;
}

export interface FightPredictionsResponse {
  predictions: Array<{
    id: string;
    prediction: 'fighter1' | 'fighter2';
    confidence: number;
    points?: number;
    createdAt: string;
    user: {
      id: string;
      username: string;
      avatar?: string;
    };
  }>;
  distribution: {
    fighter1: {
      count: number;
      percentage: number;
    };
    fighter2: {
      count: number;
      percentage: number;
    };
    total: number;
  };
}

export interface EventPredictionSummary {
  event: {
    id: string;
    name: string;
    date: string;
    location: string;
  };
  totalFights: number;
  totalPredictions: number;
  fights: Array<{
    id: string;
    fighter1Name: string;
    fighter2Name: string;
    isMainEvent: boolean;
    isCompleted: boolean;
    predictionCount: number;
    distribution: {
      fighter1: number;
      fighter2: number;
    };
  }>;
}

// ENHANCED: Leaderboard Response Types with proper pagination
export interface GlobalLeaderboardResponse {
  leaderboard: LeaderboardUser[];
  pagination: {
    limit: number;
    offset: number;
    total: number;
    hasMore: boolean; // ADDED: Missing hasMore field
  };
}

export interface FriendsLeaderboardResponse {
  leaderboard: (LeaderboardUser & { isCurrentUser: boolean })[]; // ENHANCED: Explicitly typed
}

// ENHANCED: Event Leaderboard Response with event info
export interface EventLeaderboardResponse {
  leaderboard: (LeaderboardUser & {
    predictions: Array<{
      fightId: string;
      prediction: 'fighter1' | 'fighter2';
      confidence: number;
      points: number;
      fight: {
        fighter1Name: string;
        fighter2Name: string;
        isCompleted: boolean;
      };
    }>;
  })[];
  event: { // ADDED: Event information
    id: string;
    name: string;
  };
}

export interface LeaderboardStats {
  totalActiveUsers: number;
  totalPredictions: number;
  completedPredictions: number;
  averageStats: {
    points: number;
    winPercentage: number;
    predictionsPerUser: number;
  };
  records: {
    highestPoints: number;
    bestWinPercentage: number;
    mostPredictions: number;
  };
}

export interface UpdateRanksResponse {
  message: string;
  updatedUsers: number;
}

// ADDED: Leaderboard API Options Types
export interface LeaderboardOptions {
  limit?: number;
  offset?: number;
}

export interface EventLeaderboardOptions {
  limit?: number;
}

// ADDED: Leaderboard Helper Types
export interface LeaderboardTier {
  tier: string;
  color: string;
  description: string;
}

export interface RankChange {
  show: boolean;
  change: number;
  direction: 'up' | 'down' | 'same';
}

export interface PointsDifference {
  difference: number;
  direction: 'ahead' | 'behind';
}

// ADDED: Leaderboard Sort Options
export type LeaderboardSortBy = 'points' | 'winRate' | 'predictions';

// ADDED: Leaderboard Component Props
export interface LeaderboardCardProps {
  user: LeaderboardUser;
  rank?: number;
  isCurrentUser?: boolean;
  showFullStats?: boolean;
  onUserPress?: (userId: string) => void;
  showRankChange?: boolean;
  previousRank?: number;
}

export interface LeaderboardHeaderProps {
  title: string;
  subtitle?: string;
  totalUsers?: number;
  currentUserRank?: number;
  onRefresh?: () => void;
  isRefreshing?: boolean;
  showFilters?: boolean;
}

export interface RankBadgeProps {
  rank: number;
  size?: 'small' | 'medium' | 'large';
  showIcon?: boolean;
  animated?: boolean;
}

export interface LeaderboardFiltersProps {
  sortBy: LeaderboardSortBy;
  onSortChange: (sortBy: LeaderboardSortBy) => void;
  filterBy?: 'all' | 'friends' | 'recent';
  onFilterChange?: (filterBy: 'all' | 'friends' | 'recent') => void;
}

export interface LeaderboardStatsCardProps {
  stats: LeaderboardStats;
  loading?: boolean;
  onRefresh?: () => void;
}

// ADDED: Leaderboard Screen Props
export interface GlobalLeaderboardScreenProps {
  navigation: any;
  route: any;
}

export interface FriendsLeaderboardScreenProps {
  navigation: any;
  route: any;
}

export interface EventLeaderboardScreenProps {
  navigation: any;
  route: {
    params: {
      eventId: string;
      eventName?: string;
    };
  };
}

export interface UserStats {
  user: {
    id: string;
    username: string;
    avatar?: string;
    totalPoints: number;
    correctPicks: number;
    totalPicks: number;
    winPercentage: number;
    globalRank?: number;
  };
  recentPredictions: Array<{
    id: string;
    prediction: 'fighter1' | 'fighter2';
    confidence: number;
    points?: number;
    createdAt: string;
    fight: {
      id: string;
      fighter1Name: string;
      fighter2Name: string;
      isCompleted: boolean;
      event: {
        name: string;
        date: string;
      };
    };
  }>;
  avgConfidence: number;
  totalEarnings: number;
  bestStreak: number;
}

// Additional UI-specific types
export interface AppUser extends User {
  isLoggedIn: boolean;
  lastLoginDate?: string;
}

export interface EventWithUserPredictions extends UFCEvent {
  userPredictions?: Prediction[];
  canPredict?: boolean;
}

export interface FightWithPrediction extends Fight {
  userPrediction?: Prediction;
  canPredict?: boolean;
  timeUntilStart?: number;
}

// Navigation types
export type RootTabParamList = {
  Events: undefined;
  Predictions: undefined;
  Leaderboard: undefined;
  Profile: undefined;
  Friends: undefined; // ADDED: Friends tab
};

export type EventsStackParamList = {
  EventsList: undefined;
  EventDetails: { eventId: string };
  FightDetails: { fightId: string; eventId: string };
};

export type PredictionsStackParamList = {
  PredictionsList: undefined;
  MakePrediction: { fightId: string; eventId: string };
  PredictionDetails: { predictionId: string };
};

// ENHANCED: Leaderboard Stack with Event Leaderboard
export type LeaderboardStackParamList = {
  GlobalLeaderboard: undefined;
  FriendsLeaderboard: undefined;
  EventLeaderboard: { eventId: string; eventName?: string };
  LeaderboardStats: undefined; // ADDED: Stats screen
  UserProfile: { userId: string }; // ADDED: User profile from leaderboard
};

export type ProfileStackParamList = {
  ProfileMain: undefined;
  EditProfile: undefined;
  UserStats: undefined;
  Settings: undefined;
};

// ADDED: Friends Stack Navigation
export type FriendsStackParamList = {
  FriendsList: undefined;
  FindFriends: undefined;
  FriendRequests: undefined;
  UserProfile: { userId: string };
};

// Form types
export interface PredictionFormData {
  fightId: string;
  prediction: 'fighter1' | 'fighter2';
  confidence: number;
}

export interface ProfileFormData {
  username: string;
  avatar?: string;
}

export interface LoginFormData {
  email: string;
  username: string;
}

// API Response types
export interface ApiResponse<T = any> {
  data?: T;
  error?: string;
  message?: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    hasMore: boolean;
  };
}

// Loading and error states
export interface LoadingState {
  isLoading: boolean;
  error?: string;
}

export interface AsyncDataState<T> extends LoadingState {
  data?: T;
  lastUpdated?: Date;
}

// Query states for React Query
export interface QueryConfig {
  enabled?: boolean;
  refetchInterval?: number;
  staleTime?: number;
  cacheTime?: number;
}

// Component prop types
export interface BaseComponentProps {
  style?: any;
  testID?: string;
}

export interface EventCardProps extends BaseComponentProps {
  event: UFCEvent;
  onPress: (eventId: string) => void;
  showUserPredictions?: boolean;
}

export interface FightCardProps extends BaseComponentProps {
  fight: Fight;
  onPress?: (fightId: string) => void;
  showPrediction?: boolean;
  userPrediction?: Prediction;
}

export interface UserCardProps extends BaseComponentProps {
  user: LeaderboardUser;
  rank?: number;
  showStats?: boolean;
  onPress?: (userId: string) => void;
}

export interface PredictionCardProps extends BaseComponentProps {
  prediction: Prediction;
  onPress?: (predictionId: string) => void;
  onEdit?: (predictionId: string) => void;
  onDelete?: (predictionId: string) => void;
}

// Constants
export const CONFIDENCE_LEVELS = {
  1: { label: 'Very Low', color: '#f44336', emoji: '😬' },
  2: { label: 'Low', color: '#ff9800', emoji: '😐' },
  3: { label: 'Medium', color: '#ffeb3b', emoji: '🤔' },
  4: { label: 'High', color: '#4caf50', emoji: '😊' },
  5: { label: 'Very High', color: '#2196f3', emoji: '🔥' }
} as const;

export const FIGHT_RESULTS = {
  fighter1: 'Fighter 1 Wins',
  fighter2: 'Fighter 2 Wins',
  draw: 'Draw',
  no_contest: 'No Contest'
} as const;

export const PREDICTION_STATUS = {
  pending: { label: 'Pending', color: '#ff9800', icon: '⏳' },
  correct: { label: 'Correct', color: '#4caf50', icon: '✅' },
  incorrect: { label: 'Incorrect', color: '#f44336', icon: '❌' }
} as const;

// ADDED: Leaderboard Constants
export const RANK_COLORS = {
  1: '#FFD700', // Gold
  2: '#C0C0C0', // Silver
  3: '#CD7F32', // Bronze
  top10: '#4CAF50', // Green
  top100: '#2196F3', // Blue
  default: '#757575' // Gray
} as const;

export const RANK_ICONS = {
  1: '🥇',
  2: '🥈',
  3: '🥉',
  top10: '🏆',
  default: '📊'
} as const;

export const PERFORMANCE_EMOJIS = {
  excellent: '🔥', // 90%+
  great: '⭐', // 80%+
  good: '👍', // 70%+
  decent: '👌', // 60%+
  improving: '📈', // 50%+
  developing: '💪' // <50%
} as const;

// Utility types
export type ConfidenceLevel = keyof typeof CONFIDENCE_LEVELS;
export type FightResult = keyof typeof FIGHT_RESULTS;
export type PredictionStatus = keyof typeof PREDICTION_STATUS;

// Error types
export class ApiError extends Error {
  constructor(
    message: string,
    public statusCode?: number,
    public details?: any
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export class ValidationError extends Error {
  constructor(
    message: string,
    public field?: string,
    public details?: any
  ) {
    super(message);
    this.name = 'ValidationError';
  }
}

// Friends-specific types
export interface FriendRequest {
  id: string;
  senderId: string;
  receiverId: string;
  status: 'PENDING' | 'ACCEPTED' | 'DECLINED'; // UPDATED: Uppercase to match backend
  createdAt: string;
  sender: {
    id: string;
    username: string;
    email: string;
    avatar?: string; // ADDED: Avatar support
  };
  receiver: {
    id: string;
    username: string;
    email: string;
    avatar?: string; // ADDED: Avatar support
  };
}

export interface Friendship {
  id: string;
  user1Id: string;
  user2Id: string;
  createdAt: string;
  user1: LeaderboardUser;
  user2: LeaderboardUser;
}

// ADDED: Friendship Status Helper Type
export type FriendshipStatus = 'friends' | 'pending_sent' | 'pending_received' | 'none';

// ADDED: Friends API Response Types
export interface SendFriendRequestResponse {
  id: string;
  senderId: string;
  receiverId: string;
  status: string;
  createdAt: string;
  sender: {
    id: string;
    username: string;
    email: string;
  };
  receiver: {
    id: string;
    username: string;
    email: string;
  };
}