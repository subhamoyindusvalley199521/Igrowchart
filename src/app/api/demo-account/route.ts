import { NextResponse } from 'next/server';
import { getDemoAccount, saveDemoAccount } from '@/lib/demo-account-management';
import type { PersistedDemoAccount } from '@/lib/persistence';

type DemoPosition = {
  id: string;
  symbol: string;
  side: 'BUY' | 'SELL';
  quantity: number;
  entryPrice: number;
  stopLoss?: number;
  margin: number;
  openedAt: string;
};

type ClosedPosition = DemoPosition & {
  exitPrice: number;
  profit: number;
  closedAt: string;
  closeReason?: 'manual' | 'stop-loss';
};

type AccountPayload = {
  balance: number;
  positions: DemoPosition[];
  history: ClosedPosition[];
};

function getUserId(request: Request) {
  const userId = request.headers.get('authorization')?.replace(/^Bearer\s+/i, '').trim() || '';
  return userId.length <= 100 ? userId : '';
}

function isDate(value: unknown): value is string {
  return typeof value === 'string' && Number.isFinite(Date.parse(value));
}

function isPosition(value: unknown): value is DemoPosition {
  if (!value || typeof value !== 'object') return false;
  const position = value as Record<string, unknown>;
  return typeof position.id === 'string' && position.id.length <= 100
    && typeof position.symbol === 'string' && position.symbol.length <= 20
    && (position.side === 'BUY' || position.side === 'SELL')
    && typeof position.quantity === 'number' && Number.isFinite(position.quantity) && position.quantity > 0 && position.quantity <= 1_000_000
    && typeof position.entryPrice === 'number' && Number.isFinite(position.entryPrice) && position.entryPrice > 0
    && (position.stopLoss === undefined
      || (typeof position.stopLoss === 'number' && Number.isFinite(position.stopLoss) && position.stopLoss > 0
        && (position.side === 'BUY' ? position.stopLoss < position.entryPrice : position.stopLoss > position.entryPrice)))
    && typeof position.margin === 'number' && Number.isFinite(position.margin) && position.margin >= 0
    && isDate(position.openedAt);
}

function isClosedPosition(value: unknown): value is ClosedPosition {
  if (!isPosition(value)) return false;
  const position = value as Record<string, unknown>;
  return typeof position.exitPrice === 'number' && Number.isFinite(position.exitPrice) && position.exitPrice > 0
    && typeof position.profit === 'number' && Number.isFinite(position.profit)
    && (position.closeReason === undefined || position.closeReason === 'manual' || position.closeReason === 'stop-loss')
    && isDate(position.closedAt);
}

function isAccountPayload(value: unknown): value is AccountPayload {
  if (!value || typeof value !== 'object') return false;
  const account = value as Record<string, unknown>;
  return typeof account.balance === 'number' && Number.isFinite(account.balance) && account.balance >= 0 && account.balance <= 1_000_000_000_000_000
    && Array.isArray(account.positions) && account.positions.length <= 2000 && account.positions.every(isPosition)
    && Array.isArray(account.history) && account.history.length <= 100 && account.history.every(isClosedPosition);
}

export async function GET(request: Request) {
  const userId = getUserId(request);
  if (!userId) return NextResponse.json({ success: false, error: 'Authentication required.' }, { status: 401 });

  try {
    const result = await getDemoAccount(userId);
    if (!result) return NextResponse.json({ success: false, error: 'Demo account not found.' }, { status: 404 });
    return NextResponse.json({ success: true, ...result });
  } catch (error) {
    console.error('Unable to load demo account:', error);
    return NextResponse.json({ success: false, error: 'Unable to load the demo account.' }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  const userId = getUserId(request);
  if (!userId) return NextResponse.json({ success: false, error: 'Authentication required.' }, { status: 401 });

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ success: false, error: 'Request body must be valid JSON.' }, { status: 400 });
  }

  if (!isAccountPayload(payload)) {
    return NextResponse.json({ success: false, error: 'Demo account data is invalid.' }, { status: 400 });
  }

  const account: PersistedDemoAccount = {
    userId,
    balance: payload.balance,
    positions: payload.positions,
    history: payload.history,
    updatedAt: new Date().toISOString(),
  };

  try {
    const saved = await saveDemoAccount(account);
    if (!saved) return NextResponse.json({ success: false, error: 'Demo account not found.' }, { status: 404 });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Unable to save demo account:', error);
    return NextResponse.json({ success: false, error: 'Unable to save the demo account.' }, { status: 500 });
  }
}
