import { NextResponse } from 'next/server';
import { query, isDbConfigured } from '@/lib/db';
import { getPersistedTrades, savePersistedTrades, type PersistedTrade } from '@/lib/persistence';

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
  await query(`ALTER TABLE ${tradesTable} MODIFY entry_price VARCHAR(64) NULL;`).catch(() => null);
  await query(`ALTER TABLE ${tradesTable} MODIFY stop_loss VARCHAR(64) NULL;`).catch(() => null);
  await query(`ALTER TABLE ${tradesTable} MODIFY take_profit VARCHAR(64) NULL;`).catch(() => null);
  await addColumnIfMissing(tradesTable, 'profit', 'VARCHAR(64) NULL');
  await query(`ALTER TABLE ${tradesTable} MODIFY profit VARCHAR(64) NULL;`).catch(() => null);
  await query(`ALTER TABLE ${tradesTable} MODIFY comment TEXT NULL;`).catch(() => null);
}

async function syncPersistedTradesToDatabase(trades: PersistedTrade[]) {
  if (!isDbConfigured()) return;

  try {
    await ensureTradesTable();
    await query(`DELETE FROM ${tradesTable}`);

    for (const trade of trades) {
      await query(
        `INSERT INTO ${tradesTable} (id, symbol, side, lots, entry_price, stop_loss, take_profit, profit, comment, status, opened_at, closed_at, close_reason, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())`,
        [
          trade.id,
          trade.symbol,
          trade.side,
          trade.lots,
          trade.entryPrice,
          trade.stopLoss,
          trade.takeProfit,
          trade.profit || null,
          trade.comment,
          trade.status,
          trade.openedAt,
          trade.closedAt || null,
          trade.closeReason || null,
        ]
      );
    }
  } catch (error) {
    console.warn('[TRADES] Failed to sync persisted trades to DB.', error);
  }
}

async function withTradePersistenceFallback<T>(dbOperation: () => Promise<T>, fallback: () => Promise<T>): Promise<T> {
  try {
    return await dbOperation();
  } catch (error) {
    console.warn('Trade database operation failed, using persisted storage fallback.', error);
    return fallback();
  }
}

