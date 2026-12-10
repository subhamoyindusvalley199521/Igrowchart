import { NextResponse } from 'next/server';
import { isDbConfigured, query } from '@/lib/db';
import { getPersistedTrades, savePersistedTrades, getPersistedSignals, savePersistedSignals, type PersistedTrade, type PersistedSignal } from '@/lib/persistence';

const signalsTable = 'mt5_signals';
const tradesTable = 'trade_history';

async function addColumnIfMissing(table: string, column: string, definition: string) {
  try {
    const rows = await query<any[]>(`SHOW COLUMNS FROM ${table} LIKE ?`, [column]);
    if (!Array.isArray(rows) || rows.length === 0) {
      await query(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
    }
  } catch (error) {
    console.warn(`[DB] Could not add missing column ${column} to ${table}.`, error);
  }
}

async function ensureSignalsTable() {
  if (!isDbConfigured()) return;

  try {
    await query(`
      CREATE TABLE IF NOT EXISTS ${signalsTable} (
        id VARCHAR(100) PRIMARY KEY,
        follower_key VARCHAR(255) NULL,
        currency_pair VARCHAR(64) NOT NULL,
        direction VARCHAR(32) NULL,
        action VARCHAR(32) NOT NULL DEFAULT 'OPEN',
        entry_price DECIMAL(18,8) NULL,
        stop_loss DECIMAL(18,8) NULL,
        take_profit DECIMAL(18,8) NULL,
        lot_size DECIMAL(18,8) NULL,
        order_type VARCHAR(32) NOT NULL DEFAULT 'Market',
        profit VARCHAR(64) NULL,
        comment TEXT NULL,
        status VARCHAR(32) NOT NULL DEFAULT 'pending',
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        acknowledged_at TIMESTAMP NULL,
        updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);

    await query(`ALTER TABLE ${signalsTable} MODIFY direction VARCHAR(32) NULL;`).catch(() => null);
    await query(`ALTER TABLE ${signalsTable} MODIFY entry_price DECIMAL(18,8) NULL;`).catch(() => null);
    await query(`ALTER TABLE ${signalsTable} MODIFY lot_size DECIMAL(18,8) NULL;`).catch(() => null);
    await addColumnIfMissing(signalsTable, 'profit', 'VARCHAR(64) NULL');
    await addColumnIfMissing(signalsTable, 'comment', 'TEXT NULL');
  } catch (error) {
    console.warn('[SIGNALS] Table setup failed, continuing with persisted fallback.', error);
  }
}

function normalizeSignalPayload(payload: any) {
  const innerPayload = payload && typeof payload === 'object' && payload.payload && typeof payload.payload === 'object'
    ? payload.payload
    : payload;
  const signalPayload = {
    ...(innerPayload || {}),
    ...(payload || {}),
  };

  const rawPair = signalPayload.currencyPair || signalPayload.symbol || '';
  const normalizedPair = String(rawPair)
    .toUpperCase()
    .replace(/\s+/g, '')
    .replace(/\//g, '');

  const rawEntry = signalPayload.entryPrice ?? signalPayload.price ?? null;
  const entryPrice = rawEntry == null || rawEntry === '' || Number.isNaN(Number(rawEntry))
    ? null
    : Number(rawEntry);

  const rawLot = signalPayload.lotSize ?? signalPayload.volume ?? null;
  const lotSize = rawLot == null || rawLot === '' || Number.isNaN(Number(rawLot))
    ? 0
    : Number(rawLot);

  const action = String(signalPayload.action || 'OPEN').trim().toUpperCase();
  const directionValue = signalPayload.direction ?? signalPayload.side ?? '';
  const direction = directionValue ? String(directionValue).trim().toUpperCase() : '';
  const orderType = String(signalPayload.orderType || 'Market').trim();

  return {
    id: signalPayload.id || signalPayload.signalId || `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    currencyPair: normalizedPair,
    direction,
    action,
    entryPrice,
    stopLoss: signalPayload.stopLoss != null ? Number(signalPayload.stopLoss) : null,
    takeProfit: signalPayload.takeProfit != null ? Number(signalPayload.takeProfit) : null,
    profit: signalPayload.profit ?? signalPayload.pnl ?? signalPayload.netProfit ?? signalPayload.profitAmount ?? null,
    lotSize,
    orderType,
    comment: signalPayload.comment || '',
    followerKey: signalPayload.followerKey || signalPayload.follower_key || null,
  };
}

function normalizeTradeSymbol(value: string) {
  return String(value || '').trim().toUpperCase().replace(/\s+/g, '').replace(/\//g, '');
}

async function ensureTradesTable() {
  if (!isDbConfigured()) return;

  await query(`
    CREATE TABLE IF NOT EXISTS ${tradesTable} (
      id VARCHAR(100) PRIMARY KEY,
      symbol VARCHAR(64) NOT NULL,
      side VARCHAR(16) NOT NULL,
      lots DECIMAL(10,2) NOT NULL DEFAULT 0.00,
      entry_price VARCHAR(64) NULL,
      stop_loss VARCHAR(64) NULL,
      take_profit VARCHAR(64) NULL,
      profit VARCHAR(64) NULL,
      comment TEXT NULL,
      status VARCHAR(16) NOT NULL DEFAULT 'open',
      opened_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      closed_at TIMESTAMP NULL DEFAULT NULL,
      close_reason VARCHAR(255) NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
  `);

  await addColumnIfMissing(tradesTable, 'profit', 'VARCHAR(64) NULL');
}

async function syncTradeHistory(signal: any) {
  const normalizedSymbol = normalizeTradeSymbol(signal.currencyPair || signal.symbol || '');
  const normalizedSide = String(signal.direction || signal.side || 'BUY').toUpperCase();

  const persistedTrades = await getPersistedTrades();
  const nextTrades = [...persistedTrades];

  if (signal.action === 'CLOSE') {
    const closedAt = new Date().toISOString();
    const updatedTrades: PersistedTrade[] = nextTrades.map((trade) => (
      trade.status === 'open' && (!normalizedSymbol || trade.symbol === normalizedSymbol)
        ? {
            ...trade,
            status: 'closed',
            closedAt,
            closeReason: signal.comment || 'Signal close',
            profit: signal.profit != null && signal.profit !== '' ? String(signal.profit) : trade.profit,
          }
        : trade
    ));
    await savePersistedTrades(updatedTrades);
    return;
  }

  const tradeEntry: PersistedTrade = {
    id: signal.id || `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    symbol: normalizedSymbol,
    side: normalizedSide,
    lots: signal.lotSize ?? signal.volume ?? '0.01',
    entryPrice: signal.entryPrice != null && signal.entryPrice !== '' ? String(signal.entryPrice) : 'Market',
    stopLoss: signal.stopLoss != null && signal.stopLoss !== '' ? String(signal.stopLoss) : '—',
    takeProfit: signal.takeProfit != null && signal.takeProfit !== '' ? String(signal.takeProfit) : '—',
    profit: signal.profit != null && signal.profit !== '' ? String(signal.profit) : undefined,
    comment: signal.comment || '',
    status: 'open',
    openedAt: new Date().toISOString(),
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  const existingIndex = nextTrades.findIndex((trade) => trade.id === tradeEntry.id || (trade.symbol === tradeEntry.symbol && trade.side === tradeEntry.side && trade.status === 'open'));
  if (existingIndex >= 0) {
    nextTrades[existingIndex] = tradeEntry;
  } else {
    nextTrades.unshift(tradeEntry);
  }
  await savePersistedTrades(nextTrades);

  if (!isDbConfigured()) return;

  try {
    await ensureTradesTable();
    await query(
      `INSERT INTO ${tradesTable} (id, symbol, side, lots, entry_price, stop_loss, take_profit, profit, comment, status, opened_at, closed_at, close_reason, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())
       ON DUPLICATE KEY UPDATE
       symbol = VALUES(symbol),
       side = VALUES(side),
       lots = VALUES(lots),
       entry_price = VALUES(entry_price),
       stop_loss = VALUES(stop_loss),
       take_profit = VALUES(take_profit),
       profit = COALESCE(VALUES(profit), profit),
       comment = VALUES(comment),
       status = VALUES(status),
       opened_at = VALUES(opened_at),
       closed_at = VALUES(closed_at),
       close_reason = VALUES(close_reason),
       updated_at = NOW()`,
      [
        tradeEntry.id,
        tradeEntry.symbol,
        tradeEntry.side,
        tradeEntry.lots,
        tradeEntry.entryPrice,
        tradeEntry.stopLoss,
        tradeEntry.takeProfit,
        tradeEntry.profit || null,
        tradeEntry.comment,
        tradeEntry.status,
        tradeEntry.openedAt,
        null,
        null,
      ]
    );
  } catch (error) {
    console.warn('[SIGNALS] Trade-history sync to DB failed, persisted JSON fallback remains active.', error);
  }
}

function normalizeSinceTimestamp(sinceTimestamp?: number) {
  if (sinceTimestamp == null || Number.isNaN(sinceTimestamp)) {
    return undefined;
  }

  const nowSeconds = Math.floor(Date.now() / 1000);
  let sinceSeconds = Math.floor(sinceTimestamp);

  if (sinceTimestamp > 9999999999) {
    sinceSeconds = Math.floor(sinceTimestamp / 1000);
  }

  if (sinceSeconds < 1000000000) {
    sinceSeconds = Math.max(nowSeconds - 86400, 0);
  }

  if (sinceSeconds > nowSeconds) {
    sinceSeconds = Math.max(nowSeconds - 30, 0);
  }

  return sinceSeconds;
}

function filterPersistedSignals(signals: PersistedSignal[], followerKey?: string, sinceTimestamp?: number) {
  const parsedSince = normalizeSinceTimestamp(sinceTimestamp);
  return signals.filter((signal) => {
    if (signal.status !== 'pending') return false;
    if (followerKey && signal.followerKey && followerKey !== signal.followerKey) return false;
    if (parsedSince != null) {
      const createdAt = Date.parse(signal.createdAt);
      if (Number.isNaN(createdAt)) return false;
      return createdAt >= parsedSince * 1000;
    }
    return true;
  });
}

async function fetchPendingSignals(followerKey?: string, sinceTimestamp?: number) {
  const persisted = await getPersistedSignals();
  const persistedPending = filterPersistedSignals(persisted, followerKey, sinceTimestamp);

  if (!isDbConfigured()) {
    console.warn('[SIGNALS-FETCH] Database is not configured; returning persisted signals only.');
    return persistedPending;
  }

  try {
    await ensureSignalsTable();
  } catch (error) {
    console.warn('[SIGNALS-FETCH] Database unavailable; returning persisted signals only.', error);
    return persistedPending;
  }

  const params: any[] = [];
  let whereClause = `WHERE status = 'pending'`;

  console.log('[SIGNALS-FETCH] Starting fetch with:', {
    followerKey,
    sinceTimestamp,
    currentTime: new Date().toISOString(),
    currentUnixSeconds: Math.floor(Date.now() / 1000),
  });

  const nowSeconds = Math.floor(Date.now() / 1000);
  let sinceSeconds = normalizeSinceTimestamp(sinceTimestamp);

  if (sinceSeconds != null) {
    console.log('[SIGNALS-FETCH] Using UNIX_TIMESTAMP filter:', { sinceSeconds });
    whereClause += ' AND UNIX_TIMESTAMP(created_at) >= ?';
    params.push(sinceSeconds);
  } else {
    const fallbackWindow = 86400;
    sinceSeconds = Math.max(nowSeconds - fallbackWindow, 0);
    console.warn('[SIGNALS-FETCH] No sinceTimestamp received from MT5; using recent pending queue window', { sinceSeconds, nowSeconds, fallbackWindow });
    whereClause += ' AND UNIX_TIMESTAMP(created_at) >= ?';
    params.push(sinceSeconds);
  }

  if (followerKey) {
    whereClause += ' AND (follower_key = ? OR follower_key IS NULL)';
    params.push(followerKey);
  }

  const sql = `
    SELECT
      id,
      follower_key AS followerKey,
      currency_pair AS currencyPair,
      direction,
      action,
      entry_price AS entryPrice,
      stop_loss AS stopLoss,
      take_profit AS takeProfit,
      lot_size AS lotSize,
      order_type AS orderType,
      comment,
      status,
      created_at AS createdAt,
      acknowledged_at AS acknowledgedAt
    FROM ${signalsTable}
    ${whereClause}
    ORDER BY created_at ASC
    LIMIT 20
  `;

  console.log('[SIGNALS-FETCH] Executing query:', {
    sql: sql.replace(/\n/g, ' ').substring(0, 200),
    whereClause,
    params,
  });

  try {
    const rows = await query(sql, params);
    const merged = Array.isArray(rows) ? [...rows] : [];

    for (const signal of persistedPending) {
      if (!merged.some((row: any) => row.id === signal.id)) {
        merged.push(signal);
      }
    }

    console.log('[SIGNALS-FETCH] Query results:', {
      rowCount: merged.length,
      dbRowCount: Array.isArray(rows) ? rows.length : 0,
    });

    return merged;
  } catch (error) {
    console.warn('[SIGNALS-FETCH] DB query failed, falling back to persisted signals.', error);
    return persistedPending;
  }
}

async function persistSignal(signal: PersistedSignal) {
  const persisted = await getPersistedSignals();
  const existingIndex = persisted.findIndex((item) => item.id === signal.id);

  if (existingIndex >= 0) {
    persisted[existingIndex] = signal;
  } else {
    persisted.unshift(signal);
  }

  await savePersistedSignals(persisted);
}

async function savePendingSignal(signal: any) {
  try {
    console.log('[SIGNALS-SAVE] ===== SAVING SIGNAL TO DATABASE =====');
    console.log('[SIGNALS-SAVE] Signal object:', JSON.stringify(signal, null, 2));

    if (!isDbConfigured()) {
      console.warn('[SIGNALS-SAVE] Database is not configured; keeping the signal in persisted storage only.');
      await persistSignal({
        ...signal,
        status: 'pending',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });
      return signal;
    }

    await ensureSignalsTable();

    const direction = signal.action === 'CLOSE' ? null : signal.direction;
    const entryPrice = signal.action === 'CLOSE' ? null : signal.entryPrice;
    const lotSize = signal.action === 'CLOSE' ? null : signal.lotSize;

    const params = [
      signal.id,
      signal.followerKey,
      signal.currencyPair || 'ALL',
      direction,
      signal.action,
      entryPrice,
      signal.stopLoss,
      signal.takeProfit,
      signal.profit != null && signal.profit !== '' ? String(signal.profit) : null,
      lotSize,
      signal.orderType,
      signal.comment,
    ];

    console.log('[SIGNALS-SAVE] Parameters to insert:', {
      id: params[0],
      follower_key: params[1],
      currency_pair: params[2],
      direction: params[3],
      action: params[4],
      entry_price: params[5],
      stop_loss: params[6],
      take_profit: params[7],
      profit: params[8],
      lot_size: params[9],
      order_type: params[10],
      comment: params[11],
    });

    await persistSignal({
      ...signal,
      status: 'pending',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });

    const sql = `
      INSERT INTO ${signalsTable} (
        id,
        follower_key,
        currency_pair,
        direction,
        action,
        entry_price,
        stop_loss,
        take_profit,
        profit,
        lot_size,
        order_type,
        comment,
        status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending')
      ON DUPLICATE KEY UPDATE
        follower_key = VALUES(follower_key),
        currency_pair = VALUES(currency_pair),
        direction = VALUES(direction),
        action = VALUES(action),
        entry_price = VALUES(entry_price),
        stop_loss = VALUES(stop_loss),
        take_profit = VALUES(take_profit),
        profit = VALUES(profit),
        lot_size = VALUES(lot_size),
        order_type = VALUES(order_type),
        comment = VALUES(comment),
        status = VALUES(status),
        updated_at = CURRENT_TIMESTAMP
    `;

    console.log('[SIGNALS-SAVE] Executing INSERT query...');
    const result = await query(sql, params);

    console.log('[SIGNALS-SAVE] ✅ INSERT result:', {
      affectedRows: (result as any).affectedRows,
      insertId: (result as any).insertId,
      changeTime: (result as any).changedRows,
      fullResult: result,
    });

    console.log('[SIGNALS-SAVE] ✅ SIGNAL SAVED:', {
      signalId: signal.id,
      currencyPair: signal.currencyPair,
      direction: direction,
      action: signal.action,
      status: 'pending',
      timestamp: new Date().toISOString(),
    });

    await persistSignal({
      ...signal,
      status: 'pending',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });

    return signal;
  } catch (error) {
    console.error('[SIGNALS-SAVE] ❌ DATABASE SAVE ERROR:', {
      error: error instanceof Error ? error.message : String(error),
      stack: error instanceof Error ? error.stack : undefined,
      signal,
      timestamp: new Date().toISOString(),
    });

    await persistSignal({
      ...signal,
      status: 'pending',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });

    return signal;
  }
}

async function fetchWithTimeout(url: string, options: RequestInit = {}, timeoutMs = 3000) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') {
      throw new Error(`Bridge request timed out after ${timeoutMs}ms`);
    }
    throw error;
  } finally {
    clearTimeout(timeoutId);
  }
}

async function relaySignalToBridge(signal: any, requestPayload: any, requestUrl: string) {
  const bridgeUrl = process.env.MT5_BRIDGE_URL || process.env.NEXT_PUBLIC_MT5_BRIDGE_URL || requestPayload?.bridgeUrl || requestPayload?.bridgeEndpoint || requestPayload?.endpoint;

  if (!bridgeUrl) {
    return { forwarded: false, reason: 'No bridge endpoint configured.' };
  }

  const timeoutMs = Number(process.env.MT5_BRIDGE_TIMEOUT_MS || process.env.NEXT_PUBLIC_MT5_BRIDGE_TIMEOUT_MS || 3000);

  let resolvedBridgeUrl: URL;
  try {
    resolvedBridgeUrl = new URL(bridgeUrl, requestUrl);
  } catch (error) {
    console.warn('[SIGNALS-BRIDGE] Invalid bridge URL configured:', bridgeUrl, error);
    return { forwarded: false, reason: 'Invalid bridge endpoint configured.' };
  }

  const currentOrigin = new URL(requestUrl).origin;
  const normalizedBridgePath = resolvedBridgeUrl.pathname.replace(/\/+$/, '');
  if (resolvedBridgeUrl.origin === currentOrigin && normalizedBridgePath === '/api/signals') {
    console.warn('[SIGNALS-BRIDGE] Skipping relay to self-referential bridge endpoint.', {
      bridgeUrl: resolvedBridgeUrl.toString(),
      requestUrl,
    });
    return { forwarded: false, reason: 'Bridge endpoint points to local signal route; relay skipped to avoid recursive loop.' };
  }

  try {
    const targetUrl = resolvedBridgeUrl.toString();
    console.log('[SIGNALS-BRIDGE] Forwarding signal to bridge endpoint:', {
      bridgeUrl,
      resolvedBridgeUrl: targetUrl,
      timeoutMs,
    });

    const forwardPayload = {
      ...requestPayload,
      ...signal,
      symbol: signal.currencyPair || requestPayload?.symbol,
      side: signal.direction || requestPayload?.side,
      volume: signal.lotSize ?? requestPayload?.volume,
      signalId: signal.id,
      follower_key: signal.followerKey || requestPayload?.follower_key || requestPayload?.followerKey,
      source: 'igrow-signals-api',
      forwardedAt: new Date().toISOString(),
    };

    const response = await fetchWithTimeout(targetUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(forwardPayload),
    }, timeoutMs);

    const bodyText = await response.text();
    return {
      forwarded: response.ok,
      status: response.status,
      body: bodyText,
    };
  } catch (error) {
    console.warn('[SIGNALS-BRIDGE] Relay failed.', error);
    return { forwarded: false, error: error instanceof Error ? error.message : String(error) };
  }
}

async function acknowledgeSignal(signalId: string) {
  await ensureSignalsTable();
  const result = await query(`
    UPDATE ${signalsTable}
    SET status = 'acknowledged', acknowledged_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `, [signalId]);

  return Boolean((result as any).affectedRows !== 0);
}

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const followerKey = url.searchParams.get('followerKey') || undefined;
    const sinceParam = url.searchParams.get('since');
  const sinceTimestamp = sinceParam !== null ? Number(sinceParam) : undefined;

  if (sinceParam !== null && Number.isNaN(sinceTimestamp)) {
    console.warn('[SIGNALS-GET] Invalid since timestamp received from MT5:', { sinceParam });
    return NextResponse.json({
      success: false,
      error: 'Invalid since timestamp.'
    }, { status: 400 });
  }
    console.log('[SIGNALS-GET] ===== POLL REQUEST FROM MT5 =====');
    console.log('[SIGNALS-GET] Query parameters:', {
      followerKey,
      sinceParam,
      sinceTimestamp,
      currentTime: new Date().toISOString(),
      currentUnixSeconds: Math.floor(Date.now() / 1000),
      timestamp: new Date().toISOString(),
    });

    const pendingSignals = await fetchPendingSignals(followerKey, sinceTimestamp);

    console.log('[SIGNALS-GET] ✅ Query results:', {
      count: pendingSignals.length,
      followerKey,
      sinceTimestamp,
      signals: pendingSignals.map(s => ({
        id: s.id,
        currencyPair: s.currencyPair,
        direction: s.direction,
        createdAt: s.createdAt,
      })),
      timestamp: new Date().toISOString(),
    });

    return NextResponse.json({ 
      success: true, 
      signals: pendingSignals,
      count: pendingSignals.length,
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    console.error('[SIGNALS-GET] ❌ GET error:', {
      error: errorMessage,
      timestamp: new Date().toISOString(),
    });
    
    return NextResponse.json({ 
      success: false, 
      error: errorMessage 
    }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const startTime = Date.now();
  try {
    const payload = await request.json().catch(() => ({}));

    console.log('[SIGNALS-POST] ===== BROADCAST SIGNAL RECEIVED =====');
    console.log('[SIGNALS-POST] Raw payload:', JSON.stringify(payload, null, 2));
    console.log('[SIGNALS-POST] Payload keys:', Object.keys(payload));
    console.log('[SIGNALS-POST] Request details:', {
      action: payload.action,
      currencyPair: payload.currencyPair || payload.symbol,
      direction: payload.direction || payload.side,
      entryPrice: payload.entryPrice,
      timestamp: new Date().toISOString(),
    });

    // Handle signal acknowledgement
    if (payload.action === 'ack' && payload.signalId) {
      try {
        const acknowledged = await acknowledgeSignal(payload.signalId);
        console.log('[SIGNALS-POST] Acknowledgement processed:', {
          signalId: payload.signalId,
          acknowledged,
          timestamp: new Date().toISOString(),
        });
        return NextResponse.json({ 
          success: acknowledged, 
          acknowledged: acknowledged, 
          signalId: payload.signalId 
        });
      } catch (ackError) {
        console.error('[SIGNALS-POST] Ack error:', ackError);
        throw ackError;
      }
    }

    // Normalize and validate signal payload
    const signal = normalizeSignalPayload(payload);
    
    console.log('[SIGNALS-POST] Normalized signal:', JSON.stringify(signal, null, 2));
    console.log('[SIGNALS-POST] Validation checks:', {
      hasCurrencyPair: !!signal.currencyPair,
      currencyPair: signal.currencyPair,
      hasDirection: !!signal.direction,
      direction: signal.direction,
      entryPrice: signal.entryPrice,
      entryPriceValid: signal.entryPrice != null && signal.entryPrice > 0,
      action: signal.action,
    });
    
    // For CLOSE actions, currencyPair can be empty/null/ALL to close all positions
    const isCloseAll = signal.action === 'CLOSE' && (!signal.currencyPair || signal.currencyPair === 'ALL' || signal.currencyPair === '*');
    
    if (!signal.currencyPair && !isCloseAll) {
      console.warn('[SIGNALS-POST] ❌ VALIDATION FAILED: Missing currencyPair', { 
        payload, 
        signal,
        originalCurrencyPair: payload.currencyPair,
        originalSymbol: payload.symbol,
      });
      return NextResponse.json({ 
        success: false, 
        error: 'currencyPair is required.' 
      }, { status: 400 });
    }
    
    if (signal.action === 'OPEN' && !signal.direction) {
      console.warn('[SIGNALS-POST] ❌ VALIDATION FAILED: Missing direction for OPEN signal', { 
        payload, 
        signal,
        originalDirection: payload.direction,
        originalSide: payload.side,
      });
      return NextResponse.json({ 
        success: false, 
        error: 'direction is required for OPEN signals.' 
      }, { status: 400 });
    }

    if (signal.action === 'OPEN' && signal.entryPrice != null && signal.entryPrice <= 0) {
      console.warn('[SIGNALS-POST] ⚠ Invalid entry price supplied; MT5 will resolve the market price automatically', { 
        signal,
        originalEntryPrice: payload.entryPrice,
      });
    }
    
    // Log signal type
    if (signal.action === 'CLOSE') {
      console.log('[SIGNALS-POST] ✅ CLOSE signal validated:', {
        closeType: isCloseAll ? 'CLOSE ALL' : `CLOSE ${signal.currencyPair}`,
        currencyPair: signal.currencyPair,
      });
    } else {
      console.log('[SIGNALS-POST] ✅ OPEN signal validated:', {
        currencyPair: signal.currencyPair,
        direction: signal.direction,
        entryPrice: signal.entryPrice,
      });
    }

    // Save signal to database
    console.log('[SIGNALS-POST] ✅ All validations passed, saving to database...');
    const saved = await savePendingSignal(signal);
    await syncTradeHistory(signal);
    const bridgeResult = await relaySignalToBridge(signal, payload, request.url);

    if (bridgeResult.forwarded) {
      console.log('[SIGNALS-POST] ✅ Signal forwarded to MT5 bridge:', {
        signalId: saved.id,
        status: bridgeResult.status,
        body: bridgeResult.body,
      });
    } else if (bridgeResult.reason) {
      console.log('[SIGNALS-POST] ℹ️ No MT5 bridge endpoint configured; local persistence only.', {
        signalId: saved.id,
        reason: bridgeResult.reason,
      });
    } else {
      console.warn('[SIGNALS-POST] ⚠️ MT5 bridge relay failed.', bridgeResult);
    }

    console.log('[SIGNALS-POST] ✅ SIGNAL SAVED SUCCESSFULLY:', {
      signalId: saved.id,
      currencyPair: saved.currencyPair,
      direction: saved.direction,
      status: 'pending',
      followerKey: saved.followerKey,
      processingTimeMs: Date.now() - startTime,
      timestamp: new Date().toISOString(),
    });

    return NextResponse.json({ 
      success: true, 
      signal: saved, 
      bridge: bridgeResult,
      message: 'Signal queued for MT5 bridge delivery.' 
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    console.error('[SIGNALS-POST] ❌ POST ERROR:', {
      error: errorMessage,
      stack: error instanceof Error ? error.stack : undefined,
      processingTimeMs: Date.now() - startTime,
      timestamp: new Date().toISOString(),
    });
    
    return NextResponse.json({ 
      success: false, 
      error: errorMessage 
    }, { status: 500 });
  }
}

// Debug endpoint to verify signal persistence
export async function HEAD(request: Request) {
  try {
    const url = new URL(request.url);
    const debug = url.searchParams.get('debug') === 'true';
    
    if (!debug) {
      return NextResponse.json({ ok: true });
    }

    console.log('[SIGNALS-DEBUG] ===== DEBUG INFO REQUEST =====');

    let pendingRows: any[] = [];
    let recentRows: any[] = [];
    let acknowledgedRows: any[] = [];
    let dbConnected = false;

    try {
      if (isDbConfigured()) {
        await ensureSignalsTable();
        dbConnected = true;

        pendingRows = await query(`
          SELECT 
            id,
            follower_key,
            currency_pair,
            direction,
            action,
            status,
            created_at,
            acknowledged_at
          FROM ${signalsTable}
          WHERE status = 'pending'
          ORDER BY created_at DESC
          LIMIT 20
        `);

        recentRows = await query(`
          SELECT 
            id,
            follower_key,
            currency_pair,
            direction,
            action,
            status,
            created_at,
            acknowledged_at
          FROM ${signalsTable}
          WHERE created_at >= DATE_SUB(NOW(), INTERVAL 1 HOUR)
          ORDER BY created_at DESC
          LIMIT 20
        `);

        acknowledgedRows = await query(`
          SELECT 
            id,
            follower_key,
            currency_pair,
            direction,
            action,
            status,
            created_at,
            acknowledged_at
          FROM ${signalsTable}
          WHERE status = 'acknowledged' 
            AND acknowledged_at >= DATE_SUB(NOW(), INTERVAL 1 HOUR)
          ORDER BY acknowledged_at DESC
          LIMIT 10
        `);
      }
    } catch (error) {
      console.warn('[SIGNALS-DEBUG] Database unavailable; using persisted signal storage.', error);
      dbConnected = false;
    }

    if (!dbConnected) {
      const persisted = await getPersistedSignals();
      pendingRows = persisted.filter((signal) => signal.status === 'pending');
      recentRows = persisted.slice(0, 20);
      acknowledgedRows = persisted.filter((signal) => signal.status === 'acknowledged').slice(0, 10);
    }

    console.log('[SIGNALS-DEBUG] ✅ Debug info:', {
      pendingCount: Array.isArray(pendingRows) ? pendingRows.length : 0,
      recentCount: Array.isArray(recentRows) ? recentRows.length : 0,
      acknowledgedCount: Array.isArray(acknowledgedRows) ? acknowledgedRows.length : 0,
      dbConnected,
    });

    return NextResponse.json({
      success: true,
      debug: {
        timestamp: new Date().toISOString(),
        pendingSignals: pendingRows,
        recentSignals: recentRows,
        acknowledgedSignals: acknowledgedRows,
        dbConnected,
      }
    });
  } catch (error) {
    console.error('[SIGNALS-DEBUG] ❌ Error:', error);
    return NextResponse.json({
      success: false,
      debug: {
        error: error instanceof Error ? error.message : String(error),
        dbConnected: false,
      }
    }, { status: 500 });
  }
}
