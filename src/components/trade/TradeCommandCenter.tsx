"use client";

import { type FormEvent, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { SignalLow } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { safeJson } from '@/lib/utils';

const symbols = [
  'EUR/USD',
  'GBP/USD',
  'USD/JPY',
  'AUD/USD',
  'USD/CHF',
  'NZD/USD',
  'USD/CAD',
  'EUR/GBP',
  'BTC/USD',
  'ETH/USD',
  'LTC/USD',
  'XRP/USD',
  'SOL/USD',
];
const sides = ['BUY', 'SELL'];
const orderTypes = ['Market', 'Limit', 'Stop'];
// fallback servers kept for UI before DB is available
const fallbackServers = ['Vantage Live 2', 'Vantage Live 1', 'Vantage Demo'];

type MasterServer = {
  id: number;
  name: string;
  host: string;
  port: number;
  apiKey?: string | null;
  description?: string | null;
  active: number;
};

type FollowerAccount = {
  id: string;
  name: string;
  accountId: string;
  followers: number;
  performance: string;
  equity: string;
  balance: string;
  openTrades: number;
  lastSignal: string;
  risk: string;
};

type TradeRecord = {
  id: string;
  symbol: string;
  side: string;
  lots: string;
  entryPrice: string;
  stopLoss: string;
  takeProfit: string;
  comment: string;
  status: 'open' | 'closed';
  openedAt: string;
  closedAt?: string;
  closeReason?: string;
};

type TradeCommandCenterProps = {
  showFollowerTerminal?: boolean;
};

export function TradeCommandCenter({ showFollowerTerminal = true }: TradeCommandCenterProps) {
  const router = useRouter();
  const [symbol, setSymbol] = useState(symbols[0]);
  const [side, setSide] = useState(sides[0]);
  const [orderType, setOrderType] = useState(orderTypes[0]);
  const [volume, setVolume] = useState('0.01');
  const [stopLoss, setStopLoss] = useState('1.08200');
  const [takeProfit, setTakeProfit] = useState('1.09100');
  const [comment, setComment] = useState('');
  const [followerKey, setFollowerKey] = useState('');
  const [logs, setLogs] = useState<string[]>([]);
  const [followerAccounts, setFollowerAccounts] = useState<FollowerAccount[]>([]);
  const [status, setStatus] = useState('Ready to send MT5 signals');
  const [sending, setSending] = useState(false);
  const [endpoint, setEndpoint] = useState('/api/signals');
  const [masters, setMasters] = useState<MasterServer[]>([]);
  const [activeServer, setActiveServer] = useState<string>(fallbackServers[0]);
  const [masterHost, setMasterHost] = useState<string>('');
  const [connected, setConnected] = useState(false);
  const [entryPrice, setEntryPrice] = useState('');
  const [closeSymbol, setCloseSymbol] = useState('');
  const [trades, setTrades] = useState<TradeRecord[]>([]);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      setEndpoint(`${window.location.origin}/api/signals`);
    }
  }, []);

  const loadTrades = async () => {
    try {
      const response = await fetch('/api/trades', { cache: 'no-store' });
      const data = await safeJson(response);
      if (response.ok && data?.success) {
        setTrades(Array.isArray(data.trades) ? data.trades : []);
      }
    } catch (error) {
      console.warn('Unable to restore trade history:', error);
    }
  };

  useEffect(() => {
    loadTrades();
  }, []);

  useEffect(() => {
    const loadMasters = async () => {
      try {
        const res = await fetch('/api/admin/masters', { cache: 'no-store' });
        const data = await safeJson(res);
        if (res.ok && data?.success && Array.isArray(data.masters)) {
          const activeMasters = data.masters.filter((m: MasterServer) => m.active == 1);
          setMasters(activeMasters);
          if (activeMasters.length) {
            setActiveServer(String(activeMasters[0].id));
            if (!masterHost) setMasterHost(activeMasters[0].host || '');
          }
        }
      } catch (err) {
        console.warn('Failed to load master servers:', err);
      }
    };
    loadMasters();
  }, []);

  const normalizeTradeSymbol = (value: string) => value.trim().toUpperCase().replace(/\s+/g, '').replace(/\//g, '');

  const formatTradeTimestamp = (value?: string) => {
    if (!value) return '—';
    try {
      return new Intl.DateTimeFormat(undefined, {
        dateStyle: 'medium',
        timeStyle: 'short',
      }).format(new Date(value));
    } catch {
      return value;
    }
  };

  const closeMatchingTrades = (matcher: (trade: TradeRecord) => boolean, reason: string) => {
    const closedAt = new Date().toISOString();
    setTrades((prev) => {
      const updatedTrades: TradeRecord[] = prev.map((trade) => (
        trade.status === 'open' && matcher(trade)
          ? { ...trade, status: 'closed' as const, closedAt, closeReason: reason }
          : trade
      ));
      return updatedTrades;
    });
  };

  const handleConnect = () => {
    setConnected(true);
    setStatus('Master node connected');
    const selected = masters.find((m) => String(m.id) === String(activeServer));
    const endpointName = masterHost ? masterHost : selected ? selected.name : activeServer;
    setLogs((prev) => [`Connected to ${endpointName}`, ...prev]);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();

    const normalizedSymbol = symbol.trim().toUpperCase().replace(/\s+/g, '').replace(/\//g, '');
    const normalizedEntryPrice = entryPrice.trim() ? Number(entryPrice) : null;

    setSending(true);
    setStatus('Broadcasting signal...');

    const signalId = crypto.randomUUID();
    const payload = {
      // Primary fields expected by the bridge
      id: signalId,
      currencyPair: normalizedSymbol,
      direction: side,
      action: 'OPEN',
      orderType,
      lotSize: Number(volume),
      entryPrice: normalizedEntryPrice,
      stopLoss: stopLoss ? Number(stopLoss) : 0,
      takeProfit: takeProfit ? Number(takeProfit) : 0,
      comment,
      followerKey: followerKey || null,
      timestamp: new Date().toISOString(),

      // Compatibility aliases used by other projects (helps tradecopy12 compatibility)
      symbol: normalizedSymbol,
      side,
      volume: Number(volume),
      follower_key: followerKey || null,
      signalId,
    };

    console.log('[FRONTEND] Broadcasting signal:', {
      signalId,
      symbol,
      side,
      volume,
      entryPrice,
      payload,
    });

    try {
      const response = await fetch(endpoint || '/api/signals', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      const data = await safeJson(response);
      
      console.log('[FRONTEND] Signal response:', {
        status: response.status,
        ok: response.ok,
        data,
      });

      if (!response.ok) {
        throw new Error(data?.error || data?.message || `Signal API error (${response.status})`);
      }

      const entryLabel = normalizedEntryPrice != null ? ` @ ${normalizedEntryPrice}` : ' (market price)';
      const responseTrade = await fetch('/api/trades', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: signalId,
          symbol: normalizedSymbol,
          side,
          lots: volume,
          entryPrice: normalizedEntryPrice != null ? String(normalizedEntryPrice) : 'Market',
          stopLoss: stopLoss ? String(stopLoss) : '—',
          takeProfit: takeProfit ? String(takeProfit) : '—',
          comment: comment || 'Manual MT5 signal',
          status: 'open',
          openedAt: new Date().toISOString(),
        }),
      });
      const tradeData = await safeJson(responseTrade);
      if (responseTrade.ok && tradeData?.success) {
        setTrades((prev) => [tradeData.trade, ...prev]);
      }
      setLogs((prev) => [
        `✓ Signal stored: ${side} ${normalizedSymbol} ${volume} lots${entryLabel}${data?.signal?.id ? ` [${data.signal.id}]` : ''}`,
        ...prev
      ]);
      setStatus('Broadcast successful');
      setComment('');
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown error';
      console.error('[FRONTEND] Signal broadcast error:', message);
      setLogs((prev) => [`✗ Signal error: ${message}`, ...prev]);
      setStatus(`Broadcast failed: ${message}`);
    } finally {
      setSending(false);
    }
  };

  const handleCloseAll = async () => {
    setSending(true);
    setStatus('Closing all positions...');

    const closeSignal = {
      id: crypto.randomUUID(),
      action: 'CLOSE',
      currencyPair: 'ALL',
      comment: 'Close all positions',
      timestamp: new Date().toISOString(),
    };

    console.log('[FRONTEND] Broadcasting CLOSE ALL signal:', closeSignal);

    try {
      const response = await fetch(endpoint || '/api/signals', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(closeSignal),
      });

      const data = await safeJson(response);
      
      console.log('[FRONTEND] CLOSE ALL response:', {
        status: response.status,
        ok: response.ok,
        data,
      });

      if (!response.ok) {
        throw new Error(data?.error || data?.message || `Close ALL error (${response.status})`);
      }

      closeMatchingTrades(() => true, 'Close all');
      setLogs((prev) => [
        `✓ CLOSE ALL signal sent [${closeSignal.id}]`,
        ...prev
      ]);
      setStatus('CLOSE ALL executed');
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown error';
      console.error('[FRONTEND] CLOSE ALL error:', message);
      setLogs((prev) => [`✗ CLOSE ALL error: ${message}`, ...prev]);
      setStatus(`CLOSE ALL failed: ${message}`);
    } finally {
      setSending(false);
    }
  };

  const handleCloseTrade = async (currencyPair: string, direction: string) => {
    setSending(true);
    setStatus(`Closing ${currencyPair}...`);

    const normalizedCurrencyPair = currencyPair.trim().toUpperCase().replace(/\s+/g, '').replace(/\//g, '');
    const closeSignal = {
      id: crypto.randomUUID(),
      action: 'CLOSE',
      currencyPair: normalizedCurrencyPair,
      comment: `Close ${direction} ${currencyPair}`,
      timestamp: new Date().toISOString(),
    };

    console.log('[FRONTEND] Broadcasting CLOSE signal:', closeSignal);

    try {
      const response = await fetch(endpoint || '/api/signals', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(closeSignal),
      });

      const data = await safeJson(response);
      
      console.log('[FRONTEND] CLOSE response:', {
        status: response.status,
        ok: response.ok,
        data,
      });

      if (!response.ok) {
        throw new Error(data?.error || data?.message || `Close error (${response.status})`);
      }

      const normalizedCurrencyPair = normalizeTradeSymbol(currencyPair);
      const matchingTrade = trades.find((trade) => trade.symbol === normalizedCurrencyPair && trade.side === direction.toUpperCase() && trade.status === 'open');
      if (matchingTrade) {
        await fetch('/api/trades', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'close',
            tradeId: matchingTrade.id,
            closeReason: `Close ${currencyPair}`,
            closedAt: new Date().toISOString(),
          }),
        });
      }
      closeMatchingTrades((trade) => trade.symbol === normalizedCurrencyPair && trade.side === direction.toUpperCase(), `Close ${currencyPair}`);
      setLogs((prev) => [
        `✓ CLOSE ${currencyPair} signal sent [${closeSignal.id}]`,
        ...prev
      ]);
      setStatus('Close executed');
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown error';
      console.error('[FRONTEND] CLOSE error:', message);
      setLogs((prev) => [`✗ CLOSE error: ${message}`, ...prev]);
      setStatus(`Close failed: ${message}`);
    } finally {
      setSending(false);
    }
  };

  const handleCloseCustomSymbol = async () => {
    const normalizedCloseSymbol = closeSymbol.trim().toUpperCase().replace(/\s+/g, '').replace(/\//g, '');
    if (!normalizedCloseSymbol) {
      setStatus('Enter a symbol to close or leave blank for all positions');
      setLogs((prev) => ['Enter a symbol to close, or leave it blank to close all positions.', ...prev]);
      return;
    }

    setSending(true);
    setStatus(`Closing ${normalizedCloseSymbol}...`);

    const closeSignal = {
      id: crypto.randomUUID(),
      action: 'CLOSE',
      currencyPair: normalizedCloseSymbol,
      comment: `Close ${normalizedCloseSymbol}`,
      timestamp: new Date().toISOString(),
    };

    console.log('[FRONTEND] Broadcasting custom CLOSE signal:', closeSignal);

    try {
      const response = await fetch(endpoint || '/api/signals', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(closeSignal),
      });

      const data = await safeJson(response);
      if (!response.ok) {
        throw new Error(data?.error || data?.message || `Close error (${response.status})`);
      }

      if (normalizedCloseSymbol) {
        const matchingTrades = trades.filter((trade) => trade.symbol === normalizedCloseSymbol && trade.status === 'open');
        for (const trade of matchingTrades) {
          await fetch('/api/trades', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              action: 'close',
              tradeId: trade.id,
              closeReason: `Close ${normalizedCloseSymbol}`,
              closedAt: new Date().toISOString(),
            }),
          });
        }
        closeMatchingTrades((trade) => trade.symbol === normalizedCloseSymbol, `Close ${normalizedCloseSymbol}`);
      } else {
        await fetch('/api/trades', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'close-all',
            closeReason: 'Close all',
            closedAt: new Date().toISOString(),
          }),
        });
        closeMatchingTrades(() => true, 'Close all');
      }
      setLogs((prev) => [
        `✓ CLOSE ${normalizedCloseSymbol || 'ALL'} signal sent [${closeSignal.id}]`,
        ...prev
      ]);
      setStatus('Close executed');
      setCloseSymbol('');
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown error';
      console.error('[FRONTEND] CLOSE error:', message);
      setLogs((prev) => [`✗ CLOSE error: ${message}`, ...prev]);
      setStatus(`Close failed: ${message}`);
    } finally {
      setSending(false);
    }
  };

  const handleRegisterFollower = async () => {
    if (!followerKey.trim()) return;
    try {
      const response = await fetch('/api/followers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: followerKey, name: followerKey, accountId: followerKey }),
      });
      const data = await safeJson(response);
      if (!response.ok || !data?.success) {
        throw new Error(data?.error || 'Follower registration failed');
      }
      setLogs((prev) => [`Registered follower ${followerKey}`, ...prev]);
      setFollowerKey('');
      fetchFollowers();
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown error';
      setLogs((prev) => [`Follower registration error: ${message}`, ...prev]);
    }
  };

  const fetchFollowers = async () => {
    try {
      const response = await fetch('/api/followers', { cache: 'no-store' });
      const data = await safeJson(response);
      if (response.ok && data?.success) {
        setFollowerAccounts(data.followers || []);
      } else {
        throw new Error(data?.error || 'Unable to fetch followers');
      }
    } catch (error) {
      console.warn('Follower fetch failed:', error);
    }
  };

  useEffect(() => {
    fetchFollowers();
  }, []);

  const openTrades = trades.filter((trade) => trade.status === 'open');

  return (
    <div className="space-y-6">
      <div className="grid gap-6 xl:grid-cols-[1.65fr_0.95fr]">
        <div className="space-y-6">
          <Card className="bg-[#070D18] border border-white/10 rounded-[32px] shadow-2xl shadow-black/40 overflow-hidden">
            <CardHeader className="p-6 bg-[#081421] border-b border-white/10">
              <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                <div>
                  <p className="text-xs uppercase tracking-[0.35em] text-white/40">Master Setup</p>
                  <CardTitle className="text-3xl font-semibold text-white">Command Center</CardTitle>
                </div>
                <div className="inline-flex items-center gap-2 rounded-full bg-white/5 px-4 py-2 text-sm text-white/70 border border-white/10">
                  <SignalLow className="h-4 w-4 text-sky-300" /> Full MT5 Symbol Support
                </div>
              </div>
            </CardHeader>

            <CardContent className="p-6 space-y-6">
              <div className="grid gap-4 xl:grid-cols-[1.2fr_0.8fr]">
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-2">
                    <Label className="text-white/60">Master Login ID</Label>
                    <Input className="bg-[#0B172D] border-white/10 h-14 rounded-2xl text-white" placeholder="25448936" />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-white/60">MT5 Password</Label>
                    <Input type="password" className="bg-[#0B172D] border-white/10 h-14 rounded-2xl text-white" placeholder="*******" />
                  </div>
                </div>

                <div className="grid gap-4">
                  <div className="space-y-2">
                    <Label className="text-white/60">Master Host</Label>
                    <Input
                      value={masterHost}
                      onChange={(e) => setMasterHost(e.target.value)}
                      placeholder="e.g. api.vantage.example or https://master.example"
                      className="bg-[#0B172D] border-white/10 h-14 rounded-2xl text-white"
                    />
                  </div>
                  <Button type="button" className={`h-14 rounded-2xl text-sm font-semibold ${connected ? 'bg-emerald-400 text-black' : 'bg-rose-500 text-white'}`} onClick={handleConnect}>
                    {connected ? 'Connected' : 'Connect Master Node'}
                  </Button>
                </div>
              </div>

              <div className="rounded-[24px] border border-white/10 bg-[#08131F] p-5">
                <p className="text-xs uppercase tracking-[0.35em] text-white/40">Signal Engine</p>
                <p className="mt-3 text-sm text-white/70">Live broadcast, follower sync, and currency filters for every MT5 asset.</p>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-[#070D18] border border-white/10 rounded-[32px] shadow-2xl shadow-black/40 overflow-hidden">
            <CardHeader className="p-6 bg-[#081421] border-b border-white/10">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-xs uppercase tracking-[0.35em] text-white/40">Trade Inputs</p>
                  <CardTitle className="text-2xl font-semibold text-white">Live order panel</CardTitle>
                </div>
                <Badge className="bg-sky-500/10 text-sky-300 border border-sky-500/20">{status}</Badge>
              </div>
            </CardHeader>

            <CardContent className="p-6">
              <form onSubmit={handleSubmit} className="space-y-5">
                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
                  <div className="space-y-2">
                    <Label className="text-white/60">Symbol</Label>
                    <Input
                      value={symbol}
                      onChange={(e) => setSymbol(e.target.value.toUpperCase())}
                      list="symbol-options"
                      placeholder="EURUSD or EUR/USD"
                      className="bg-[#0B172D] border-white/10 h-14 rounded-2xl text-white"
                    />
                    <p className="text-xs text-white/50 mt-1">Type any MT5 symbol here (e.g. EURUSD, GBPUSD, BTCUSD).</p>
                    <datalist id="symbol-options">
                      {symbols.map((item) => (
                        <option key={item} value={item} />
                      ))}
                    </datalist>
                  </div>
                  <div className="space-y-2">
                    <Label className="text-white/60">Side</Label>
                    <Select value={side} onValueChange={setSide}>
                      <SelectTrigger className="bg-[#0B172D] border-white/10 h-14 rounded-2xl text-white px-4 text-sm">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="bg-[#091723] border-white/10 text-white rounded-2xl p-2">
                        {sides.map((item) => (
                          <SelectItem key={item} value={item} className="rounded-xl py-2 px-4">
                            {item}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label className="text-white/60">Order Type</Label>
                    <Select value={orderType} onValueChange={setOrderType}>
                      <SelectTrigger className="bg-[#0B172D] border-white/10 h-14 rounded-2xl text-white px-4 text-sm">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="bg-[#091723] border-white/10 text-white rounded-2xl p-2">
                        {orderTypes.map((item) => (
                          <SelectItem key={item} value={item} className="rounded-xl py-2 px-4">
                            {item}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label className="text-white/60">Lots</Label>
                    <Input value={volume} onChange={(e) => setVolume(e.target.value)} className="bg-[#0B172D] border-white/10 h-14 rounded-2xl text-white" placeholder="0.01" />
                  </div>
                </div>

                <div className="grid gap-4 md:grid-cols-3">
                  <div className="space-y-2">
                    <Label className="text-white/60">Entry (manual)</Label>
                    <Input value={entryPrice} onChange={(e) => setEntryPrice(e.target.value)} className="bg-[#0B172D] border-white/10 h-14 rounded-2xl text-white" placeholder="1.08458" />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-white/60">Stop Loss</Label>
                    <Input value={stopLoss} onChange={(e) => setStopLoss(e.target.value)} className="bg-[#0B172D] border-white/10 h-14 rounded-2xl text-white" placeholder="1.08200" />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-white/60">Take Profit</Label>
                    <Input value={takeProfit} onChange={(e) => setTakeProfit(e.target.value)} className="bg-[#0B172D] border-white/10 h-14 rounded-2xl text-white" placeholder="1.09100" />
                  </div>
                </div>

                <div className="rounded-[24px] bg-[#08131F] border border-white/10 p-4">
                  <p className="text-xs uppercase tracking-[0.35em] text-white/40">MT5 execution</p>
                  <p className="mt-3 text-sm text-white/70">
                    Entry price is optional. If you leave it blank, the bridge will execute at the live market price for the symbol you send.
                  </p>
                </div>

                <div className="space-y-3">
                  <div className="rounded-[24px] bg-[#08131F] border border-white/10 p-4">
                    <Label className="text-white/60">Signal Note</Label>
                    <Textarea value={comment} onChange={(e) => setComment(e.target.value)} className="mt-3 bg-[#0B172D] border-white/10 text-white rounded-3xl h-28" placeholder="Enter trade note or strategy tag" />
                  </div>

                  <div className="grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
                    <div className="rounded-[24px] bg-[#08131F] border border-white/10 p-4 text-sm text-white/50">
                      <p>Bridge endpoint</p>
                      <p className="mt-2 text-white">{endpoint}</p>
                    </div>
                    <Button type="submit" className="h-14 rounded-2xl bg-sky-500 text-black font-semibold w-full" disabled={sending}>
                      {sending ? 'Broadcasting...' : 'Broadcast Signal'}
                    </Button>
                  </div>
                </div>
              </form>
            </CardContent>
          </Card>

          <Card className="bg-[#070D18] border border-white/10 rounded-[32px] shadow-2xl shadow-black/40 overflow-hidden">
            <CardHeader className="p-6 bg-[#081421] border-b border-white/10">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-xs uppercase tracking-[0.35em] text-white/40">Followers</p>
                  <CardTitle className="text-2xl font-semibold text-white">Register Followers</CardTitle>
                </div>
                <Badge className="bg-sky-500/10 text-sky-300 border border-sky-500/20">Sync Ready</Badge>
              </div>
            </CardHeader>
            <CardContent className="p-6 space-y-4">
              <div className="grid gap-3 sm:grid-cols-[1fr_auto] items-end">
                <Input
                  value={followerKey}
                  onChange={(e) => setFollowerKey(e.target.value)}
                  className="bg-[#0B172D] border-white/10 h-14 rounded-2xl text-white"
                  placeholder="new follower key"
                />
                <Button type="button" className="h-14 rounded-2xl bg-sky-500 text-black font-semibold w-full sm:w-auto" onClick={handleRegisterFollower}>
                  Register
                </Button>
              </div>
              <div className="rounded-[24px] bg-[#08131F] border border-white/10 p-4 text-white/70">
                <div className="space-y-3">
                  {followerAccounts.length === 0 ? (
                    <div className="rounded-3xl bg-white/5 p-4 text-sm text-white/60">
                      No followers registered yet. Add a follower key to sync a real account from your database.
                    </div>
                  ) : (
                    followerAccounts.slice(0, 4).map((account) => (
                      <div key={account.id} className="flex items-center justify-between gap-4 rounded-3xl bg-white/5 px-4 py-3">
                        <div>
                          <p className="text-sm text-white">{account.name}</p>
                          <p className="text-xs text-white/50">{account.accountId}</p>
                        </div>
                        <div className="flex items-center gap-2 text-xs uppercase tracking-[0.35em] text-emerald-300">
                          <span className="h-2 w-2 rounded-full bg-emerald-300" />
                          {account.risk || 'Active'}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          {showFollowerTerminal && (
            <Card className="bg-[#070D18] border border-white/10 rounded-[32px] shadow-2xl shadow-black/40 overflow-hidden">
              <CardHeader className="p-6 bg-[#081421] border-b border-white/10">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="text-xs uppercase tracking-[0.35em] text-white/40">Follower Terminal</p>
                    <CardTitle className="text-2xl font-semibold text-white">Live Follower Feed</CardTitle>
                  </div>
                  <Badge className="bg-emerald-500/10 text-emerald-300 border border-emerald-500/20">{followerAccounts.length} Active</Badge>
                </div>
              </CardHeader>
              <CardContent className="p-6 space-y-4">
                <div className="rounded-[24px] bg-[#08131F] border border-white/10 p-4 text-sm text-white/70">
                  <p className="font-medium text-white">Follower balances and trade stats are synced live.</p>
                  <p className="mt-2 text-xs text-white/50">Tap any follower row to access their dashboard and review performance.</p>
                </div>
                <div className="grid gap-3">
                  {followerAccounts.length === 0 ? (
                    <div className="rounded-[24px] border border-white/10 bg-white/5 p-6 text-sm text-white/60">
                      No follower accounts found. Your bridge will sync real accounts from the database when followers are registered.
                    </div>
                  ) : (
                    followerAccounts.map((account) => (
                      <div key={account.id} className="rounded-[24px] border border-white/10 bg-white/5 p-4 text-white shadow-sm shadow-black/20">
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                          <div>
                            <p className="text-sm font-semibold text-white">{account.name}</p>
                            <p className="text-[11px] uppercase tracking-[0.28em] text-white/50">{account.accountId}</p>
                          </div>
                          <Badge className="bg-emerald-500/10 text-emerald-300 border border-emerald-500/20 text-[11px] uppercase tracking-[0.2em]">
                            {account.risk || 'Active'}
                          </Badge>
                        </div>
                        <div className="mt-4 grid gap-2 sm:grid-cols-3">
                          <div className="rounded-3xl bg-[#0B172D] px-3 py-2 text-sm text-white/80">
                            <p className="text-[11px] uppercase tracking-[0.28em] text-white/50">Balance</p>
                            <p className="mt-2 font-semibold text-white">{account.balance || 'N/A'}</p>
                          </div>
                          <div className="rounded-3xl bg-[#0B172D] px-3 py-2 text-sm text-white/80">
                            <p className="text-[11px] uppercase tracking-[0.28em] text-white/50">Followers</p>
                            <p className="mt-2 font-semibold text-white">{account.followers ?? 'N/A'}</p>
                          </div>
                          <div className="rounded-3xl bg-[#0B172D] px-3 py-2 text-sm text-white/80">
                            <p className="text-[11px] uppercase tracking-[0.28em] text-white/50">Performance</p>
                            <p className="mt-2 font-semibold text-emerald-300">{account.performance || '+0.00%'}</p>
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
                <div className="rounded-[24px] bg-[#08131F] border border-white/10 p-4 text-sm text-white/70">
                  Syncing Cloud Terminal...
                </div>
              </CardContent>
            </Card>
          )}

          <Card className="bg-[#070D18] border border-white/10 rounded-[32px] shadow-2xl shadow-black/40 overflow-hidden">
            <CardHeader className="p-6 bg-[#081421] border-b border-white/10">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-xs uppercase tracking-[0.35em] text-white/40">Open Trades</p>
                  <CardTitle className="text-2xl font-semibold text-white">Pending MT5 Signals</CardTitle>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button 
                    type="button"
                    onClick={() => router.push('/terminal/trade-history')}
                    className="h-10 rounded-2xl border border-sky-500/20 bg-sky-500/10 text-sky-300 hover:bg-sky-500/20"
                  >
                    View Trade History
                  </Button>
                  <Button 
                    type="button" 
                    onClick={handleCloseAll}
                    disabled={sending}
                    className="h-10 rounded-2xl bg-rose-500/20 text-rose-300 border border-rose-500/50 hover:bg-rose-500/30 disabled:opacity-50"
                  >
                    {sending ? 'Closing...' : 'Close All'}
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent className="p-6 space-y-4">
              <div className="rounded-[24px] bg-[#08131F] border border-white/10 p-4">
                <div className="flex items-center justify-between gap-4 mb-3">
                  <div>
                    <p className="text-xs uppercase tracking-[0.3em] text-white/40">Custom Close</p>
                    <p className="text-lg font-semibold text-white">Close any MT5 symbol</p>
                  </div>
                </div>
                <p className="text-sm text-white/60">Enter a symbol such as EURUSD, BTCUSD, XAUUSD, or leave it blank to close all positions.</p>
                <div className="mt-4 flex flex-wrap items-center gap-3">
                  <Input
                    value={closeSymbol}
                    onChange={(e) => setCloseSymbol(e.target.value)}
                    className="min-w-[220px] bg-[#0B172D] border-white/10 h-10 rounded-2xl text-white"
                    placeholder="EURUSD or BTCUSD"
                  />
                  <Button 
                    type="button" 
                    onClick={handleCloseCustomSymbol}
                    disabled={sending}
                    className="h-10 rounded-2xl bg-rose-500/20 text-rose-300 border border-rose-500/50 hover:bg-rose-500/30 disabled:opacity-50"
                  >
                    {sending ? 'Closing...' : 'Close Symbol'}
                  </Button>
                </div>
              </div>
              {openTrades.length === 0 ? (
                <div className="rounded-[24px] bg-[#08131F] border border-white/10 p-4 text-sm text-white/60">
                  No open positions yet. Send a BUY or SELL signal to start tracking the trade in the terminal.
                </div>
              ) : (
                openTrades.map((trade) => (
                  <div key={trade.id} className="rounded-[24px] bg-[#08131F] border border-white/10 p-4">
                    <div className="flex items-center justify-between gap-4 mb-3">
                      <div>
                        <p className="text-xs uppercase tracking-[0.3em] text-white/40">{trade.symbol} • {trade.side}</p>
                        <p className="text-lg font-semibold text-white">Entry {trade.entryPrice}</p>
                      </div>
                      <div className="text-right text-sm text-white/60">
                        <p className="text-xs uppercase tracking-[0.28em] text-white/40">Opened</p>
                        <p className="mt-1 text-white">{formatTradeTimestamp(trade.openedAt)}</p>
                      </div>
                    </div>
                    <p className="text-sm text-white/60">SL {trade.stopLoss} • TP {trade.takeProfit} • Lots {trade.lots} • {trade.comment}</p>
                    <Button 
                      type="button" 
                      onClick={() => handleCloseTrade(trade.symbol, trade.side)}
                      disabled={sending}
                      className="mt-4 h-10 rounded-2xl bg-rose-500/20 text-rose-300 border border-rose-500/50 hover:bg-rose-500/30 disabled:opacity-50"
                    >
                      {sending ? 'Closing...' : 'Close'}
                    </Button>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          <Card className="bg-[#070D18] border border-white/10 rounded-[32px] shadow-2xl shadow-black/40 overflow-hidden">
            <CardHeader className="p-6 bg-[#081421] border-b border-white/10">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-xs uppercase tracking-[0.35em] text-white/40">Trade History</p>
                  <CardTitle className="text-2xl font-semibold text-white">All Trades</CardTitle>
                </div>
                <Badge className="bg-sky-500/10 text-sky-300 border border-sky-500/20">{trades.length} Total</Badge>
              </div>
            </CardHeader>
            <CardContent className="p-6">
              {trades.length === 0 ? (
                <div className="rounded-[24px] bg-[#08131F] border border-white/10 p-4 text-sm text-white/60">
                  No trades recorded yet.
                </div>
              ) : (
                <div className="max-h-[420px] overflow-y-auto pr-2 space-y-3">
                  {trades.map((trade) => (
                    <div key={trade.id} className="rounded-[24px] bg-[#08131F] border border-white/10 p-4 text-sm text-white">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <div className="flex items-center gap-2">
                            <p className="font-semibold text-white">{trade.symbol}</p>
                            <Badge className={trade.side === 'BUY' ? 'bg-emerald-500/10 text-emerald-300 border border-emerald-500/20' : 'bg-rose-500/10 text-rose-300 border border-rose-500/20'}>{trade.side}</Badge>
                            <Badge className={trade.status === 'open' ? 'bg-sky-500/10 text-sky-300 border border-sky-500/20' : 'bg-white/10 text-white/70 border border-white/10'}>{trade.status === 'open' ? 'Open' : 'Closed'}</Badge>
                          </div>
                          <p className="mt-2 text-xs text-white/50">Opened {formatTradeTimestamp(trade.openedAt)}</p>
                          {trade.closedAt ? <p className="text-xs text-white/50">Closed {formatTradeTimestamp(trade.closedAt)}</p> : null}
                        </div>
                        {trade.status === 'open' ? (
                          <Button
                            type="button"
                            onClick={() => handleCloseTrade(trade.symbol, trade.side)}
                            disabled={sending}
                            className="h-10 rounded-2xl bg-rose-500/20 text-rose-300 border border-rose-500/50 hover:bg-rose-500/30 disabled:opacity-50"
                          >
                            {sending ? 'Closing...' : 'Close'}
                          </Button>
                        ) : null}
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

          <Card className="bg-[#070D18] border border-white/10 rounded-[32px] shadow-2xl shadow-black/40 overflow-hidden">
            <CardHeader className="p-6 bg-[#081421] border-b border-white/10">
              <CardTitle className="text-2xl font-semibold text-white">Signal Ledger</CardTitle>
            </CardHeader>
            <CardContent className="p-6 space-y-4">
              {logs.length === 0 ? (
                <div className="rounded-[24px] bg-[#08131F] border border-white/10 p-4 text-sm text-white/60">
                  No signals logged yet.
                </div>
              ) : (
                logs.slice(0, 3).map((entry, index) => (
                  <div key={index} className="rounded-[24px] bg-[#08131F] border border-white/10 p-4 text-sm text-white">
                    {entry}
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
