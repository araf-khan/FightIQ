// backend/src/routes/predictions.ts
import express from 'express';

const router = express.Router();

// GET /api/predictions/user/:userId - Get user's predictions
router.get('/user/:userId', async (req: any, res: any) => {
  try {
    const { userId } = req.params;
    const { eventId, status } = req.query;
    
    console.log(`🎯 Getting predictions for user ${userId}...`);
    
    const whereClause: any = { userId };
    
    // Filter by event if specified
    if (eventId) {
      whereClause.fight = {
        eventId
      };
    }
    
    // Filter by completion status
    if (status === 'completed') {
      whereClause.points = { not: null };
    } else if (status === 'pending') {
      whereClause.points = null;
    }
    
    const predictions = await req.prisma.prediction.findMany({
      where: whereClause,
      include: {
        fight: {
          include: {
            event: {
              select: {
                id: true,
                name: true,
                date: true
              }
            }
          }
        }
      },
      orderBy: {
        createdAt: 'desc'
      }
    });

    console.log(`✅ Found ${predictions.length} predictions`);
    res.json(predictions);
  } catch (error) {
    console.error('❌ Error fetching predictions:', error);
    res.status(500).json({ error: 'Failed to fetch predictions' });
  }
});

// GET /api/predictions/fight/:fightId - Get all predictions for a fight
router.get('/fight/:fightId', async (req: any, res: any) => {
  try {
    const { fightId } = req.params;
    console.log(`🥊 Getting predictions for fight ${fightId}...`);
    
    const predictions = await req.prisma.prediction.findMany({
      where: { fightId },
      include: {
        user: {
          select: {
            id: true,
            username: true,
            avatar: true
          }
        }
      },
      orderBy: {
        confidence: 'desc'
      }
    });

    // Calculate prediction distribution
    const fighter1Count = predictions.filter((p: { prediction: string; }) => p.prediction === 'fighter1').length;
    const fighter2Count = predictions.filter((p: { prediction: string; }) => p.prediction === 'fighter2').length;
    const total = predictions.length;

    const stats = {
      predictions,
      distribution: {
        fighter1: {
          count: fighter1Count,
          percentage: total > 0 ? Math.round((fighter1Count / total) * 100) : 0
        },
        fighter2: {
          count: fighter2Count,
          percentage: total > 0 ? Math.round((fighter2Count / total) * 100) : 0
        },
        total
      }
    };

    console.log(`✅ Found ${predictions.length} predictions for fight`);
    res.json(stats);
  } catch (error) {
    console.error('❌ Error fetching fight predictions:', error);
    res.status(500).json({ error: 'Failed to fetch fight predictions' });
  }
});

// POST /api/predictions - Create new prediction
router.post('/', async (req: any, res: any) => {
  try {
    const { userId, fightId, prediction, confidence } = req.body;
    
    console.log('🎯 Creating prediction:', req.body);
    
    if (!userId || !fightId || !prediction || !confidence) {
      return res.status(400).json({ 
        error: 'Missing required fields', 
        required: ['userId', 'fightId', 'prediction', 'confidence'] 
      });
    }

    if (!['fighter1', 'fighter2'].includes(prediction)) {
      return res.status(400).json({ 
        error: 'Invalid prediction', 
        validValues: ['fighter1', 'fighter2'] 
      });
    }

    if (confidence < 1 || confidence > 5) {
      return res.status(400).json({ 
        error: 'Invalid confidence level', 
        validRange: '1-5' 
      });
    }

    // Check if fight exists and hasn't started
    const fight = await req.prisma.fight.findUnique({
      where: { id: fightId },
      include: {
        event: true
      }
    });

    if (!fight) {
      return res.status(404).json({ error: 'Fight not found' });
    }

    if (fight.isCompleted) {
      return res.status(400).json({ error: 'Cannot predict on completed fight' });
    }

    // Check if event has already started (optional - you might want this check)
    // if (fight.event.date < new Date()) {
    //   return res.status(400).json({ error: 'Cannot predict on fights that have already started' });
    // }
    
    const newPrediction = await req.prisma.prediction.create({
      data: {
        userId,
        fightId,
        prediction,
        confidence
      },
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
        },
        user: {
          select: {
            username: true
          }
        }
      }
    });

    console.log(`✅ Prediction created: ${newPrediction.user.username} picked ${prediction} with confidence ${confidence}`);
    res.status(201).json(newPrediction);
  } catch (error:any) {
    console.error('❌ Error creating prediction:', error);
    if (error.code === 'P2002') {
      res.status(400).json({ error: 'You have already made a prediction for this fight' });
    } else {
      res.status(500).json({ error: 'Failed to create prediction' });
    }
  }
});

