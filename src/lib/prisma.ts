import { attachDatabasePool } from "@vercel/functions";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";
import { PrismaClient } from "@/generated/prisma/client";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

/** Veritabanının toplam bağlantı sınırı var; tek bir sunucu kopyası en fazla bu kadarını tutar */
const MAX_CONNECTIONS = 5;
const IDLE_TIMEOUT_MS = 5000;

function createClient() {
  const pool = new Pool({
    connectionString: process.env.DATABASE_URL!,
    max: MAX_CONNECTIONS,
    idleTimeoutMillis: IDLE_TIMEOUT_MS,
  });
  // Vercel işlevi uyutmadan önce boşta kalan bağlantılar kapanır (Vercel dışında etkisizdir)
  attachDatabasePool(pool);
  return new PrismaClient({ adapter: new PrismaPg(pool, { disposeExternalPool: true }) });
}

export const prisma = globalForPrisma.prisma ?? createClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
