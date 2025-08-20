// backend/createTestUser.js - Optional script to create a test user
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function createTestUser() {
  console.log('👤 Creating test user...');
  
  try {
    // Check if test user already exists
    const existingUser = await prisma.user.findUnique({
      where: { email: 'test@example.com' }
    });

    if (existingUser) {
      console.log('✅ Test user already exists:', existingUser.username);
      console.log(`   📧 Email: ${existingUser.email}`);
      console.log(`   🆔 ID: ${existingUser.id}`);
      return existingUser;
    }

    // Create new test user
    const testUser = await prisma.user.create({
      data: {
        email: 'test@example.com',
        username: 'testfighter',
        totalPoints: 250,
        correctPicks: 8,
        totalPicks: 15,
        winPercentage: (8 / 15) * 100,
        globalRank: 42,
      },
    });

    console.log('✅ Test user created successfully!');
    console.log(`   👤 Username: ${testUser.username}`);
    console.log(`   📧 Email: ${testUser.email}`);
    console.log(`   🏆 Points: ${testUser.totalPoints}`);
    console.log(`   📊 Win Rate: ${testUser.winPercentage.toFixed(1)}%`);
    console.log(`   📈 Rank: #${testUser.globalRank}`);
    console.log('');
    console.log('🔐 You can now login with:');
    console.log('   Email: test@example.com');
    console.log('   Username: testfighter');

    return testUser;
  } catch (error) {
    console.error('❌ Error creating test user:', error);
  } finally {
    await prisma.$disconnect();
  }
}

createTestUser();