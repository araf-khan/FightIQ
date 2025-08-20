// backend/routes/friends.ts

import { Router, Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { authenticateToken } from '../middleware/auth';

const router = Router();
const prisma = new PrismaClient();

// Simple interface for search query
interface SearchQuery {
  q?: string;
  page?: string;
  limit?: string;
}

router.use(authenticateToken);
// GET /api/friends/search - Use standard Express types
router.get('/search', authenticateToken, async (req: Request, res: Response) => {
  try {
    const { q, page = '1', limit = '20' } = req.query as SearchQuery;
    
    // Cast req to access user property added by auth middleware
    const currentUserId = (req as any).user?.id;
    
    console.log('🔍 Search request:', { q, page, limit, currentUserId });

    if (!currentUserId) {
      res.status(401).json({ error: 'Authentication required' });
      return; // Important: return void, don't return res.status()
    }

    if (!q || q.length < 1) {
      res.json([]);
      return;
    }

    const pageNum = parseInt(page, 10);
    const limitNum = parseInt(limit, 10);

    if (isNaN(pageNum) || isNaN(limitNum) || pageNum < 1 || limitNum < 1 || limitNum > 100) {
      res.status(400).json({ error: 'Invalid pagination parameters' });
      return;
    }

    // Search for users
    const users = await prisma.user.findMany({
      where: {
        AND: [
          {
            username: {
              contains: q,
              mode: 'insensitive'
            }
          },
          {
            id: {
              not: currentUserId
            }
          }
        ]
      },
      select: {
        id: true,
        username: true,
        email: true,
        avatar: true,
        totalPoints: true,
        correctPicks: true,
        totalPicks: true,
        winPercentage: true,
        globalRank: true,
        createdAt: true,
      },
      take: limitNum,
      skip: (pageNum - 1) * limitNum,
      orderBy: {
        totalPoints: 'desc'
      }
    });

    console.log('🔍 Search results:', users.length, 'users found for query:', q);
    
    users.forEach(user => {
      console.log(`  - ${user.username} (${user.totalPoints} points)`);
    });

    res.json(users);

  } catch (error) {
    console.error('❌ Search error:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    res.status(500).json({ 
      error: 'Search failed',
      details: process.env.NODE_ENV === 'development' ? errorMessage : undefined
    });
  }
});

// Apply the same pattern to other routes
router.get('/:userId', async (req: Request, res: Response) => {
  try {
    const { userId } = req.params;
    
    const friendships = await prisma.friendship.findMany({
      where: {
        AND: [
          {
            OR: [
              { userId: userId },
              { friendId: userId }
            ]
          },
          {
            status: 'accepted'
          }
        ]
      },
      include: {
        user: {
          select: {
            id: true,
            username: true,
            email: true,
            avatar: true,
            totalPoints: true,
            correctPicks: true,
            totalPicks: true,
            winPercentage: true,
            globalRank: true,
          }
        },
        friend: {
          select: {
            id: true,
            username: true,
            email: true,
            avatar: true,
            totalPoints: true,
            correctPicks: true,
            totalPicks: true,
            winPercentage: true,
            globalRank: true,
          }
        }
      }
    });

    const friends = friendships.map(friendship => {
      return friendship.userId === userId ? friendship.friend : friendship.user;
    });

    console.log(`👥 Found ${friends.length} friends for user ${userId}`);
    res.json(friends);

  } catch (error) {
    console.error('❌ Get friends error:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    res.status(500).json({ 
      error: 'Failed to get friends',
      details: process.env.NODE_ENV === 'development' ? errorMessage : undefined
    });
  }
});

router.post('/request', authenticateToken, async (req: Request, res: Response) => {
  try {
    const { senderId, receiverId } = req.body;
    const currentUserId = (req as any).user?.id;

    if (!currentUserId || currentUserId !== senderId) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    if (senderId === receiverId) {
      res.status(400).json({ error: 'Cannot send friend request to yourself' });
      return;
    }

    const existingFriendship = await prisma.friendship.findFirst({
      where: {
        OR: [
          { userId: senderId, friendId: receiverId },
          { userId: receiverId, friendId: senderId }
        ]
      }
    });

    if (existingFriendship) {
      if (existingFriendship.status === 'accepted') {
        res.status(400).json({ error: 'Users are already friends' });
        return;
      } else if (existingFriendship.status === 'pending') {
        res.status(400).json({ error: 'Friend request already exists' });
        return;
      }
    }

    const friendRequest = await prisma.friendship.create({
      data: {
        userId: senderId,
        friendId: receiverId,
        status: 'pending'
      },
      include: {
        user: {
          select: {
            id: true,
            username: true,
            email: true,
          }
        },
        friend: {
          select: {
            id: true,
            username: true,
            email: true,
          }
        }
      }
    });

    console.log(`📨 Friend request sent from ${senderId} to ${receiverId}`);
    
    const response = {
      id: friendRequest.id,
      senderId: friendRequest.userId,
      receiverId: friendRequest.friendId,
      status: friendRequest.status,
      createdAt: friendRequest.createdAt.toISOString(),
      sender: friendRequest.user,
      receiver: friendRequest.friend
    };

    res.status(201).json(response);

  } catch (error) {
    console.error('❌ Send friend request error:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    res.status(500).json({ 
      error: 'Failed to send friend request',
      details: process.env.NODE_ENV === 'development' ? errorMessage : undefined
    });
  }
});

