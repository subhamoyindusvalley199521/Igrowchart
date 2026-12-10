import { NextResponse } from 'next/server';
import { query } from '@/lib/db';

/**
 * Comprehensive diagnostics endpoint
 * GET /api/signals/diagnostics - Shows full system state
 */

export async function GET() {
  try {
    const diagnostics: any = {
      timestamp: new Date().toISOString(),
      unixTimestamp: Math.floor(Date.now() / 1000),
      tests: [],
    };

    // Test 1: Check database connectivity
    try {
      console.log('[DIAG] Testing database connectivity...');
      const dbTest = await query('SELECT NOW() as currentTime, COUNT(*) as totalSignals FROM mt5_signals');
      diagnostics.database = {
        status: 'connected',
        result: dbTest,
      };
      diagnostics.tests.push({ name: 'Database Connection', status: 'PASS' });
    } catch (e) {
      diagnostics.database = {
        status: 'error',
        error: String(e),
      };
      diagnostics.tests.push({ name: 'Database Connection', status: 'FAIL', error: String(e) });
    }

    // Test 2: Check table structure
    try {
      console.log('[DIAG] Checking table structure...');
      const tableInfo = await query(`
        SELECT COLUMN_NAME, COLUMN_TYPE, IS_NULLABLE, COLUMN_DEFAULT 
        FROM INFORMATION_SCHEMA.COLUMNS 
        WHERE TABLE_NAME = 'mt5_signals' 
        ORDER BY ORDINAL_POSITION
      `);
      diagnostics.tableStructure = tableInfo;
      diagnostics.tests.push({ name: 'Table Structure', status: 'PASS' });
    } catch (e) {
      diagnostics.tests.push({ name: 'Table Structure', status: 'FAIL', error: String(e) });
    }

    // Test 3: Check for pending signals
    try {
      console.log('[DIAG] Querying pending signals...');
      const signals = await query(`
        SELECT id, currency_pair, direction, status, created_at, UNIX_TIMESTAMP(created_at) as createdUnixTime
        FROM mt5_signals 
        WHERE status = 'pending'
        ORDER BY created_at DESC
        LIMIT 20
      `);
      diagnostics.pendingSignals = {
        count: Array.isArray(signals) ? signals.length : 0,
        signals: signals,
      };
      diagnostics.tests.push({ 
        name: 'Pending Signals Query', 
        status: 'PASS',
        count: Array.isArray(signals) ? signals.length : 0
      });
    } catch (e) {
      diagnostics.tests.push({ name: 'Pending Signals Query', status: 'FAIL', error: String(e) });
    }

    // Test 4: Check signals from last 2 hours
    try {
      console.log('[DIAG] Querying signals from last 2 hours...');
      const recentSignals = await query(`
        SELECT id, currency_pair, direction, status, created_at, UNIX_TIMESTAMP(created_at) as createdUnixTime
        FROM mt5_signals 
        WHERE created_at >= DATE_SUB(NOW(), INTERVAL 2 HOUR)
        ORDER BY created_at DESC
        LIMIT 20
      `);
      diagnostics.recentSignals = {
        count: Array.isArray(recentSignals) ? recentSignals.length : 0,
        signals: recentSignals,
      };
      diagnostics.tests.push({ 
        name: 'Recent Signals (2hr window)', 
        status: 'PASS',
        count: Array.isArray(recentSignals) ? recentSignals.length : 0
      });
    } catch (e) {
      diagnostics.tests.push({ name: 'Recent Signals (2hr window)', status: 'FAIL', error: String(e) });
    }

    // Test 5: Check total signal count by status
    try {
      console.log('[DIAG] Checking signal counts by status...');
      const statusCounts = await query(`
        SELECT status, COUNT(*) as count
        FROM mt5_signals
        GROUP BY status
      `);
      diagnostics.signalsByStatus = statusCounts;
      diagnostics.tests.push({ name: 'Signal Counts by Status', status: 'PASS' });
    } catch (e) {
      diagnostics.tests.push({ name: 'Signal Counts by Status', status: 'FAIL', error: String(e) });
    }

    // Test 6: Test a timestamp conversion
    try {
      console.log('[DIAG] Testing timestamp conversion...');
      const testTime = Math.floor(Date.now() / 1000) - 3600; // 1 hour ago
      const converted = await query(`SELECT UNIX_TIMESTAMP(DATE_ADD(FROM_UNIXTIME(?), INTERVAL 0 SECOND)) as converted`, [testTime]);
      diagnostics.timestampTest = {
        inputUnix: testTime,
        output: converted,
      };
      diagnostics.tests.push({ name: 'Timestamp Conversion', status: 'PASS' });
    } catch (e) {
      diagnostics.tests.push({ name: 'Timestamp Conversion', status: 'FAIL', error: String(e) });
    }

    // Summary
    diagnostics.summary = {
      totalTests: diagnostics.tests.length,
      passedTests: diagnostics.tests.filter((t: any) => t.status === 'PASS').length,
      failedTests: diagnostics.tests.filter((t: any) => t.status === 'FAIL').length,
    };

    return NextResponse.json(diagnostics, { status: 200 });
  } catch (error) {
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : String(error),
      timestamp: new Date().toISOString(),
    }, { status: 500 });
  }
}
