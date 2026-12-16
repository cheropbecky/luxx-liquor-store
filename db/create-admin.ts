import readline from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";
import dotenv from "dotenv";
import bcrypt from "bcryptjs";
import { Pool } from "pg";
import { adminCreateSchema } from "../src/lib/validators/auth";

dotenv.config({ path: ".env.local" });
dotenv.config();

function parseFlag(flag: string): string | undefined {
  const index = process.argv.indexOf(flag);
  if (index !== -1 && index + 1 < process.argv.length) {
    return process.argv[index + 1];
  }
  const prefixed = process.argv.find((arg) => arg.startsWith(`${flag}=`));
  return prefixed ? prefixed.slice(flag.length + 1) : undefined;
}

async function promptMissingInputs(): Promise<{ email: string; password: string }> {
  const argEmail = parseFlag("--email");
  const argPassword = parseFlag("--password");

  if (argEmail && argPassword) {
    return { email: argEmail, password: argPassword };
  }

  const rl = readline.createInterface({ input, output });
  try {
    const email = argEmail ?? (await rl.question("Admin email: "));
    const password =
      argPassword ??
      (await rl.question("Admin password (min 10 characters): "));
    return { email, password };
  } finally {
    rl.close();
  }
}

async function main() {
  const connectionString = process.env.DIRECT_URL || process.env.DATABASE_URL;
  if (!connectionString) {
    console.error("Error: DATABASE_URL or DIRECT_URL must be set in .env.local.");
    process.exit(1);
  }

  const raw = await promptMissingInputs();
  const parsed = adminCreateSchema.safeParse(raw);
  if (!parsed.success) {
    console.error("Validation error:", parsed.error.issues[0]?.message);
    process.exit(1);
  }

  const passwordHash = await bcrypt.hash(parsed.data.password, 12);

  const isLocal =
    connectionString.includes("localhost") || connectionString.includes("127.0.0.1");
  const pool = new Pool({
    connectionString,
    max: 2,
    connectionTimeoutMillis: 15_000,
    ssl: isLocal ? false : { rejectUnauthorized: true },
  });

  try {
    const { rows } = await pool.query<{ id: number; email: string }>(
      `
      INSERT INTO admin_users (email, password_hash)
      VALUES ($1, $2)
      ON CONFLICT (email) DO UPDATE SET
        password_hash = EXCLUDED.password_hash
      RETURNING id, email;
      `,
      [parsed.data.email, passwordHash],
    );

    const admin = rows[0];
    console.log(`Admin user ready: ${admin?.email} (id=${admin?.id})`);
  } finally {
    await pool.end();
  }
}

main().catch((err) => {
  console.error("Failed to create admin user:", err);
  process.exit(1);
});
