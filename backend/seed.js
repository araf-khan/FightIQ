// Save this as backend/quickSeed.js and run: node quickSeed.js
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function quickSeed() {
  console.log('🌱 Adding test data...');
  
  try {
    // Delete existing test data
    await prisma.fight.deleteMany({});
    await prisma.uFCEvent.deleteMany({});
    
    // Create test event
    const event = await prisma.uFCEvent.create({
      data: {
        name: 'UFC 300: Test Event',
        date: new Date('2024-12-31T20:00:00Z'),
        location: 'Las Vegas, Nevada',
        isCompleted: false,
      },
    });
    
    console.log(`✅ Created event: ${event.name}`);
    
    // Create test fights
    await prisma.fight.createMany({
      data: [
        {
          eventId: event.id,
          fighter1Name: 'Jon Jones',
          fighter2Name: 'Tom Aspinall',
          fighter1Odds: -150,
          fighter2Odds: 120,
          weightClass: 'Heavyweight',
          isMainEvent: true,
          fightOrder: 1,
        },
        {
          eventId: event.id,
          fighter1Name: 'Islam Makhachev',
          fighter2Name: 'Arman Tsarukyan',
          fighter1Odds: -200,
          fighter2Odds: 170,
          weightClass: 'Lightweight',
          isMainEvent: false,
          fightOrder: 2,
        },
      ],
    });
    
    console.log('✅ Created test fights');
    
    // Create past event
    const pastEvent = await prisma.uFCEvent.create({
      data: {
        name: 'UFC 299: Past Event',
        date: new Date('2024-01-15T20:00:00Z'),
        location: 'Miami, Florida',
        isCompleted: true,
      },
    });
    
    await prisma.fight.create({
      data: {
        eventId: pastEvent.id,
        fighter1Name: 'Sean O\'Malley',
        fighter2Name: 'Marlon Vera',
        weightClass: 'Bantamweight',
        isMainEvent: true,
        fightOrder: 1,
        result: 'fighter1',
        method: 'Decision',
        isCompleted: true,
      },
    });
    
    console.log('✅ Test data created successfully!');
    
    // Verify data
    const events = await prisma.uFCEvent.findMany({
      include: { fights: true }
    });
    
    console.log(`📊 Total events: ${events.length}`);
    events.forEach(event => {
      console.log(`   - ${event.name} (${event.fights.length} fights)`);
    });
    
  } catch (error) {
    console.error('❌ Seeding failed:', error);
  } finally {
    await prisma.$disconnect();
  }
}

quickSeed();