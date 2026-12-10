import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { PrismaClient } from "../generated/prisma/client";
import { databaseUrl } from "./database-path";

const globals = globalThis as typeof globalThis & { studioDb?: PrismaClient };
export const db = globals.studioDb ?? new PrismaClient({ adapter: new PrismaBetterSqlite3({ url: databaseUrl }) });
if (process.env.NODE_ENV !== "production") globals.studioDb = db;
