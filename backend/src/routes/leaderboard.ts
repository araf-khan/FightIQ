// backend/src/routes/leaderboard.ts (FIXED - Proper Error Handling)
import express from 'express';
import { authenticateToken } from '../middleware/auth';

const router = express.Router();

// Helper function to safely get error message
const getErrorMessage = (error: unknown): string => {
  if (error instanceof Error) {
    return error.message;
  }
  if (typeof error === 'string') {
    return error;
  }
  return 'Unknown error occurred';
};

// GET /api/leaderboard/global - Global leaderboard (PUBLIC)
router.get('/global', async (req: any, res: any) => {
  try {
    const { limit = 50, offset = 0 } = req.query;
    console.log(`🏆 Getting global leaderboard (limit: ${limit}, offset: ${offset})...`);
    
    const limitNum = Math.min(parseInt(limit as string) || 50, 100); // Cap at 100
    const offsetNum = Math.max(parseInt(offset as string) || 0, 0);
    
    const users = await req.prisma.user.findMany({
      where: {
        totalPicks: {
          gt: 0 // Only users who have made predictions
        }
      },
      select: {
        id: true,
        username: true,
        avatar: true,
        totalPoints: true,
        correctPicks: true,
        totalPicks: true,
        winPercentage: true,
        globalRank: true
      },
      orderBy: [
        { totalPoints: 'desc' },
        { winPercentage: 'desc' },
        { totalPicks: 'desc' }
      ],
      take: limitNum,
      skip: offsetNum
    });

    // Get total count for pagination
    const totalCount = await req.prisma.user.count({
      where: {
        totalPicks: {
          gt: 0
        }
      }
    });

    // Add rank to each user based on their position in the result
    const leaderboard = users.map((user: any, index: number) => ({
      ...user,
      rank: offsetNum + index + 1
    }));

    console.log(`✅ Generated global leaderboard with ${users.length} users`);
    res.json({
      leaderboard,
      pagination: {
        limit: limitNum,
        offset: offsetNum,
        total: totalCount,
        hasMore: offsetNum + limitNum < totalCount
      }
    });
  } catch (error) {
    console.error('❌ Error fetching global leaderboard:', error);
    const errorMessage = getErrorMessage(error);
    res.status(500).json({ 
      error: 'Failed to fetch global leaderboard',
      details: process.env.NODE_ENV === 'development' ? errorMessage : undefined
    });
  }
});

// GET /api/leaderboard/friends/:userId - Friends leaderboard (PROTECTED)
router.get('/friends/:userId', authenticateToken, async (req: any, res: any) => {
  try {
    const { userId } = req.params;
    const currentUserId = (req as any).user?.id;
    
    console.log(`👥 Getting friends leaderboard for user ${userId}...`);
    
    // Verify user can only access their own friends leaderboard
    if (currentUserId !== userId) {
      return res.status(403).json({ error: 'Access denied - can only view your own friends leaderboard' });
    }
    
    // Get user's friends
    const friendships = await req.prisma.friendship.findMany({
      where: {
        OR: [
          { userId: userId, status: 'accepted' },
          { friendId: userId, status: 'accepted' }
        ]
      },
      include: {
        user: {
          select: {
            id: true,
            username: true,
            avatar: true,
            totalPoints: true,
            correctPicks: true,
            totalPicks: true,
            winPercentage: true
          }
        },
        friend: {
          select: {
            id: true,
            username: true,
            avatar: true,
            totalPoints: true,
            correctPicks: true,
            totalPicks: true,
            winPercentage: true
          }
        }
      }
    });

    // Extract friend user objects
    const friends = friendships.map((friendship: { userId: any; friend: any; user: any; }) => 
      friendship.userId === userId ? friendship.friend : friendship.user
    );

    // Add the current user to the list
    const currentUser = await req.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        username: true,
        avatar: true,
        totalPoints: true,
        correctPicks: true,
        totalPicks: true,
        winPercentage: true
      }
    });

    if (currentUser) {
      friends.push(currentUser);
    }

    // Filter users who have made predictions and sort
    const leaderboard = friends
      .filter((user: { totalPicks: number; }) => user.totalPicks > 0)
      .sort((a: { totalPoints: number; winPercentage: number; totalPicks: number; }, b: { totalPoints: number; winPercentage: number; totalPicks: number; }) => {
        if (b.totalPoints !== a.totalPoints) return b.totalPoints - a.totalPoints;
        if (b.winPercentage !== a.winPercentage) return b.winPercentage - a.winPercentage;
        return b.totalPicks - a.totalPicks;
      })
      .map((user: { id: any; }, index: number) => ({
        ...user,
        rank: index + 1,
        isCurrentUser: user.id === userId
      }));

    console.log(`✅ Generated friends leaderboard with ${leaderboard.length} users`);
    res.json({ leaderboard });
  } catch (error) {
    console.error('❌ Error fetching friends leaderboard:', error);
    const errorMessage = getErrorMessage(error);
    res.status(500).json({ 
      error: 'Failed to fetch friends leaderboard',
      details: process.env.NODE_ENV === 'development' ? errorMessage : undefined
    });
  }
});

