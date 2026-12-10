import { NextResponse } from 'next/server';

/**
 * Test endpoint for CLOSE signals
 * GET /api/signals/test-close - Create a CLOSE signal for a specific pair
 * GET /api/signals/test-close?type=all - Create a CLOSE ALL signal
 */

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const closeType = url.searchParams.get('type') || 'individual';
    const pair = url.searchParams.get('pair') || 'EURUSD';

    console.log('[TEST-CLOSE] Creating CLOSE signal:', { closeType, pair });

    // Create test CLOSE signal
    const testSignal = closeType === 'all' ? 
      {
        id: `test-close-all-${Date.now()}`,
        action: 'CLOSE',
        currencyPair: 'ALL',  // Close all positions
        comment: 'TEST CLOSE ALL SIGNAL',
        timestamp: new Date().toISOString(),
      } : 
      {
        id: `test-close-${Date.now()}`,
        action: 'CLOSE',
        currencyPair: pair,  // Close specific pair
        comment: `TEST CLOSE SIGNAL FOR ${pair}`,
        timestamp: new Date().toISOString(),
      };

    const apiUrl = process.env.NEXT_PUBLIC_APP_DOMAIN || 'http://localhost:3000';
    const response = await fetch(`${apiUrl}/api/signals`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(testSignal),
    });

    const data = await response.json();

    console.log('[TEST-CLOSE] Broadcast response:', {
      status: response.status,
      data,
    });

    return NextResponse.json({
      success: response.ok,
      message: closeType === 'all' ? 'CLOSE ALL signal broadcast' : `CLOSE signal for ${pair} broadcast`,
      signal: testSignal,
      response: data,
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    console.error('[TEST-CLOSE] Broadcast error:', errorMessage);
    return NextResponse.json({
      success: false,
      error: errorMessage,
    }, { status: 500 });
  }
}