// PUT /api/predictions/:id - Update existing prediction
router.put('/:id', async (req: any, res: any) => {
  try {
    const { id } = req.params;
    const { prediction, confidence } = req.body;
    
    console.log(`✏️ Updating prediction ${id}:`, req.body);
    
    if (prediction && !['fighter1', 'fighter2'].includes(prediction)) {
      return res.status(400).json({ 
        error: 'Invalid prediction', 
        validValues: ['fighter1', 'fighter2'] 
      });
    }

    if (confidence && (confidence < 1 || confidence > 5)) {
      return res.status(400).json({ 
        error: 'Invalid confidence level', 
        validRange: '1-5' 
      });
    }

    // Check if prediction exists and fight hasn't completed
    const existingPrediction = await req.prisma.prediction.findUnique({
      where: { id },
      include: {
        fight: true
      }
    });

    if (!existingPrediction) {
      return res.status(404).json({ error: 'Prediction not found' });
    }

    if (existingPrediction.fight.isCompleted) {
      return res.status(400).json({ error: 'Cannot update prediction for completed fight' });
    }

    if (existingPrediction.points !== null) {
      return res.status(400).json({ error: 'Cannot update prediction that has already been scored' });
    }
    
    const updateData: any = {};
    if (prediction) updateData.prediction = prediction;
    if (confidence) updateData.confidence = confidence;
    
    const updatedPrediction = await req.prisma.prediction.update({
      where: { id },
      data: updateData,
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
        },
        user: {
          select: {
            username: true
          }
        }
      }
    });

    console.log(`✅ Prediction updated for ${updatedPrediction.user.username}`);
    res.json(updatedPrediction);
  } catch (error) {
    console.error('❌ Error updating prediction:', error);
    res.status(500).json({ error: 'Failed to update prediction' });
  }
});

// DELETE /api/predictions/:id - Delete prediction
router.delete('/:id', async (req: any, res: any) => {
  try {
    const { id } = req.params;
    console.log(`🗑️ Deleting prediction ${id}...`);
    
    // Check if prediction exists and fight hasn't completed
    const existingPrediction = await req.prisma.prediction.findUnique({
      where: { id },
      include: {
        fight: true
      }
    });

    if (!existingPrediction) {
      return res.status(404).json({ error: 'Prediction not found' });
    }

    if (existingPrediction.fight.isCompleted) {
      return res.status(400).json({ error: 'Cannot delete prediction for completed fight' });
    }

    if (existingPrediction.points !== null) {
      return res.status(400).json({ error: 'Cannot delete prediction that has already been scored' });
    }
    
    await req.prisma.prediction.delete({
      where: { id }
    });

    console.log('✅ Prediction deleted');
    res.json({ message: 'Prediction deleted successfully' });
  } catch (error) {
    console.error('❌ Error deleting prediction:', error);
    res.status(500).json({ error: 'Failed to delete prediction' });
  }
});

// GET /api/predictions/event/:eventId/summary - Get prediction summary for event
router.get('/event/:eventId/summary', async (req: any, res: any) => {
  try {
    const { eventId } = req.params;
    console.log(`📊 Getting prediction summary for event ${eventId}...`);
    
    const event = await req.prisma.uFCEvent.findUnique({
      where: { id: eventId },
      include: {
        fights: {
          include: {
            predictions: {
              include: {
                user: {
                  select: {
                    username: true,
                    avatar: true
                  }
                }
              }
            }
          },
          orderBy: {
            fightOrder: 'asc'
          }
        }
      }
    });

    if (!event) {
      return res.status(404).json({ error: 'Event not found' });
    }

    const summary = {
      event: {
        id: event.id,
        name: event.name,
        date: event.date,
        location: event.location
      },
      totalFights: event.fights.length,
      totalPredictions: event.fights.reduce((sum: any, fight: { predictions: string | any[]; }) => sum + fight.predictions.length, 0),
      fights: event.fights.map((fight: { id: any; fighter1Name: any; fighter2Name: any; isMainEvent: any; isCompleted: any; predictions: { length: any; filter: (arg0: { (p: any): boolean; (p: any): boolean; }) => { (): any; new(): any; length: any; }; }; }) => ({
        id: fight.id,
        fighter1Name: fight.fighter1Name,
        fighter2Name: fight.fighter2Name,
        isMainEvent: fight.isMainEvent,
        isCompleted: fight.isCompleted,
        predictionCount: fight.predictions.length,
        distribution: {
          fighter1: fight.predictions.filter(p => p.prediction === 'fighter1').length,
          fighter2: fight.predictions.filter(p => p.prediction === 'fighter2').length
        }
      }))
    };

    console.log(`✅ Generated summary for ${event.name}`);
    res.json(summary);
  } catch (error) {
    console.error('❌ Error generating prediction summary:', error);
    res.status(500).json({ error: 'Failed to generate prediction summary' });
  }
});

export default router;