// GET /api/leaderboard/event/:eventId - Event-specific leaderboard (PUBLIC)
router.get('/event/:eventId', async (req: any, res: any) => {
  try {
    const { eventId } = req.params;
    const { limit = 50 } = req.query;
    console.log(`🎯 Getting event leaderboard for event ${eventId}...`);
    
    const limitNum = Math.min(parseInt(limit as string) || 50, 100);
    
    // First, verify the event exists
    const event = await req.prisma.uFCEvent.findUnique({
      where: { id: eventId },
      select: { id: true, name: true }
    });
    
    if (!event) {
      return res.status(404).json({ error: 'Event not found' });
    }
    
    // Get all predictions for this event
    const predictions = await req.prisma.prediction.findMany({
      where: {
        fight: {
          eventId: eventId
        },
        points: {
          not: null // Only completed predictions
        }
      },
      include: {
        user: {
          select: {
            id: true,
            username: true,
            avatar: true
          }
        },
        fight: {
          select: {
            fighter1Name: true,
            fighter2Name: true,
            isCompleted: true
          }
        }
      }
    });

    // Group by user and calculate totals
    const userStats = new Map();

    predictions.forEach((prediction: { user: { id: any; }; points: number; fightId: any; prediction: any; confidence: any; fight: any; }) => {
      const userId = prediction.user.id;
      if (!userStats.has(userId)) {
        userStats.set(userId, {
          user: prediction.user,
          totalPoints: 0,
          correctPicks: 0,
          totalPicks: 0,
          predictions: []
        });
      }

      const stats = userStats.get(userId);
      stats.totalPoints += prediction.points || 0;
      stats.totalPicks += 1;
      if (prediction.points && prediction.points > 0) {
        stats.correctPicks += 1;
      }
      stats.predictions.push({
        fightId: prediction.fightId,
        prediction: prediction.prediction,
        confidence: prediction.confidence,
        points: prediction.points,
        fight: prediction.fight
      });
    });

    // Convert to array and sort
    const leaderboard = Array.from(userStats.values())
      .map(stats => ({
        ...stats.user,
        totalPoints: stats.totalPoints,
        correctPicks: stats.correctPicks,
        totalPicks: stats.totalPicks,
        winPercentage: stats.totalPicks > 0 ? (stats.correctPicks / stats.totalPicks) * 100 : 0,
        predictions: stats.predictions
      }))
      .sort((a, b) => {
        if (b.totalPoints !== a.totalPoints) return b.totalPoints - a.totalPoints;
        if (b.winPercentage !== a.winPercentage) return b.winPercentage - a.winPercentage;
        return b.totalPicks - a.totalPicks;
      })
      .slice(0, limitNum)
      .map((user, index) => ({
        ...user,
        rank: index + 1
      }));

    console.log(`✅ Generated event leaderboard with ${leaderboard.length} users`);
    res.json({ 
      leaderboard,
      event: {
        id: event.id,
        name: event.name
      }
    });
  } catch (error) {
    console.error('❌ Error fetching event leaderboard:', error);
    const errorMessage = getErrorMessage(error);
    res.status(500).json({ 
      error: 'Failed to fetch event leaderboard',
      details: process.env.NODE_ENV === 'development' ? errorMessage : undefined
    });
  }
});

