const { PrismaClient } = require("@prisma/client");

const prisma = new PrismaClient();

async function main() {
  await prisma.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS "VideoNote" (
      "id" TEXT NOT NULL,
      "userId" TEXT NOT NULL,
      "videoId" TEXT NOT NULL,
      "content" TEXT NOT NULL DEFAULT '',
      "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT "VideoNote_pkey" PRIMARY KEY ("id")
    );
  `);

  await prisma.$executeRawUnsafe(`
    CREATE UNIQUE INDEX IF NOT EXISTS "VideoNote_userId_videoId_key"
      ON "VideoNote"("userId", "videoId");
  `);

  await prisma.$executeRawUnsafe(`
    ALTER TABLE "VideoNote"
      DROP CONSTRAINT IF EXISTS "VideoNote_userId_fkey",
      ADD CONSTRAINT "VideoNote_userId_fkey"
        FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  `);

  await prisma.$executeRawUnsafe(`
    ALTER TABLE "VideoNote"
      DROP CONSTRAINT IF EXISTS "VideoNote_videoId_fkey",
      ADD CONSTRAINT "VideoNote_videoId_fkey"
        FOREIGN KEY ("videoId") REFERENCES "Video"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  `);

  console.log("Tabela VideoNote criada com sucesso!");
}

main()
  .catch((err) => {
    console.error("Erro ao criar tabela:", err);
  })
  .finally(() => prisma.$disconnect());