import { NextResponse } from 'next/server';
import { query } from '@/lib/db';

/**
 * Test endpoint to broadcast a test signal and verify it's stored in the database
 * GET /api/signals/test - Get all signals in database
 * POST /api/signals/test - Create a test signal
 */

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const action = url.searchParams.get('action');

    // List all signals
    if (action === 'list') {
      const signals = await query(`
        SELECT 
          id,
          follower_key,
          currency_pair,
          direction,
          action,
          entry_price,
          stop_loss,
          take_profit,
          lot_size,
          order_type,
          status,
          created_at,
          acknowledged_at
        FROM mt5_signals
        ORDER BY created_at DESC
        LIMIT 50
      `);

      console.log('[TEST] Listed signals:', { count: signals.length });
      return NextResponse.json({ 
        success: true, 
        signals,
        count: signals.length,
        timestamp: new Date().toISOString(),
      });
    }

    // Database health check
    if (action === 'health') {
      try {
        await query('SELECT 1');
        return NextResponse.json({ 
          success: true, 
          message: 'Database connection is healthy',
          timestamp: new Date().toISOString(),
        });
      } catch (error) {
        return NextResponse.json({ 
          success: false, 
          error: 'Database connection failed',
          timestamp: new Date().toISOString(),
        }, { status: 500 });
      }
    }

    return NextResponse.json({ 
      success: true, 
      message: 'Test endpoint. Use ?action=list to see signals or ?action=health to check DB',
    });
  } catch (error) {
    console.error('[TEST] GET error:', error);
    return NextResponse.json({ 
      success: false, 
      error: String(error) 
    }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const payload = await request.json().catch(() => ({}));

    // Create a test signal
    const testSignal = {
      id: payload.id || `test-${Date.now()}`,
      currencyPair: payload.currencyPair || 'EURUSD',
      direction: payload.direction || 'BUY',
      action: payload.action || 'OPEN',
      entryPrice: payload.entryPrice || 1.08500,
      stopLoss: payload.stopLoss || 1.08000,
      takeProfit: payload.takeProfit || 1.09000,
      lotSize: payload.lotSize || 0.01,
      orderType: payload.orderType || 'Market',
      comment: payload.comment || 'Test signal broadcast',
      followerKey: payload.followerKey || null,
    };

    console.log('[TEST] Creating test signal:', testSignal);

    // Insert the test signal directly
    await query(`
      INSERT INTO mt5_signals (
        id,
        follower_key,
        currency_pair,
        direction,
        action,
        entry_price,
        stop_loss,
        take_profit,
        lot_size,
        order_type,
        comment,
        status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending')
    `, [
      testSignal.id,
      testSignal.followerKey,
      testSignal.currencyPair,
      testSignal.direction,
      testSignal.action,
      testSignal.entryPrice,
      testSignal.stopLoss,
      testSignal.takeProfit,
      testSignal.lotSize,
      testSignal.orderType,
      testSignal.comment,
    ]);

    // Verify the signal was saved
    const [savedSignal] = await query(`
      SELECT * FROM mt5_signals WHERE id = ?
    `, [testSignal.id]);

    console.log('[TEST] Signal saved and verified:', savedSignal);

    return NextResponse.json({ 
      success: true, 
      message: 'Test signal created and saved to database',
      signal: testSignal,
      saved: savedSignal,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    console.error('[TEST] POST error:', errorMessage);
    return NextResponse.json({ 
      success: false, 
      error: errorMessage 
    }, { status: 500 });
  }
}
