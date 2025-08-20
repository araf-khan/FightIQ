// backend/src/middleware/auth.ts
import jwt from 'jsonwebtoken';
import { Request, Response, NextFunction } from 'express';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export const authenticateToken = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];
    
    console.log('🔍 Auth middleware - Token:', token ? 'Present' : 'Missing');

    if (!token) {
      console.log('❌ No token provided');
      res.status(401).json({ error: 'Access token required' });
      return;
    }

    if (!process.env.JWT_SECRET) {
      console.error('❌ JWT_SECRET not configured');
      res.status(500).json({ error: 'Server configuration error' });
      return;
    }

    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET) as any;
      console.log('✅ Token decoded successfully:', decoded.userId || decoded.id);
      
      const user = await prisma.user.findUnique({
        where: {
          id: decoded.userId || decoded.id
        },
        select: {
          id: true,
          username: true,
          email: true,
        }
      });

      if (!user) {
        console.log('❌ User not found for token');
        res.status(401).json({ error: 'User not found' });
        return;
      }

      // Attach user to request
      (req as any).user = user;
      console.log('✅ User authenticated:', user.username);
      next();

    } catch (jwtError) {
      console.error('❌ JWT verification failed:', jwtError);
      if (jwtError instanceof jwt.TokenExpiredError) {
        res.status(401).json({ error: 'Token expired' });
      } else if (jwtError instanceof jwt.JsonWebTokenError) {
        res.status(403).json({ error: 'Invalid token' });
      } else {
        res.status(403).json({ error: 'Token verification failed' });
      }
      return;
    }

  } catch (error) {
    console.error('❌ Auth middleware error:', error);
    res.status(500).json({ error: 'Authentication failed' });
    return;
  }
};