// GET /api/leaderboard/stats - Overall leaderboard statistics (PUBLIC)
router.get('/stats', async (req: any, res: any) => {
  try {
    console.log('📊 Getting leaderboard statistics...');
    
    const stats = await req.prisma.user.aggregate({
      where: {
        totalPicks: {
          gt: 0
        }
      },
      _count: {
        id: true
      },
      _avg: {
        totalPoints: true,
        winPercentage: true,
        totalPicks: true
      },
      _max: {
        totalPoints: true,
        winPercentage: true,
        totalPicks: true
      }
    });

    const totalPredictions = await req.prisma.prediction.count();
    const completedPredictions = await req.prisma.prediction.count({
      where: {
        points: {
          not: null
        }
      }
    });

    const leaderboardStats = {
      totalActiveUsers: stats._count.id,
      totalPredictions,
      completedPredictions,
      averageStats: {
        points: Math.round(stats._avg.totalPoints || 0),
        winPercentage: Math.round((stats._avg.winPercentage || 0) * 10) / 10,
        predictionsPerUser: Math.round(stats._avg.totalPicks || 0)
      },
      records: {
        highestPoints: stats._max.totalPoints || 0,
        bestWinPercentage: Math.round((stats._max.winPercentage || 0) * 10) / 10,
        mostPredictions: stats._max.totalPicks || 0
      }
    };

    console.log('✅ Generated leaderboard statistics');
    res.json(leaderboardStats);
  } catch (error) {
    console.error('❌ Error fetching leaderboard statistics:', error);
    const errorMessage = getErrorMessage(error);
    res.status(500).json({ 
      error: 'Failed to fetch leaderboard statistics',
      details: process.env.NODE_ENV === 'development' ? errorMessage : undefined
    });
  }
});

// POST /api/leaderboard/update-ranks - Update global ranks (PROTECTED - admin function)
router.post('/update-ranks', authenticateToken, async (req: any, res: any) => {
  try {
    console.log('🔄 Updating global ranks...');
    
    // Note: You might want to add admin check here
    // const currentUser = (req as any).user;
    // if (!currentUser.isAdmin) {
    //   return res.status(403).json({ error: 'Admin access required' });
    // }
    
    const users = await req.prisma.user.findMany({
      where: {
        totalPicks: {
          gt: 0
        }
      },
      select: {
        id: true,
        totalPoints: true,
        winPercentage: true,
        totalPicks: true
      },
      orderBy: [
        { totalPoints: 'desc' },
        { winPercentage: 'desc' },
        { totalPicks: 'desc' }
      ]
    });

    // Update ranks in batches for better performance
    const batchSize = 100;
    let updatedCount = 0;
    
    for (let i = 0; i < users.length; i += batchSize) {
      const batch = users.slice(i, i + batchSize);
      const updatePromises = batch.map((user: { id: any; }, index: number) => 
        req.prisma.user.update({
          where: { id: user.id },
          data: { globalRank: i + index + 1 }
        })
      );
      
      await Promise.all(updatePromises);
      updatedCount += batch.length;
      console.log(`✅ Updated ranks for ${updatedCount}/${users.length} users...`);
    }

    console.log(`✅ Updated ranks for ${users.length} users`);
    res.json({ 
      message: 'Global ranks updated successfully',
      updatedUsers: users.length
    });
  } catch (error) {
    console.error('❌ Error updating global ranks:', error);
    const errorMessage = getErrorMessage(error);
    res.status(500).json({ 
      error: 'Failed to update global ranks',
      details: process.env.NODE_ENV === 'development' ? errorMessage : undefined
    });
  }
});

// GET /api/leaderboard/test - Test endpoint (PROTECTED)
router.get('/test', authenticateToken, (req: any, res: any) => {
  const currentUser = (req as any).user;
  res.json({ 
    message: 'Leaderboard routes are working!', 
    user: currentUser?.username || 'Unknown',
    timestamp: new Date().toISOString(),
    availableRoutes: [
      'GET /api/leaderboard/global - Global leaderboard (PUBLIC)',
      'GET /api/leaderboard/friends/:userId - Friends leaderboard (PROTECTED)', 
      'GET /api/leaderboard/event/:eventId - Event leaderboard (PUBLIC)',
      'GET /api/leaderboard/stats - Statistics (PUBLIC)',
      'POST /api/leaderboard/update-ranks - Update ranks (PROTECTED)',
      'GET /api/leaderboard/test - This endpoint (PROTECTED)'
    ]
  });
});

export default router;