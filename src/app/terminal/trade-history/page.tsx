"use client";

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, History, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { safeJson } from '@/lib/utils';

type TradeRecord = {
  id: string;
  symbol: string;
  side: string;
  lots: string;
  entryPrice: string;
  stopLoss: string;
  takeProfit: string;
  profit?: string;
  comment: string;
  status: 'open' | 'closed';
  openedAt: string;
  closedAt?: string;
  closeReason?: string;
};

function formatTradeTimestamp(value?: string) {
  if (!value) return '—';
  try {
    return new Intl.DateTimeFormat(undefined, {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(new Date(value));
  } catch {
    return value;
  }
}

export default function TradeHistoryPage() {
  const router = useRouter();
  const [trades, setTrades] = useState<TradeRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [closingId, setClosingId] = useState<string | null>(null);

  const loadTrades = async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch('/api/trades', { cache: 'no-store' });
      const data = await safeJson(response);

      if (!response.ok) {
        setError(`Trade API returned ${response.status}: ${response.statusText}`);
        setTrades([]);
        return;
      }

      if (!data?.success) {
        setError(data?.error || 'Trade API returned an unexpected response');
        setTrades([]);
        return;
      }

      if (!Array.isArray(data.trades)) {
        setError('Trade API returned invalid trades payload');
        setTrades([]);
        return;
      }

      setTrades(data.trades as TradeRecord[]);
    } catch (error) {
      console.warn('Unable to load trade history:', error);
      setError(error instanceof Error ? error.message : String(error));
      setTrades([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const token = typeof window !== 'undefined' ? window.localStorage.getItem('igrow_admin_token') : null;
    if (token !== 'authenticated') {
      router.replace('/admin');
      return;
    }

    loadTrades();
  }, [router]);

  const openCount = useMemo(() => trades.filter((trade) => trade.status === 'open').length, [trades]);
  const closedCount = useMemo(() => trades.filter((trade) => trade.status === 'closed').length, [trades]);

  const handleCloseTrade = async (trade: TradeRecord) => {
    if (!trade || trade.status === 'closed') return;

    setClosingId(trade.id);
    const closeSignal = {
      id: crypto.randomUUID(),
      action: 'CLOSE',
      currencyPair: trade.symbol,
      comment: `Close ${trade.side} ${trade.symbol}`,
      timestamp: new Date().toISOString(),
    };

    try {
      const response = await fetch('/api/signals', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(closeSignal),
      });

      if (!response.ok) {
        throw new Error('Unable to send close signal to MT5 bridge');
      }

      const closedAt = new Date().toISOString();
      const tradeResponse = await fetch('/api/trades', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'close',
          tradeId: trade.id,
          closeReason: 'Manual close',
          closedAt,
        }),
      });
      const data = await safeJson(tradeResponse);
      if (!tradeResponse.ok || !data?.success) {
        throw new Error(data?.error || 'Unable to update trade status');
      }

      const updatedTrades: TradeRecord[] = trades.map((item): TradeRecord => {
        if (item.id === trade.id) {
          return { ...item, status: 'closed' as TradeRecord['status'], closedAt, closeReason: 'Manual close' } as TradeRecord;
        }
        return item;
      });

      setTrades(updatedTrades);
    } catch (error) {
      console.error('Trade close failed:', error);
    } finally {
      setClosingId(null);
    }
  };

  const handleDeleteTrade = async (tradeId: string) => {
    try {
      const response = await fetch(`/api/trades?tradeId=${encodeURIComponent(tradeId)}`, { method: 'DELETE' });
      const data = await safeJson(response);
      if (!response.ok || !data?.success) {
        throw new Error(data?.error || 'Unable to delete trade');
      }

      const updatedTrades = trades.filter((item) => item.id !== tradeId);
      setTrades(updatedTrades);
    } catch (error) {
      console.error('Trade delete failed:', error);
    }
  };

  return (
    <div className="min-h-screen bg-[#080D1B] text-white">
      <header className="border-b border-white/10 bg-black/20 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-primary/15 text-primary">
              <History className="h-5 w-5" />
            </div>
            <div>
              <p className="text-[10px] uppercase tracking-[0.35em] text-white/40">LEARN TRADING FREEDOM FOREVER</p>
              <h1 className="text-lg font-semibold">LEARN TRADING FREEDOM FOREVER</h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Button
              variant="outline"
              className="border-white/10 bg-white/5 text-white hover:bg-white/10"
              onClick={() => router.push('/')}
            >
              Home
            </Button>
            <Button
              variant="outline"
              className="border-white/10 bg-white/5 text-white hover:bg-white/10"
              onClick={() => router.push('/terminal')}
            >
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Terminal
            </Button>
            <Button
              variant="outline"
              className="border-sky-500/20 bg-sky-500/10 text-sky-300 hover:bg-sky-500/20"
              onClick={() => loadTrades()}
            >
              <RefreshCw className="mr-2 h-4 w-4" />
              Refresh
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <div className="mb-6 grid gap-4 md:grid-cols-3">
          <Card className="border border-white/10 bg-[#070D18]">
            <CardContent className="p-4">
              <p className="text-[11px] uppercase tracking-[0.28em] text-white/40">Total trades</p>
              <p className="mt-2 text-2xl font-semibold text-white">{trades.length}</p>
            </CardContent>
          </Card>
          <Card className="border border-white/10 bg-[#070D18]">
            <CardContent className="p-4">
              <p className="text-[11px] uppercase tracking-[0.28em] text-white/40">Open positions</p>
              <p className="mt-2 text-2xl font-semibold text-emerald-300">{openCount}</p>
            </CardContent>
          </Card>
          <Card className="border border-white/10 bg-[#070D18]">
            <CardContent className="p-4">
              <p className="text-[11px] uppercase tracking-[0.28em] text-white/40">Closed trades</p>
              <p className="mt-2 text-2xl font-semibold text-slate-300">{closedCount}</p>
            </CardContent>
          </Card>
        </div>

        <Card className="border border-white/10 bg-[#070D18] shadow-2xl shadow-black/30">
          <CardHeader className="border-b border-white/10 bg-[#081421] p-6">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-[10px] uppercase tracking-[0.35em] text-white/40">History</p>
                <CardTitle className="text-2xl font-semibold text-white">All trades</CardTitle>
              </div>
              <Badge className="border border-sky-500/20 bg-sky-500/10 text-sky-300">{loading ? 'Loading...' : `${trades.length} records`}</Badge>
            </div>
          </CardHeader>
          <CardContent className="p-6">
              {error ? (
                <div className="mb-4 rounded-[24px] border border-rose-500/20 bg-rose-500/10 p-4 text-sm text-rose-200">
                  <strong>Trade history load failed:</strong> {error}
                </div>
              ) : null}
            {loading ? (
              <div className="rounded-[24px] border border-white/10 bg-[#08131F] p-6 text-sm text-white/60">
                Loading trade history...
              </div>
            ) : trades.length === 0 ? (
              <div className="rounded-[24px] border border-white/10 bg-[#08131F] p-6 text-sm text-white/60">
                No trade history yet. Open or close a trade from the terminal to populate this page.
              </div>
            ) : (
              <div className="max-h-[560px] overflow-y-auto pr-2 space-y-3">
                {trades.map((trade) => (
                  <div key={trade.id} className="rounded-[24px] border border-white/10 bg-[#08131F] p-4 text-sm text-white">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="font-semibold text-white">{trade.symbol}</p>
                          <Badge className={trade.side === 'BUY' ? 'border border-emerald-500/20 bg-emerald-500/10 text-emerald-300' : 'border border-rose-500/20 bg-rose-500/10 text-rose-300'}>{trade.side}</Badge>
                          <Badge className={trade.status === 'open' ? 'border border-sky-500/20 bg-sky-500/10 text-sky-300' : 'border border-white/10 bg-white/10 text-white/70'}>{trade.status === 'open' ? 'Open' : 'Closed'}</Badge>
                        </div>
                        <p className="mt-2 text-xs text-white/50">Opened {formatTradeTimestamp(trade.openedAt)}</p>
                        {trade.closedAt ? <p className="text-xs text-white/50">Closed {formatTradeTimestamp(trade.closedAt)}</p> : null}
                        {trade.profit ? (
                          <p className={`mt-2 text-sm font-semibold ${trade.profit.startsWith('-') ? 'text-rose-300' : 'text-emerald-300'}`}>
                            Profit: {trade.profit}
                          </p>
                        ) : null}
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        {trade.status === 'closed' && trade.closeReason ? (
                          <Badge className="border border-white/10 bg-white/10 text-white/70">{trade.closeReason}</Badge>
                        ) : null}
                        {trade.status === 'closed' ? (
                          <Button
                            type="button"
                            onClick={() => handleDeleteTrade(trade.id)}
                            className="h-10 rounded-2xl border border-white/10 bg-white/5 text-white/70 hover:bg-white/10"
                          >
                            Delete
                          </Button>
                        ) : null}
                        {trade.status === 'open' ? (
                          <Button
                            type="button"
                            onClick={() => handleCloseTrade(trade)}
                            disabled={closingId === trade.id}
                            className="h-10 rounded-2xl border border-rose-500/20 bg-rose-500/10 text-rose-300 hover:bg-rose-500/20"
                          >
                            {closingId === trade.id ? 'Closing...' : 'Close'}
                          </Button>
                        ) : null}
                      </div>
                    </div>
                    <div className="mt-3 grid gap-2 sm:grid-cols-3 text-white/70">
                      <div className="rounded-2xl bg-white/5 px-3 py-2">
                        <p className="text-[11px] uppercase tracking-[0.28em] text-white/40">Entry</p>
                        <p className="mt-1 font-semibold text-white">{trade.entryPrice}</p>
                      </div>
                      <div className="rounded-2xl bg-white/5 px-3 py-2">
                        <p className="text-[11px] uppercase tracking-[0.28em] text-white/40">Lots</p>
                        <p className="mt-1 font-semibold text-white">{trade.lots}</p>
                      </div>
                      <div className="rounded-2xl bg-white/5 px-3 py-2">
                        <p className="text-[11px] uppercase tracking-[0.28em] text-white/40">Note</p>
                        <p className="mt-1 font-semibold text-white">{trade.comment}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
