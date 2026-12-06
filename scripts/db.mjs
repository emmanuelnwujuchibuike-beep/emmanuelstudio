// Applies / lists Supabase migrations against SUPABASE_DB_URL from .env.local.
// The connection string is passed to the CLI through the environment and is
// never printed.
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");

const rawUrl = process.env.SUPABASE_DB_URL?.trim();
if (!rawUrl) {
  console.error("SUPABASE_DB_URL is not set in .env.local — see .env.example.");
  process.exit(1);
}

/**
 * Passwords copied into the dashboard's connection string are often not
 * URL-encoded (e.g. contain @ # / ?). Split on the LAST "@" and re-encode
 * the password so the CLI can parse it. Already-encoded passwords are kept.
 */
function normaliseDbUrl(value) {
  const match = /^(postgres(?:ql)?:\/\/)([^:/]+):(.*)@([^@]+)$/.exec(value);
  if (!match) return value;
  const [, scheme, user, password, rest] = match;
  let decoded = password;
  try {
    decoded = decodeURIComponent(password);
  } catch {
    /* contains a bare % — treat as raw */
  }
  return `${scheme}${user}:${encodeURIComponent(decoded)}@${rest}`;
}

const dbUrl = normaliseDbUrl(rawUrl);

const command = process.argv[2];
const args =
  command === "push"
    ? ["supabase", "db", "push", "--db-url", dbUrl, "--yes"]
    : command === "status"
      ? ["supabase", "migration", "list", "--db-url", dbUrl]
      : command === "advisors"
        ? ["supabase", "db", "advisors", "--db-url", dbUrl, "--type", "all", "--level", "info"]
        : null;

if (!args) {
  console.error("Usage: node scripts/db.mjs <push|status|advisors>");
  process.exit(1);
}

const result = spawnSync("npx", args, { stdio: "inherit", shell: process.platform === "win32" });
process.exit(result.status ?? 1);
