import postgres from "postgres";
if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is not configured");
const globalForDb = globalThis as unknown as { orbitSql?: ReturnType<typeof postgres> };
export const db = globalForDb.orbitSql ?? postgres(process.env.DATABASE_URL, { ssl: "require", max: 1, prepare: false });
if (process.env.NODE_ENV !== "production") globalForDb.orbitSql = db;
