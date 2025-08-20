// backend/src/routes/users.ts (FIXED)
import express from 'express';
import { authenticateToken } from '../middleware/auth'; // Import your auth middleware

const router = express.Router();

// GET /api/users/search - Search users by username (FIXED: Now uses query parameters)
router.get('/search', authenticateToken, async (req: any, res: any) => {
  try {
    const { q } = req.query; // FIXED: Get from query parameters, not path
    
    console.log(`🔍 User search request from ${req.user.username}:`, q);
    
    if (!q || typeof q !== 'string' || q.length < 3) {
      return res.status(400).json({ 
        error: 'Search query must be at least 3 characters',
        received: q
      });
    }

    const users = await req.prisma.user.findMany({
      where: {
        username: {
          contains: q,
          mode: 'insensitive'
        },
        // Exclude the current user from search results
        NOT: {
          id: req.user.id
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
      take: 20, // Limit results
      orderBy: {
        totalPoints: 'desc' // Order by points (best players first)
      }
    });

    console.log(`✅ Found ${users.length} users matching "${q}"`);
    res.json(users);
    
  } catch (error) {
    console.error('❌ User search error:', error);
    res.status(500).json({ error: 'Search failed' });
  }
});

// GET /api/users/profile/:id - Get user profile
router.get('/profile/:id', async (req: any, res: any) => {
  try {
    const { id } = req.params;
    console.log(`👤 Getting user profile ${id}...`);
    
    const user = await req.prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        email: true,
        username: true,
        avatar: true,
        totalPoints: true,
        correctPicks: true,
        totalPicks: true,
        winPercentage: true,
        globalRank: true,
        createdAt: true,
        _count: {
          select: {
            predictions: true,
            friendships: true,
            friendOf: true
          }
        }
      }
    });

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    console.log(`✅ Found user: ${user.username}`);
    res.json(user);
  } catch (error) {
    console.error('❌ Error fetching user profile:', error);
    res.status(500).json({ error: 'Failed to fetch user profile' });
  }
});

// GET /api/users/stats/:id - Get detailed user stats
router.get('/stats/:id', async (req: any, res: any) => {
  try {
    const { id } = req.params;
    console.log(`📊 Getting user stats ${id}...`);
    
    const user = await req.prisma.user.findUnique({
      where: { id },
      include: {
        predictions: {
          include: {
            fight: {
              include: {
                event: {
                  select: {
                    name: true,
                    date: true
                  }
                }
              }
            }
          },
          orderBy: {
            createdAt: 'desc'
          },
          take: 10 // Last 10 predictions
        }
      }
    });

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Calculate additional stats
    const recentPredictions = user.predictions.filter((p: { points: null; }) => p.points !== null);
    const avgConfidence = user.predictions.length > 0 
      ? user.predictions.reduce((sum: any, p: { confidence: any; }) => sum + p.confidence, 0) / user.predictions.length 
      : 0;

    const stats = {
      user: {
        id: user.id,
        username: user.username,
        avatar: user.avatar,
        totalPoints: user.totalPoints,
        correctPicks: user.correctPicks,
        totalPicks: user.totalPicks,
        winPercentage: user.winPercentage,
        globalRank: user.globalRank
      },
      recentPredictions,
      avgConfidence: parseFloat(avgConfidence.toFixed(1)),
      totalEarnings: user.totalPoints,
      bestStreak: 0 // TODO: Calculate streak
    };

    console.log(`✅ Stats generated for: ${user.username}`);
    res.json(stats);
  } catch (error) {
    console.error('❌ Error fetching user stats:', error);
    res.status(500).json({ error: 'Failed to fetch user stats' });
  }
});

// PUT /api/users/profile/:id - Update user profile
router.put('/profile/:id', authenticateToken, async (req: any, res: any) => {
  try {
    const { id } = req.params;
    const { username, avatar } = req.body;
    
    // Verify user can only update their own profile
    if (req.user.id !== id) {
      return res.status(403).json({ error: 'Access denied' });
    }
    
    console.log(`✏️ Updating user profile ${id}:`, req.body);
    
    const updateData: any = {};
    if (username) updateData.username = username;
    if (avatar) updateData.avatar = avatar;
    
    if (Object.keys(updateData).length === 0) {
      return res.status(400).json({ error: 'No valid fields to update' });
    }
    
    const user = await req.prisma.user.update({
      where: { id },
      data: updateData,
      select: {
        id: true,
        email: true,
        username: true,
        avatar: true,
        totalPoints: true,
        correctPicks: true,
        totalPicks: true,
        winPercentage: true,
        globalRank: true
      }
    });

    console.log(`✅ User profile updated: ${user.username}`);
    res.json(user);
  } catch (error: any) {
    console.error('❌ Error updating user profile:', error);
    if (error.code === 'P2002') {
      res.status(400).json({ error: 'Username already taken' });
    } else {
      res.status(500).json({ error: 'Failed to update user profile' });
    }
  }
});

// POST /api/users - Create new user (for auth)
router.post('/', async (req: any, res: any) => {
  try {
    const { email, username, avatar } = req.body;
    
    console.log('👤 Creating new user:', { email, username });
    
    if (!email || !username) {
      return res.status(400).json({ 
        error: 'Missing required fields', 
        required: ['email', 'username'] 
      });
    }
    
    const user = await req.prisma.user.create({
      data: {
        email,
        username,
        avatar: avatar || null
      },
      select: {
        id: true,
        email: true,
        username: true,
        avatar: true,
        totalPoints: true,
        correctPicks: true,
        totalPicks: true,
        winPercentage: true,
        createdAt: true
      }
    });

    console.log(`✅ User created: ${user.username}`);
    res.status(201).json(user);
  } catch (error:any) {
    console.error('❌ Error creating user:', error);
    if (error.code === 'P2002') {
      const field = error.meta?.target?.includes('email') ? 'email' : 'username';
      res.status(400).json({ error: `${field} already exists` });
    } else {
      res.status(500).json({ error: 'Failed to create user' });
    }
  }
});

// GET /api/users/check-username - Check username availability (PUBLIC)
router.get('/check-username', async (req: any, res: any) => {
  try {
    const { username } = req.query;
    
    if (!username) {
      return res.status(400).json({ error: 'Username parameter required' });
    }

    const existingUser = await req.prisma.user.findUnique({
      where: { username: username as string }
    });

    res.json({
      available: !existingUser,
      username
    });
    
  } catch (error) {
    console.error('❌ Username check error:', error);
    res.status(500).json({ error: 'Username check failed' });
  }
});

export default router;