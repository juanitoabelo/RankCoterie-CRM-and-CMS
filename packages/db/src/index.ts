export * from "@prisma/client";

import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

// Increase connection pool limit to avoid pool exhaustion under concurrent load.
// Default pool size is (cores * 2 + 1), which may be too small for production traffic.
const databaseUrl = process.env.DATABASE_URL ?? "";
const poolParams = "connection_limit=20&pool_timeout=30";
const separator = databaseUrl.includes("?") ? "&" : "?";
const augmentedUrl = databaseUrl ? `${databaseUrl}${separator}${poolParams}` : undefined;

export const prisma = globalForPrisma.prisma ?? new PrismaClient({
  ...(augmentedUrl ? { datasourceUrl: augmentedUrl } : {}),
});

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}