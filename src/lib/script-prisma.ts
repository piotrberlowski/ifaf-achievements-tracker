import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";

export function createScriptPrisma() {
  const connectionString =
    process.env.IFAF_AT_POSTGRES_URL_NON_POOLING ?? process.env.IFAF_AT_POSTGRES_PRISMA_URL;
  if (!connectionString) {
    throw new Error("IFAF_AT_POSTGRES_URL_NON_POOLING or IFAF_AT_POSTGRES_PRISMA_URL is not set");
  }
  return new PrismaClient({
    adapter: new PrismaPg({ connectionString }),
  });
}