function normalizeTradePayload(payload: any) {
  return {
    id: payload.id || payload.tradeId || `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    symbol: String(payload.symbol || payload.currencyPair || '').trim().toUpperCase().replace(/\s+/g, '').replace(/\//g, ''),
    side: String(payload.side || payload.direction || 'BUY').toUpperCase(),
    lots: payload.lots ?? payload.volume ?? '0.01',
    entryPrice: payload.entryPrice != null && payload.entryPrice !== '' ? String(payload.entryPrice) : 'Market',
    stopLoss: payload.stopLoss != null && payload.stopLoss !== '' ? String(payload.stopLoss) : '—',
    takeProfit: payload.takeProfit != null && payload.takeProfit !== '' ? String(payload.takeProfit) : '—',
    profit: payload.profit != null && payload.profit !== '' ? String(payload.profit) : payload.pnl != null && payload.pnl !== '' ? String(payload.pnl) : undefined,
    comment: payload.comment || '',
    status: payload.status === 'closed' ? 'closed' : 'open',
    openedAt: payload.openedAt || new Date().toISOString(),
    closedAt: payload.closedAt || null,
    closeReason: payload.closeReason || null,
  };
}

export async function GET() {
  try {
    const persistedTrades = await getPersistedTrades();

    if (!isDbConfigured()) {
      return NextResponse.json({ success: true, trades: persistedTrades });
    }

    return withTradePersistenceFallback(
      async () => {
        await ensureTradesTable();
        const rows = await query<any>(`
          SELECT
            id,
            symbol,
            side,
            lots,
            entry_price AS entryPrice,
            stop_loss AS stopLoss,
            take_profit AS takeProfit,
            profit AS profit,
            comment,
            status,
            opened_at AS openedAt,
            closed_at AS closedAt,
            close_reason AS closeReason
          FROM ${tradesTable}
          ORDER BY opened_at DESC, created_at DESC
        `);

        if (rows.length === 0 && persistedTrades.length > 0) {
          await syncPersistedTradesToDatabase(persistedTrades);
          return NextResponse.json({ success: true, trades: persistedTrades });
        }

        return NextResponse.json({ success: true, trades: rows });
      },
      async () => {
        return NextResponse.json({ success: true, trades: persistedTrades });
      }
    );
  } catch (error) {
    return NextResponse.json({ success: false, error: error instanceof Error ? error.message : String(error) }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const payload = await request.json().catch(() => ({}));

    const action = String(payload.action || 'create').toLowerCase();
    const normalized = normalizeTradePayload(payload);

    if (!isDbConfigured()) {
      const persistedTrades = await getPersistedTrades();
      const nextTrades = [...persistedTrades];

      if (action === 'close') {
        const tradeId = payload.tradeId || payload.id;
        if (!tradeId) {
          return NextResponse.json({ success: false, error: 'tradeId is required for close action' }, { status: 400 });
        }

        const closedAt = payload.closedAt || new Date().toISOString();
        const index = nextTrades.findIndex((trade) => trade.id === tradeId && trade.status === 'open');
        if (index !== -1) {
          nextTrades[index] = {
            ...nextTrades[index],
            status: 'closed',
            closedAt,
            closeReason: payload.closeReason || 'Manual close',
            profit: payload.profit != null && payload.profit !== '' ? String(payload.profit) : nextTrades[index].profit,
          };
        }
        await savePersistedTrades(nextTrades);
        return NextResponse.json({ success: true, trade: nextTrades.find((trade) => trade.id === tradeId) || null });
      }

      if (action === 'close-all') {
        const closedAt = payload.closedAt || new Date().toISOString();
        const updatedTrades: PersistedTrade[] = nextTrades.map((trade) => (trade.status === 'open' ? { ...trade, status: 'closed' as const, closedAt, closeReason: payload.closeReason || 'Close all' } : trade));
        await savePersistedTrades(updatedTrades);
        return NextResponse.json({ success: true, trades: updatedTrades, updated: updatedTrades.filter((trade) => trade.status === 'closed').length });
      }

      const existingIndex = nextTrades.findIndex((trade) => trade.id === normalized.id);
      const tradeEntry: PersistedTrade = {
        id: normalized.id,
        symbol: normalized.symbol,
        side: normalized.side,
        lots: normalized.lots,
        entryPrice: normalized.entryPrice,
        stopLoss: normalized.stopLoss,
        takeProfit: normalized.takeProfit,
        profit: normalized.profit,
        comment: normalized.comment,
        status: normalized.status as PersistedTrade['status'],
        openedAt: normalized.openedAt,
        closedAt: normalized.closedAt || undefined,
        closeReason: normalized.closeReason || undefined,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      if (existingIndex >= 0) {
        nextTrades[existingIndex] = tradeEntry;
      } else {
        nextTrades.unshift(tradeEntry);
      }
      await savePersistedTrades(nextTrades);
      return NextResponse.json({ success: true, trade: tradeEntry });
    }

    return withTradePersistenceFallback(
      async () => {
        await ensureTradesTable();

        if (action === 'close') {
          const tradeId = payload.tradeId || payload.id;
          if (!tradeId) {
            return NextResponse.json({ success: false, error: 'tradeId is required for close action' }, { status: 400 });
          }

          const closedAt = payload.closedAt || new Date().toISOString();
          await query(
            `UPDATE ${tradesTable} SET status = 'closed', closed_at = ?, close_reason = ?, profit = COALESCE(?, profit) WHERE id = ? AND status = 'open'`,
            [closedAt, payload.closeReason || 'Manual close', payload.profit != null && payload.profit !== '' ? String(payload.profit) : null, tradeId]
          );

          const rows = await query<any>(`SELECT id, symbol, side, lots, entry_price AS entryPrice, stop_loss AS stopLoss, take_profit AS takeProfit, profit AS profit, comment, status, opened_at AS openedAt, closed_at AS closedAt, close_reason AS closeReason FROM ${tradesTable} WHERE id = ? LIMIT 1`, [tradeId]);
          return NextResponse.json({ success: true, trade: rows[0] || null });
        }

        if (action === 'close-all') {
          const closedAt = payload.closedAt || new Date().toISOString();
          const result = await query(`UPDATE ${tradesTable} SET status = 'closed', closed_at = ?, close_reason = ? WHERE status = 'open'`, [closedAt, payload.closeReason || 'Close all']);
          const rows = await query<any>(`SELECT id, symbol, side, lots, entry_price AS entryPrice, stop_loss AS stopLoss, take_profit AS takeProfit, profit AS profit, comment, status, opened_at AS openedAt, closed_at AS closedAt, close_reason AS closeReason FROM ${tradesTable} WHERE status = 'closed' ORDER BY closed_at DESC`);
          return NextResponse.json({ success: true, trades: rows, updated: (result as any).affectedRows || 0 });
        }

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
            normalized.id,
            normalized.symbol,
            normalized.side,
            normalized.lots,
            normalized.entryPrice,
            normalized.stopLoss,
            normalized.takeProfit,
            normalized.profit || null,
            normalized.comment,
            normalized.status,
            normalized.openedAt,
            normalized.closedAt,
            normalized.closeReason,
          ]
        );

        const rows = await query<any>(`SELECT id, symbol, side, lots, entry_price AS entryPrice, stop_loss AS stopLoss, take_profit AS takeProfit, profit AS profit, comment, status, opened_at AS openedAt, closed_at AS closedAt, close_reason AS closeReason FROM ${tradesTable} WHERE id = ? LIMIT 1`, [normalized.id]);
        return NextResponse.json({ success: true, trade: rows[0] || null });
      },
      async () => {
        const persistedTrades = await getPersistedTrades();
        const nextTrades = [...persistedTrades];

        if (action === 'close') {
          const tradeId = payload.tradeId || payload.id;
          if (!tradeId) {
            return NextResponse.json({ success: false, error: 'tradeId is required for close action' }, { status: 400 });
          }

          const closedAt = payload.closedAt || new Date().toISOString();
          const index = nextTrades.findIndex((trade) => trade.id === tradeId && trade.status === 'open');
          if (index !== -1) {
            nextTrades[index] = {
              ...nextTrades[index],
              status: 'closed',
              closedAt,
              closeReason: payload.closeReason || 'Manual close',
              profit: payload.profit != null && payload.profit !== '' ? String(payload.profit) : nextTrades[index].profit,
            };
          }
          await savePersistedTrades(nextTrades);
          return NextResponse.json({ success: true, trade: nextTrades.find((trade) => trade.id === tradeId) || null });
        }

        if (action === 'close-all') {
          const closedAt = payload.closedAt || new Date().toISOString();
          const updatedTrades: PersistedTrade[] = nextTrades.map((trade) => (trade.status === 'open' ? { ...trade, status: 'closed' as const, closedAt, closeReason: payload.closeReason || 'Close all' } : trade));
          await savePersistedTrades(updatedTrades);
          return NextResponse.json({ success: true, trades: updatedTrades, updated: updatedTrades.filter((trade) => trade.status === 'closed').length });
        }

        const existingIndex = nextTrades.findIndex((trade) => trade.id === normalized.id);
        const tradeEntry: PersistedTrade = {
          id: normalized.id,
          symbol: normalized.symbol,
          side: normalized.side,
          lots: normalized.lots,
          entryPrice: normalized.entryPrice,
          stopLoss: normalized.stopLoss,
          takeProfit: normalized.takeProfit,
          profit: normalized.profit,
          comment: normalized.comment,
          status: normalized.status as PersistedTrade['status'],
          openedAt: normalized.openedAt,
          closedAt: normalized.closedAt || undefined,
          closeReason: normalized.closeReason || undefined,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
        if (existingIndex >= 0) {
          nextTrades[existingIndex] = tradeEntry;
        } else {
          nextTrades.unshift(tradeEntry);
        }
        await savePersistedTrades(nextTrades);
        return NextResponse.json({ success: true, trade: tradeEntry });
      }
    );
  } catch (error) {
    return NextResponse.json({ success: false, error: error instanceof Error ? error.message : String(error) }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const url = new URL(request.url);
    const tradeId = url.searchParams.get('tradeId');
    if (!tradeId) {
      return NextResponse.json({ success: false, error: 'tradeId is required' }, { status: 400 });
    }

    await ensureTradesTable();
    if (!isDbConfigured()) {
      const persistedTrades = await getPersistedTrades();
      const nextTrades = persistedTrades.filter((trade) => trade.id !== tradeId);
      await savePersistedTrades(nextTrades);
      return NextResponse.json({ success: true, deleted: persistedTrades.length - nextTrades.length });
    }

    const result = await query(`DELETE FROM ${tradesTable} WHERE id = ?`, [tradeId]);
    return NextResponse.json({ success: true, deleted: (result as any).affectedRows || 0 });
  } catch (error) {
    return NextResponse.json({ success: false, error: error instanceof Error ? error.message : String(error) }, { status: 500 });
  }
}
