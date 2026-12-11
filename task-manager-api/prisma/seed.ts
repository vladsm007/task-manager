import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  await prisma.user.findMany({ take: 1 });
}

main()
  .finally(async () => prisma.$disconnect());
