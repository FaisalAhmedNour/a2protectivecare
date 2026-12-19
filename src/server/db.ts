import { createPool, type Pool, type RowDataPacket } from './mysql-optional';

let pool: Pool | null | undefined;
/** Set when DATABASE_URL is present but cannot work (never contains the URL itself). */
let configProblem: string | null = null;

// All DATETIME values are written and read as UTC.
const sharedOptions = { timezone: 'Z', waitForConnections: true, queueLimit: 0 };

/** Why a DATABASE_URL can never connect, or null if it looks complete. Never echoes the value. */
export function databaseUrlProblem(url: string): string | null {
  let parsed: URL;
  try {
    parsed = new URL(url.trim());
  } catch {
    return 'it is not a valid URL';
  }
  if (parsed.protocol !== 'mysql:') return 'it must start with mysql://';
  if (!parsed.username) return 'the user name and @host part are missing';
  if (!parsed.hostname) return 'the host is missing';
  if (parsed.pathname.length <= 1) return 'the /database name at the end is missing';
  return null;
}

export function getPool() {
  if (pool !== undefined) return pool;

  const url = process.env.DATABASE_URL;
  const dbHost = process.env.DB_HOST;
  const dbName = process.env.DB_NAME;
  const dbUser = process.env.DB_USER;
  const connectionLimit = Number(process.env.DB_CONNECTION_LIMIT) || 3;

  const hasFields = Boolean(dbHost && dbName && dbUser);
  const fromFields = () =>
    createPool({
      host: dbHost,
      port: Number(process.env.DB_PORT) || 3306,
      user: dbUser,
      password: process.env.DB_PASSWORD || '',
      database: dbName,
      connectionLimit,
      ...sharedOptions,
    });

  try {
    const urlProblem = url ? databaseUrlProblem(url) : null;
    if (url && !urlProblem) {
      pool = createPool({ uri: url, connectionLimit, ...sharedOptions });
    } else if (hasFields) {
      if (urlProblem) {
        console.warn(`[db] DATABASE_URL is incomplete (${urlProblem}); using DB_HOST, DB_NAME and DB_USER instead. Remove the DATABASE_URL line from .env.`);
      }
      pool = fromFields();
    } else if (urlProblem) {
      configProblem = urlProblem;
      console.error(
        `[db] DATABASE_URL is incomplete: ${configProblem}. Expected mysql://USER:PASSWORD@HOST:3306/DATABASE ` +
          'on a single line (URL-encode @ # / ? : % in the password), or use DB_HOST, DB_NAME, DB_USER and ' +
          'DB_PASSWORD instead. Public pages show the bundled catalog and admin changes cannot be saved until this is fixed.',
      );
      pool = null;
    } else {
      pool = null;
    }
  } catch (error) {
    console.error('[db] Could not create the MySQL pool; using the in-memory adapter.', error);
    pool = null;
  }
  return pool;
}

/**
 * True when a database is configured, including a broken DATABASE_URL: then reads fall back to
 * bundled data and writes fail with a clear error, instead of silently going to process memory.
 */
export function hasDatabase() {
  return Boolean(getPool()) || configProblem !== null;
}

function requirePool() {
  const connection = getPool();
  if (!connection) {
    throw new Error(configProblem ? `DATABASE_URL is incomplete: ${configProblem}.` : 'Database is not configured.');
  }
  return connection;
}

export async function query<T extends RowDataPacket[] = RowDataPacket[]>(
  sql: string,
  params: unknown[] = [],
) {
  const [rows] = await requirePool().query<T>(sql, params);
  return rows;
}

/** Runs INSERT / UPDATE / DELETE and returns the affected row count. */
export async function execute(sql: string, params: unknown[] = []) {
  const [result] = (await requirePool().query(sql, params)) as unknown as [{ affectedRows?: number }];
  return { affectedRows: Number(result?.affectedRows ?? 0) };
}

/** MySQL DATETIME literal in UTC ('YYYY-MM-DD HH:MM:SS'); strict mode rejects ISO strings ending in 'Z'. */
export function sqlDateTime(date = new Date()) {
  return date.toISOString().slice(0, 19).replace('T', ' ');
}

/** Normalizes a DATETIME column (Date or string) to an ISO string. */
export function isoDate(value: unknown) {
  if (value instanceof Date) return value.toISOString();
  if (typeof value === 'string' && value) {
    const parsed = new Date(value.includes('T') ? value : `${value.replace(' ', 'T')}Z`);
    return Number.isNaN(parsed.getTime()) ? value : parsed.toISOString();
  }
  return '';
}

/** Turns MySQL constraint errors into messages an administrator can act on. */
export function friendlyDbError(error: unknown, messages: { duplicate?: string; missingParent?: string; inUse?: string } = {}) {
  const code = (error as { code?: string })?.code;
  if (code === 'ER_DUP_ENTRY' && messages.duplicate) return new Error(messages.duplicate);
  if (code === 'ER_NO_REFERENCED_ROW_2' && messages.missingParent) return new Error(messages.missingParent);
  if (code === 'ER_ROW_IS_REFERENCED_2' && messages.inUse) return new Error(messages.inUse);
  console.error('[db] Query failed:', error);
  return new Error('The database rejected this change. Please try again or check the server log.');
}
