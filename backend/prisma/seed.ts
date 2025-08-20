import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  // Create sample UFC event
  const sampleEvent = await prisma.uFCEvent.create({
    data: {
      name: "UFC 300: Sample Event",
      date: new Date('2024-12-31T22:00:00Z'),
      location: "Las Vegas, Nevada",
      poster: "https://example.com/ufc300-poster.jpg",
      fights: {
        create: [
          {
            fighter1Name: "Jon Jones",
            fighter2Name: "Stipe Miocic",
            fighter1Odds: -150,
            fighter2Odds: 130,
            weightClass: "Heavyweight",
            isMainEvent: true,
            fightOrder: 1
          },
          {
            fighter1Name: "Islam Makhachev",
            fighter2Name: "Charles Oliveira",
            fighter1Odds: -120,
            fighter2Odds: 100,
            weightClass: "Lightweight",
            isMainEvent: false,
            fightOrder: 2
          }
        ]
      }
    }
  });

  console.log('Sample data created:', { event: sampleEvent.name });
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });