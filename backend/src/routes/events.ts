// backend/src/routes/events.ts
import express from 'express';

const router = express.Router();

// GET /api/events - Get all events with fights
router.get('/', async (req: any, res: any) => {
  try {
    console.log('📅 Getting events...');
    
    const events = await req.prisma.uFCEvent.findMany({
      include: {
        fights: {
          orderBy: {
            fightOrder: 'asc'
          }
        },
        _count: {
          select: {
            fights: true
          }
        }
      },
      orderBy: {
        date: 'asc'
      }
    });

    console.log(`✅ Found ${events.length} events`);
    res.json(events);
  } catch (error: any) {
    console.error('❌ Error fetching events:', error);
    res.status(500).json({ error: 'Failed to fetch events' });
  }
});

// GET /api/events/upcoming - Get upcoming events only
router.get('/upcoming', async (req: any, res: any) => {
  try {
    console.log('📅 Getting upcoming events...');
    
    const upcomingEvents = await req.prisma.uFCEvent.findMany({
      where: {
        date: {
          gte: new Date()
        },
        isCompleted: false
      },
      include: {
        fights: {
          orderBy: {
            fightOrder: 'asc'
          }
        },
        _count: {
          select: {
            fights: true
          }
        }
      },
      orderBy: {
        date: 'asc'
      }
    });

    console.log(`✅ Found ${upcomingEvents.length} upcoming events`);
    res.json(upcomingEvents);
  } catch (error: any) {
    console.error('❌ Error fetching upcoming events:', error);
    res.status(500).json({ error: 'Failed to fetch upcoming events' });
  }
});

// GET /api/events/:id - Get specific event with fights
router.get('/:id', async (req: any, res: any) => {
  try {
    const { id } = req.params;
    console.log(`📅 Getting event ${id}...`);
    
    const event = await req.prisma.uFCEvent.findUnique({
      where: { id },
      include: {
        fights: {
          orderBy: {
            fightOrder: 'asc'
          },
          include: {
            predictions: {
              select: {
                id: true,
                prediction: true,
                confidence: true,
                points: true,
                user: {
                  select: {
                    username: true
                  }
                }
              }
            }
          }
        }
      }
    });

    if (!event) {
      return res.status(404).json({ error: 'Event not found' });
    }

    console.log(`✅ Found event: ${event.name}`);
    res.json(event);
  } catch (error: any) {
    console.error('❌ Error fetching event:', error);
    res.status(500).json({ error: 'Failed to fetch event' });
  }
});



// POST /api/events - Create new event
router.post('/', async (req: any, res: any) => {
  try {
    console.log('📝 Creating event with data:', req.body);
    
    const { name, date, location, poster } = req.body;
    
    if (!name || !date || !location) {
      return res.status(400).json({ 
        error: 'Missing required fields', 
        required: ['name', 'date', 'location'] 
      });
    }
    
    const event = await req.prisma.uFCEvent.create({
      data: {
        name,
        date: new Date(date),
        location,
        poster: poster || null
      }
    });

    console.log('✅ Event created:', event.name);
    res.status(201).json(event);
  } catch (error: any) {
    console.error('❌ Error creating event:', error);
    res.status(500).json({ error: 'Failed to create event' });
  }
});

// POST /api/events/:id/fights - Add fight to event
router.post('/:id/fights', async (req: any, res: any) => {
  try {
    const { id } = req.params;
    const { 
      fighter1Name, 
      fighter2Name, 
      fighter1Odds, 
      fighter2Odds, 
      weightClass, 
      isMainEvent, 
      fightOrder 
    } = req.body;
    
    console.log(`🥊 Adding fight to event ${id}:`, req.body);
    
    if (!fighter1Name || !fighter2Name || !fightOrder) {
      return res.status(400).json({ 
        error: 'Missing required fields', 
        required: ['fighter1Name', 'fighter2Name', 'fightOrder'] 
      });
    }

    // Check if event exists
    const event = await req.prisma.uFCEvent.findUnique({
      where: { id }
    });

    if (!event) {
      return res.status(404).json({ error: 'Event not found' });
    }
    
    const fight = await req.prisma.fight.create({
      data: {
        eventId: id,
        fighter1Name,
        fighter2Name,
        fighter1Odds: fighter1Odds || null,
        fighter2Odds: fighter2Odds || null,
        weightClass: weightClass || null,
        isMainEvent: isMainEvent || false,
        fightOrder
      }
    });

    console.log('✅ Fight created:', `${fighter1Name} vs ${fighter2Name}`);
    res.status(201).json(fight);
  } catch (error: any) {
    console.error('❌ Error creating fight:', error);
    res.status(500).json({ error: 'Failed to create fight' });
  }
});

// PUT /api/events/:eventId/fights/:fightId/result - Update fight result
router.put('/:eventId/fights/:fightId/result', async (req: any, res: any) => {
  try {
    const { fightId } = req.params;
    const { result, method, round, time } = req.body;
    
    console.log(`🏆 Updating fight ${fightId} result:`, req.body);
    
    if (!result || !['fighter1', 'fighter2', 'draw', 'no_contest'].includes(result)) {
      return res.status(400).json({ 
        error: 'Invalid result', 
        validValues: ['fighter1', 'fighter2', 'draw', 'no_contest'] 
      });
    }
    
    const fight = await req.prisma.fight.update({
      where: { id: fightId },
      data: {
        result,
        method: method || null,
        round: round || null,
        time: time || null,
        isCompleted: true
      },
      include: {
        predictions: {
          include: {
            user: true
          }
        }
      }
    });

    // Calculate points for all predictions
    if (result !== 'no_contest') {
      for (const prediction of fight.predictions) {
        const isCorrect = prediction.prediction === result;
        const points = isCorrect ? prediction.confidence * 10 : 0;
        
        // Update prediction with points
        await req.prisma.prediction.update({
          where: { id: prediction.id },
          data: { points }
        });

        // Update user stats
        await req.prisma.user.update({
          where: { id: prediction.userId },
          data: {
            totalPoints: { increment: points },
            totalPicks: { increment: 1 },
            correctPicks: { increment: isCorrect ? 1 : 0 }
          }
        });
      }

      // Recalculate win percentages for all users who made predictions
      const userIds = [...new Set(fight.predictions.map((p: { userId: any; }) => p.userId))];
      for (const userId of userIds) {
        const user = await req.prisma.user.findUnique({
          where: { id: userId }
        });
        
        if (user && user.totalPicks > 0) {
          const winPercentage = (user.correctPicks / user.totalPicks) * 100;
          await req.prisma.user.update({
            where: { id: userId },
            data: { winPercentage }
          });
        }
      }
    }

    console.log('✅ Fight result updated and points calculated');
    res.json(fight);
  } catch (error: any) {
    console.error('❌ Error updating fight result:', error);
    res.status(500).json({ error: 'Failed to update fight result' });
  }
});

// GET /api/events/test - Simple test endpoint
router.get('/test', async (req: any, res: any) => {
  res.json({ 
    message: 'Events route is working!', 
    timestamp: new Date().toISOString() 
  });
});

export default router;