//GET /api/friends/requests/pending/:userId - Get pending friend requests (received)
router.get('/requests/pending/:userId', authenticateToken, async (req: Request, res: Response) => {
  try {
    const { userId } = req.params;
    const currentUserId = (req as any).user?.id;

    // Verify user can only see their own pending requests
    if (!currentUserId || currentUserId !== userId) {
      res.status(403).json({ error: 'Access denied' });
      return;
    }

    console.log(`📬 Getting pending requests for user: ${userId}`);

    // Find friendships where this user is the friendId (receiver) and status is pending
    const pendingRequests = await prisma.friendship.findMany({
      where: {
        friendId: userId,  // This user is the receiver
        status: 'pending'
      },
      include: {
        user: {  // The sender
          select: {
            id: true,
            username: true,
            email: true,
            avatar: true,
            totalPoints: true,
            winPercentage: true
          }
        },
        friend: {  // The receiver (current user)
          select: {
            id: true,
            username: true,
            email: true,
            avatar: true
          }
        }
      },
      orderBy: {
        createdAt: 'desc'
      }
    });

    // Transform to match the expected FriendRequest format
    const formattedRequests = pendingRequests.map(friendship => ({
      id: friendship.id,
      senderId: friendship.userId,
      receiverId: friendship.friendId,
      status: friendship.status.toUpperCase(), // Convert to uppercase to match frontend expectations
      createdAt: friendship.createdAt.toISOString(),
      sender: friendship.user,
      receiver: friendship.friend
    }));

    console.log(`✅ Found ${formattedRequests.length} pending requests for user ${userId}`);
    res.json(formattedRequests);

  } catch (error) {
    console.error('❌ Get pending requests error:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    res.status(500).json({ 
      error: 'Failed to fetch pending requests',
      details: process.env.NODE_ENV === 'development' ? errorMessage : undefined
    });
  }
});

// GET /api/friends/requests/sent/:userId - Get sent friend requests
router.get('/requests/sent/:userId', authenticateToken, async (req: Request, res: Response) => {
  try {
    const { userId } = req.params;
    const currentUserId = (req as any).user?.id;

    // Verify user can only see their own sent requests
    if (!currentUserId || currentUserId !== userId) {
      res.status(403).json({ error: 'Access denied' });
      return;
    }

    console.log(`📤 Getting sent requests for user: ${userId}`);

    // Find friendships where this user is the userId (sender) and status is pending
    const sentRequests = await prisma.friendship.findMany({
      where: {
        userId: userId,  // This user is the sender
        status: 'pending'
      },
      include: {
        user: {  // The sender (current user)
          select: {
            id: true,
            username: true,
            email: true,
            avatar: true
          }
        },
        friend: {  // The receiver
          select: {
            id: true,
            username: true,
            email: true,
            avatar: true,
            totalPoints: true,
            winPercentage: true
          }
        }
      },
      orderBy: {
        createdAt: 'desc'
      }
    });

    // Transform to match the expected FriendRequest format
    const formattedRequests = sentRequests.map(friendship => ({
      id: friendship.id,
      senderId: friendship.userId,
      receiverId: friendship.friendId,
      status: friendship.status.toUpperCase(), // Convert to uppercase to match frontend expectations
      createdAt: friendship.createdAt.toISOString(),
      sender: friendship.user,
      receiver: friendship.friend
    }));

    console.log(`✅ Found ${formattedRequests.length} sent requests for user ${userId}`);
    res.json(formattedRequests);

  } catch (error) {
    console.error('❌ Get sent requests error:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    res.status(500).json({ 
      error: 'Failed to fetch sent requests',
      details: process.env.NODE_ENV === 'development' ? errorMessage : undefined
    });
  }
});

