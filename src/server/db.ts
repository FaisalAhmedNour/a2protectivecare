import { createPool, type Pool, type RowDataPacket } from './mysql-optional';

let pool: Pool | null | undefined;

export function getPool() {
  if (pool !== undefined) return pool;

  const url = process.env.DATABASE_URL;
  const dbHost = process.env.DB_HOST;
  const dbName = process.env.DB_NAME;
  const dbUser = process.env.DB_USER;

  if (url) {
    try {
      pool = createPool(url);
    } catch {
      pool = null;
    }
    return pool;
  }

  if (dbHost && dbName && dbUser) {
    try {
      pool = createPool({
        host: dbHost,
        port: Number(process.env.DB_PORT) || 3306,
        user: dbUser,
        password: process.env.DB_PASSWORD || '',
        database: dbName,
        connectionLimit: Number(process.env.DB_CONNECTION_LIMIT) || 3,
        waitForConnections: true,
        queueLimit: 0,
      });
    } catch {
      pool = null;
    }
    return pool;
  }

  return (pool = null);
}

export function hasDatabase() {
  return Boolean(getPool());
}

export async function query<T extends RowDataPacket[] = RowDataPacket[]>(
  sql: string,
  params: unknown[] = [],
) {
  const connection = getPool();
  if (!connection) throw new Error('Database is not configured.');
  const [rows] = await connection.query<T>(sql, params);
  return rows;
}
