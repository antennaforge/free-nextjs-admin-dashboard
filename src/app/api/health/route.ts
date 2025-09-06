import { NextResponse } from 'next/server';

// Proxy/mimic of scripts/status_world.sh probes; real impl would call a backend health-proxy.
export async function GET() {
  // For now static sample; could later fetch from http://localhost:18080/health/all
  return NextResponse.json({
    fuseki: 'ok',
    kafka: 'ok',
    redis: 'ok',
    postgres: 'ok',
    timestamp: new Date().toISOString(),
  });
}
