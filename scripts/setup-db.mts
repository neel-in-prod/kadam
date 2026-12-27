// Creates the tables in Neon: npm run db:setup. Safe to run again.
import { neon } from "@neondatabase/serverless";
import { SCHEMA } from "../lib/server/schema.ts";

if (!process.env.DATABASE_URL) throw new Error("Add DATABASE_URL to .env.local first");
const sql = neon(process.env.DATABASE_URL);
for (const statement of SCHEMA) await sql.query(statement);
console.log("The tables are ready.");
