import { NextResponse } from 'next/server';
import { getPool } from '@/server/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  let dbStatus = 'unconfigured';
  const pool = getPool();
  if (pool) {
    try {
      await pool.query('SELECT 1');
      dbStatus = 'ok';
    } catch {
      dbStatus = 'down';
    }
  }

  return NextResponse.json({
    status: 'ok',
    uptimeSeconds: Math.round(process.uptime()),
    db: dbStatus,
  });
}

