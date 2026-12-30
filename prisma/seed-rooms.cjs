const { PrismaClient, Prisma } = require("@prisma/client");
const prisma = new PrismaClient();

async function main() {
  const plans = [
    { name: "GHS 200 Rate", rate: new Prisma.Decimal("200"), first: 1, last: 5 },
    { name: "GHS 250 Rate", rate: new Prisma.Decimal("250"), first: 6, last: 10 }
  ];

  for (const plan of plans) {
    let category = await prisma.roomCategory.findFirst({ where: { name: plan.name } });
    if (!category) {
      category = await prisma.roomCategory.create({
        data: { name: plan.name, nightlyRate: plan.rate, description: null, bedType: null, active: true }
      });
    } else {
      category = await prisma.roomCategory.update({
        where: { id: category.id },
        data: { nightlyRate: plan.rate, active: true }
      });
    }

    for (let number = plan.first; number <= plan.last; number += 1) {
      const roomNumber = String(number);
      const existing = await prisma.room.findUnique({ where: { roomNumber } });
      if (!existing) {
        await prisma.room.create({
          data: { roomNumber, categoryId: category.id, nightlyRate: plan.rate, status: "AVAILABLE", description: null, imageUrl: null, amenities: [] }
        });
      } else {
        const bookingCount = await prisma.booking.count({ where: { roomId: existing.id } });
        if (bookingCount === 0 && existing.categoryId !== category.id) {
          await prisma.room.update({ where: { id: existing.id }, data: { categoryId: category.id, nightlyRate: plan.rate } });
        }
      }
    }
  }

  const count = await prisma.room.count();
  console.log(`MARVIC room inventory ready: ${count} room records.`);
}

main()
  .catch(error => {
    console.error("MARVIC room inventory setup failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
