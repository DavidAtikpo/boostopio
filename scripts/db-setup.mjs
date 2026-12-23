// Crée la base indiquée dans DATABASE_URL si elle manque, puis les tables. Peut être relancé sans risque.
import pg from 'pg'

const target = new URL(process.env.DATABASE_URL)
const name = decodeURIComponent(target.pathname.slice(1))

async function open(database) {
  const url = new URL(target)
  url.pathname = `/${database}`
  const client = new pg.Client({ connectionString: url.href, connectionTimeoutMillis: 15_000 })
  await client.connect()
  return client
}

let client
try {
  client = await open(name)
} catch (error) {
  if (error.code !== '3D000') throw new Error(`Connexion impossible (${error.code ?? 'inconnu'})`)
  const admin = await open('postgres')
  await admin.query(`CREATE DATABASE ${pg.escapeIdentifier(name)}`)
  await admin.end()
  console.log(`Base ${name} créée.`)
  client = await open(name)
}

await client.query(`
  BEGIN;
  CREATE TABLE IF NOT EXISTS users (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    email text NOT NULL UNIQUE,
    created_at timestamptz NOT NULL DEFAULT now()
  );
  CREATE TABLE IF NOT EXISTS login_codes (
    email text PRIMARY KEY,
    code_hash text NOT NULL,
    attempts int NOT NULL DEFAULT 0,
    expires_at timestamptz NOT NULL
  );
  CREATE TABLE IF NOT EXISTS sessions (
    token_hash text PRIMARY KEY,
    user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    expires_at timestamptz NOT NULL
  );
  CREATE INDEX IF NOT EXISTS sessions_user ON sessions (user_id);
  CREATE TABLE IF NOT EXISTS history (
    user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    id bigint NOT NULL,
    tool text NOT NULL,
    network text NOT NULL,
    topic text NOT NULL,
    variants jsonb NOT NULL,
    PRIMARY KEY (user_id, id)
  );
  ALTER TABLE users ADD COLUMN IF NOT EXISTS pro_until timestamptz;
  CREATE TABLE IF NOT EXISTS payments (
    provider text NOT NULL,
    ref text NOT NULL,
    user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    plan text NOT NULL,
    amount int NOT NULL,
    status text NOT NULL DEFAULT 'pending',
    created_at timestamptz NOT NULL DEFAULT now(),
    checked_at timestamptz,
    paid_at timestamptz,
    PRIMARY KEY (provider, ref)
  );
  CREATE INDEX IF NOT EXISTS payments_user ON payments (user_id, status);
  COMMIT;
`)
const { rows } = await client.query("SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' ORDER BY 1")
console.log('Tables :', rows.map((row) => row.table_name).join(', '))
await client.end()
