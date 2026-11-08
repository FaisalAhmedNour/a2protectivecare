/* mysql2 is intentionally loaded only when database connection parameters exist. */
import { createRequire } from 'node:module';

export type RowDataPacket = Record<string, unknown>;
export type Pool = { query<T extends RowDataPacket[]>(sql: string, params?: unknown[]): Promise<[T, unknown]> };

export function createPool(config: string | Record<string, unknown>): Pool {
  try {
    // Try standard require first (traced in production builds)
    // Fall back to package.json createRequire
    let driver: { createPool: (cfg: string | Record<string, unknown>) => Pool } | null = null;
    try {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      driver = require('mysql2/promise');
    } catch {
      const customRequire = createRequire(`${process.cwd()}/package.json`);
      driver = customRequire(['mysql2', 'promise'].join('/')) as { createPool: (cfg: string | Record<string, unknown>) => Pool };
    }
    if (!driver) throw new Error('mysql2 driver not found');
    return driver.createPool(config);
  } catch {
    throw new Error('Install mysql2 before enabling database connection.');
  }
}