// POST /api/friends/request/:requestId/accept - Accept friend request
router.post('/request/:requestId/accept', authenticateToken, async (req: Request, res: Response) => {
  try {
    const { requestId } = req.params;
    const currentUserId = (req as any).user?.id;

    console.log(`✅ Accepting friend request: ${requestId}`);

    // Find the friendship/friend request
    const friendship = await prisma.friendship.findUnique({
      where: { id: requestId },
      include: {
        user: true,
        friend: true
      }
    });

    if (!friendship) {
      res.status(404).json({ error: 'Friend request not found' });
      return;
    }

    // Verify the current user is the receiver (friendId)
    if (friendship.friendId !== currentUserId) {
      res.status(403).json({ error: 'Access denied - you can only accept requests sent to you' });
      return;
    }

    if (friendship.status !== 'pending') {
      res.status(400).json({ error: 'Friend request is not pending' });
      return;
    }

    // Update the friendship status to accepted
    const updatedFriendship = await prisma.friendship.update({
      where: { id: requestId },
      data: { 
        status: 'accepted',
        updatedAt: new Date()
      },
      include: {
        user: true,
        friend: true
      }
    });

    console.log(`✅ Friend request accepted: ${updatedFriendship.user.username} and ${updatedFriendship.friend.username} are now friends`);
    
    res.json({ 
      message: 'Friend request accepted successfully',
      friendship: {
        id: updatedFriendship.id,
        status: updatedFriendship.status,
        user1: updatedFriendship.user.username,
        user2: updatedFriendship.friend.username
      }
    });

  } catch (error) {
    console.error('❌ Accept friend request error:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    res.status(500).json({ 
      error: 'Failed to accept friend request',
      details: process.env.NODE_ENV === 'development' ? errorMessage : undefined
    });
  }
});

// DELETE /api/friends/request/:requestId - Decline friend request
router.delete('/request/:requestId', authenticateToken, async (req: Request, res: Response) => {
  try {
    const { requestId } = req.params;
    const currentUserId = (req as any).user?.id;

    console.log(`❌ Declining friend request: ${requestId}`);

    // Find the friendship/friend request
    const friendship = await prisma.friendship.findUnique({
      where: { id: requestId },
      include: {
        user: true,
        friend: true
      }
    });

    if (!friendship) {
      res.status(404).json({ error: 'Friend request not found' });
      return;
    }

    // Verify the current user is either sender or receiver
    if (friendship.userId !== currentUserId && friendship.friendId !== currentUserId) {
      res.status(403).json({ error: 'Access denied' });
      return;
    }

    // Delete the friendship record (decline/cancel the request)
    await prisma.friendship.delete({
      where: { id: requestId }
    });

    console.log(`✅ Friend request declined/cancelled: ${requestId}`);
    res.json({ message: 'Friend request declined successfully' });

  } catch (error) {
    console.error('❌ Decline friend request error:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    res.status(500).json({ 
      error: 'Failed to decline friend request',
      details: process.env.NODE_ENV === 'development' ? errorMessage : undefined
    });
  }
});

// DELETE /api/friends/:userId/:friendId - Remove friend
router.delete('/:userId/:friendId', authenticateToken, async (req: Request, res: Response) => {
  try {
    const { userId, friendId } = req.params;
    const currentUserId = (req as any).user?.id;

    // Verify user can only remove their own friends
    if (!currentUserId || currentUserId !== userId) {
      res.status(403).json({ error: 'Access denied' });
      return;
    }

    console.log(`🗑️ Removing friendship between ${userId} and ${friendId}`);

    // Remove the friendship (it could be in either direction)
    const deletedFriendship = await prisma.friendship.deleteMany({
      where: {
        OR: [
          { userId: userId, friendId: friendId, status: 'accepted' },
          { userId: friendId, friendId: userId, status: 'accepted' }
        ]
      }
    });

    if (deletedFriendship.count === 0) {
      res.status(404).json({ error: 'Friendship not found' });
      return;
    }

    console.log(`✅ Friendship removed successfully`);
    res.json({ message: 'Friend removed successfully' });

  } catch (error) {
    console.error('❌ Remove friend error:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    res.status(500).json({ 
      error: 'Failed to remove friend',
      details: process.env.NODE_ENV === 'development' ? errorMessage : undefined
    });
  }
});

// GET /api/friends/test - Test endpoint to verify all routes are working
router.get('/test', authenticateToken, (req: Request, res: Response) => {
  const currentUser = (req as any).user;
  res.json({ 
    message: 'Friends routes are working!', 
    user: currentUser?.username || 'Unknown',
    timestamp: new Date().toISOString(),
    availableRoutes: [
      'GET /api/friends/search?q=query - Search users',
      'GET /api/friends/:userId - Get friends list',
      'GET /api/friends/requests/pending/:userId - Get pending requests',
      'GET /api/friends/requests/sent/:userId - Get sent requests',
      'POST /api/friends/request - Send friend request',
      'POST /api/friends/request/:id/accept - Accept request',
      'DELETE /api/friends/request/:id - Decline request',
      'DELETE /api/friends/:userId/:friendId - Remove friend'
    ]
  });
});

export default router;