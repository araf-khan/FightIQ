export const mockLeaderboardData = {
  leaderboard: [
    {
      id: '1',
      username: 'FightFan123',
      totalPoints: 1250,
      totalPicks: 45,
      correctPicks: 32,
      winPercentage: 71.1,
      globalRank: 1,
      rank: 1,
    },
    {
      id: '2', 
      username: 'UFCExpert',
      totalPoints: 1180,
      totalPicks: 42,
      correctPicks: 29,
      winPercentage: 69.0,
      globalRank: 2,
      rank: 2,
    },
    {
      id: '3',
      username: 'KnockoutKing',
      totalPoints: 1050,
      totalPicks: 38,
      correctPicks: 26,
      winPercentage: 68.4,
      globalRank: 3,
      rank: 3,
    },
    {
      id: '4',
      username: 'SubmissionSage',
      totalPoints: 980,
      totalPicks: 35,
      correctPicks: 24,
      winPercentage: 68.6,
      globalRank: 4,
      rank: 4,
    },
    {
      id: '5',
      username: 'CasualFan',
      totalPoints: 780,
      totalPicks: 30,
      correctPicks: 20,
      winPercentage: 66.7,
      globalRank: 5,
      rank: 5,
    },
    {
      id: '6',
      username: 'FightNerd',
      totalPoints: 720,
      totalPicks: 28,
      correctPicks: 18,
      winPercentage: 64.3,
      globalRank: 6,
      rank: 6,
    },
    {
      id: '7',
      username: 'OctagonOracle',
      totalPoints: 680,
      totalPicks: 26,
      correctPicks: 17,
      winPercentage: 65.4,
      globalRank: 7,
      rank: 7,
    },
    {
      id: '8',
      username: 'WarriorWatcher',
      totalPoints: 650,
      totalPicks: 25,
      correctPicks: 16,
      winPercentage: 64.0,
      globalRank: 8,
      rank: 8,
    },
    {
      id: '9',
      username: 'ChampChaser',
      totalPoints: 620,
      totalPicks: 24,
      correctPicks: 15,
      winPercentage: 62.5,
      globalRank: 9,
      rank: 9,
    },
    {
      id: '10',
      username: 'FightPredictor',
      totalPoints: 580,
      totalPicks: 23,
      correctPicks: 14,
      winPercentage: 60.9,
      globalRank: 10,
      rank: 10,
    },
    {
      id: '11',
      username: 'TitleTracker',
      totalPoints: 520,
      totalPicks: 22,
      correctPicks: 13,
      winPercentage: 59.1,
      globalRank: 11,
      rank: 11,
    },
    {
      id: '12',
      username: 'BeltBelver',
      totalPoints: 480,
      totalPicks: 21,
      correctPicks: 12,
      winPercentage: 57.1,
      globalRank: 12,
      rank: 12,
    },
    {
      id: '13',
      username: 'FinishFinder',
      totalPoints: 450,
      totalPicks: 20,
      correctPicks: 12,
      winPercentage: 60.0,
      globalRank: 13,
      rank: 13,
    },
    {
      id: '14',
      username: 'CardConnoisseur',
      totalPoints: 420,
      totalPicks: 19,
      correctPicks: 11,
      winPercentage: 57.9,
      globalRank: 14,
      rank: 14,
    },
    {
      id: 'dev-user-123', // Your dev user
      username: 'DevUser',
      totalPoints: 340,
      totalPicks: 25,
      correctPicks: 18,
      winPercentage: 72.0,
      globalRank: 15,
      rank: 15,
    },
    {
      id: '16',
      username: 'NewFighter',
      totalPoints: 320,
      totalPicks: 18,
      correctPicks: 10,
      winPercentage: 55.6,
      globalRank: 16,
      rank: 16,
    },
    {
      id: '17',
      username: 'RookieRanker',
      totalPoints: 280,
      totalPicks: 16,
      correctPicks: 9,
      winPercentage: 56.3,
      globalRank: 17,
      rank: 17,
    },
    {
      id: '18',
      username: 'UpcomingExpert',
      totalPoints: 250,
      totalPicks: 15,
      correctPicks: 8,
      winPercentage: 53.3,
      globalRank: 18,
      rank: 18,
    },
  ],
  pagination: {
    limit: 50,
    offset: 0,
    total: 150,
  }
};

export const mockFriendsData = [
  {
    id: '2',
    username: 'UFCExpert',
    totalPoints: 1180,
    totalPicks: 42,
    correctPicks: 29,
    winPercentage: 69.0,
    globalRank: 2,
    rank: 1, // Rank among friends
  },
  {
    id: 'dev-user-123',
    username: 'DevUser',
    totalPoints: 340,
    totalPicks: 25,
    correctPicks: 18,
    winPercentage: 72.0,
    globalRank: 15,
    rank: 2, // Rank among friends
  },
  {
    id: '5',
    username: 'CasualFan',
    totalPoints: 280,
    totalPicks: 20,
    correctPicks: 12,
    winPercentage: 60.0,
    globalRank: 25,
    rank: 3, // Rank among friends
  },
  {
    id: '6',
    username: 'FightNerd',
    totalPoints: 720,
    totalPicks: 28,
    correctPicks: 18,
    winPercentage: 64.3,
    globalRank: 6,
    rank: 4, // Rank among friends
  }
];

export const mockFriendRequests = [
  {
    id: 'req1',
    senderId: '16',
    receiverId: 'dev-user-123',
    status: 'pending' as const,
    createdAt: new Date().toISOString(),
    sender: {
      id: '16',
      username: 'NewFighter',
      email: 'new@example.com',
    },
    receiver: {
      id: 'dev-user-123',
      username: 'DevUser',
      email: 'dev@example.com',
    }
  },
  {
    id: 'req2',
    senderId: '17',
    receiverId: 'dev-user-123',
    status: 'pending' as const,
    createdAt: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(), // 1 day ago
    sender: {
      id: '17',
      username: 'RookieRanker',
      email: 'rookie@example.com',
    },
    receiver: {
      id: 'dev-user-123',
      username: 'DevUser',
      email: 'dev@example.com',
    }
  }
];

export const mockSentRequests = [
  {
    id: 'sent1',
    senderId: 'dev-user-123',
    receiverId: '18',
    status: 'pending' as const,
    createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(), // 2 hours ago
    sender: {
      id: 'dev-user-123',
      username: 'DevUser',
      email: 'dev@example.com',
    },
    receiver: {
      id: '18',
      username: 'UpcomingExpert',
      email: 'upcoming@example.com',
    }
  }
];

export const mockLeaderboardStats = {
  totalActiveUsers: 1247,
  totalPredictions: 15680,
  completedPredictions: 12340,
  averageStats: {
    points: 450,
    winPercentage: 65.2,
    predictionsPerUser: 12.6,
  },
  records: {
    highestPoints: 1250,
    bestWinPercentage: 95.5,
    mostPredictions: 85,
  }
};