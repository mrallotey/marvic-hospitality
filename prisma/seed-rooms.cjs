const { PrismaClient, Prisma } = require("@prisma/client");
const prisma = new PrismaClient();

async function main() {
  const plans = [
    { name: "Standard Room · Single Bed", rate: new Prisma.Decimal("200"), first: 1, last: 5, bedType: "Single bed", description: "Standard room with a single bed.", imageUrl: "https://images.unsplash.com/photo-1775595224323-94a84b9be802?auto=format&fit=crop&w=1400&q=85" },
    { name: "Premium Room · Double Bed", rate: new Prisma.Decimal("250"), first: 6, last: 10, bedType: "Double bed", description: "Premium room with a double bed.", imageUrl: "https://images.pexels.com/photos/15271518/pexels-photo-15271518/free-photo-of-hotel-double-bed.jpeg?auto=compress&cs=tinysrgb&w=1400" }
  ];

  for (const plan of plans) {
    let category = await prisma.roomCategory.findFirst({ where: { nightlyRate: plan.rate } });
    if (!category) {
      category = await prisma.roomCategory.create({
        data: { name: plan.name, nightlyRate: plan.rate, description: plan.description, bedType: plan.bedType, active: true }
      });
    } else {
      category = await prisma.roomCategory.update({ where: { id: category.id }, data: { name: plan.name, description: plan.description, bedType: plan.bedType, nightlyRate: plan.rate } });
    }

    for (let number = plan.first; number <= plan.last; number += 1) {
      const roomNumber = String(number);
      const existing = await prisma.room.findUnique({ where: { roomNumber } });
      if (!existing) {
        await prisma.room.create({
          data: { roomNumber, categoryId: category.id, nightlyRate: plan.rate, status: "AVAILABLE", description: plan.description, imageUrl: plan.imageUrl, amenities: [] }
        });
      } else {
        const bookingCount = await prisma.booking.count({ where: { roomId: existing.id } });
        if (bookingCount === 0) {
          await prisma.room.update({ where: { id: existing.id }, data: { categoryId: category.id, ...(existing.nightlyRate === null ? { nightlyRate: plan.rate } : {}), ...(existing.imageUrl === null ? { imageUrl: plan.imageUrl } : {}), ...(existing.description === null ? { description: plan.description } : {}) } });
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
