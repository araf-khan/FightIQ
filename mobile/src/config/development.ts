// mobile/src/config/development.ts
export const DEV_CONFIG = {
  AUTO_LOGIN: true,
  DEV_USER: {
    id: 'dev-user-123',
    email: 'developer@app.com',
    username: 'DevUser',
    totalPicks: 25,
    correctPicks: 18,
    winPercentage: 72.0,
    totalPoints: 340,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    // Add any other User fields your type requires
  }
};