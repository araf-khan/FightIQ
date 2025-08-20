// backend/src/routes/auth.ts
import express from 'express';
import jwt from 'jsonwebtoken';

const router = express.Router();

// Helper function to generate JWT token
const generateJWT = (userId: string): string => {
  console.log('🔍 Generating JWT token...');
  console.log('🔍 JWT_SECRET exists:', !!process.env.JWT_SECRET);
  
  if (!process.env.JWT_SECRET) {
    console.error('❌ JWT_SECRET is not defined in environment variables');
    throw new Error('JWT_SECRET environment variable is not set');
  }
  
  console.log('✅ JWT_SECRET found, generating token...');
  
  const payload = {
    userId, 
    id: userId,  // Include both for compatibility
    iat: Math.floor(Date.now() / 1000), // Issued at
  };
  
  const options = {
    expiresIn: '30d'  // ← EXTENDED: 30 days instead of 7 days
  };
  
  const token = jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: '30d' });
  
  // Log token details for debugging
  const decoded = jwt.decode(token) as any;
  const expirationDate = new Date(decoded.exp * 1000);
  console.log('🔑 Token generated successfully');
  console.log('🔑 Token expires at:', expirationDate.toLocaleString());
  console.log('🔑 Token valid for:', options.expiresIn);
  
  return token;
};

// Test endpoint to verify auth routes are working
router.get('/test', (req: any, res: any) => {
  res.json({ 
    message: 'Auth routes are working!', 
    timestamp: new Date().toISOString() 
  });
});

// POST /api/auth/login - Simple login (create or get user) with JWT
router.post('/login', async (req: any, res: any) => {
  try {
    const { email, username } = req.body;
    
    console.log('🔐 Login attempt:', { email, username });
    
    if (!email || !username) {
      return res.status(400).json({ 
        error: 'Missing required fields', 
        required: ['email', 'username'] 
      });
    }
    
    // Try to find existing user by email
    let user = await req.prisma.user.findUnique({
      where: { email },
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
        createdAt: true
      }
    });

    let isNewUser = false;

    if (user) {
      console.log(`✅ Existing user logged in: ${user.username}`);
    } else {
      // Create new user
      user = await req.prisma.user.create({
        data: {
          email,
          username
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
          globalRank: true,
          createdAt: true
        }
      });
      
      isNewUser = true;
      console.log(`✅ New user created: ${user.username}`);
    }

    // Generate JWT token
    const token = generateJWT(user.id);
    console.log(`🔑 JWT token generated for user: ${user.username}`);

    // Return user data with token
    const response = {
      user,
      token,
      isNewUser,
      message: isNewUser ? 'Welcome! Your account has been created.' : 'Welcome back!'
    };

    res.status(isNewUser ? 201 : 200).json(response);

  } catch (error: any) {
    console.error('❌ Error during login:', error);
    if (error.code === 'P2002') {
      // Username already exists, try with a modified username
      const { email, username } = req.body;
      const randomSuffix = Math.floor(Math.random() * 1000);
      const newUsername = `${username}${randomSuffix}`;
      
      try {
        const user = await req.prisma.user.create({
          data: {
            email,
            username: newUsername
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
            globalRank: true,
            createdAt: true
          }
        });
        
        // Generate JWT token for new user
        const token = generateJWT(user.id);
        
        console.log(`✅ New user created with modified username: ${user.username}`);
        res.status(201).json({ 
          user, 
          token,
          isNewUser: true,
          message: `Username was taken, created account as ${newUsername}`
        });
      } catch (retryError: any) {
        console.error('❌ Error creating user with modified username:', retryError);
        res.status(500).json({ error: 'Failed to create user account' });
      }
    } else {
      res.status(500).json({ error: 'Login failed' });
    }
  }
});

// GET /api/auth/me/:userId - Get current user info (protected route)
router.get('/me/:userId', async (req: any, res: any) => {
  try {
    const { userId } = req.params;
    console.log(`👤 Getting current user info for ${userId}...`);
    
    const user = await req.prisma.user.findUnique({
      where: { id: userId },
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
            friendships: true
          }
        }
      }
    });

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    console.log(`✅ Found user: ${user.username}`);
    res.json(user);
  } catch (error: any) {
    console.error('❌ Error fetching user info:', error);
    res.status(500).json({ error: 'Failed to fetch user info' });
  }
});

// POST /api/auth/refresh - Refresh JWT token (optional but recommended)
router.post('/refresh', async (req: any, res: any) => {
  try {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];
    
    if (!token) {
      return res.status(401).json({ error: 'Refresh token required' });
    }

    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET!) as any;
      
      // Verify user still exists
      const user = await req.prisma.user.findUnique({
        where: { id: decoded.userId || decoded.id }
      });

      if (!user) {
        return res.status(401).json({ error: 'User not found' });
      }

      // Generate new token
      const newToken = generateJWT(user.id);
      
      res.json({ 
        token: newToken,
        message: 'Token refreshed successfully'
      });

    } catch (jwtError) {
      console.error('❌ JWT verification failed during refresh:', jwtError);
      res.status(403).json({ error: 'Invalid token' });
    }

  } catch (error) {
    console.error('❌ Token refresh error:', error);
    res.status(500).json({ error: 'Token refresh failed' });
  }
});

// POST /api/auth/logout - Logout (optional, mainly for client-side cleanup)
router.post('/logout', (req: any, res: any) => {
  // In JWT, logout is mainly handled client-side by removing the token
  // You could implement a token blacklist here if needed
  console.log('👋 User logged out');
  res.json({ message: 'Logged out successfully' });
});

export default router;