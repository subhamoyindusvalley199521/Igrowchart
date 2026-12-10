'use client';

import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';

interface SignalStatus {
  id: string;
  currencyPair: string;
  direction: string;
  entryPrice: number;
  status: string;
  createdAt: string;
}

export default function SignalsDebugPage() {
  const [signals, setSignals] = useState<SignalStatus[]>([]);
  const [loading, setLoading] = useState(false);
  const [dbHealth, setDbHealth] = useState<{ healthy: boolean; message: string } | null>(null);
  const [logs, setLogs] = useState<string[]>([]);

  const addLog = (message: string) => {
    setLogs((prev) => [`[${new Date().toLocaleTimeString()}] ${message}`, ...prev]);
  };

  const checkDatabaseHealth = async () => {
    try {
      addLog('Checking database health...');
      const response = await fetch('/api/signals/test?action=health');
      const data = await response.json();
      
      setDbHealth({
        healthy: response.ok,
        message: data.message || data.error || 'Unknown',
      });
      addLog(`DB Health: ${response.ok ? '✓ Connected' : '✗ Failed'}`);
    } catch (error) {
      setDbHealth({ healthy: false, message: 'Connection failed' });
      addLog(`DB Health: ✗ Error - ${error instanceof Error ? error.message : String(error)}`);
    }
  };

  const fetchSignals = async () => {
    try {
      setLoading(true);
      addLog('Fetching all signals from database...');
      
      const response = await fetch('/api/signals/test?action=list');
      const data = await response.json();

      if (data.success) {
        setSignals(data.signals || []);
        addLog(`✓ Fetched ${data.count} signals`);
      } else {
        addLog(`✗ Failed to fetch signals: ${data.error}`);
      }
    } catch (error) {
      addLog(`✗ Error fetching signals: ${error instanceof Error ? error.message : String(error)}`);
    } finally {
      setLoading(false);
    }
  };

  const broadcastTestSignal = async () => {
    try {
      setLoading(true);
      addLog('Broadcasting test signal...');
      
      const response = await fetch('/api/signals/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          currencyPair: 'EURUSD',
          direction: 'BUY',
          entryPrice: 1.08500,
          stopLoss: 1.08000,
          takeProfit: 1.09000,
          lotSize: 0.01,
          comment: 'Test signal from debug page',
        }),
      });

      const data = await response.json();
      if (data.success) {
        addLog(`✓ Test signal saved: ${data.signal?.id || 'unknown'}`);
        fetchSignals();
      } else {
        addLog(`✗ Failed to save test signal: ${data.error}`);
      }
    } catch (error) {
      addLog(`✗ Error: ${error instanceof Error ? error.message : String(error)}`);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    checkDatabaseHealth();
    fetchSignals();
  }, []);

  const statusBadge = (status: string) => {
    const variants: Record<string, 'default' | 'destructive' | 'outline' | 'secondary'> = {
      pending: 'default',
      acknowledged: 'secondary',
      completed: 'outline',
    };
    return <Badge variant={variants[status] || 'default'}>{status}</Badge>;
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 p-8">
      <div className="max-w-6xl mx-auto">
        <h1 className="text-4xl font-bold text-white mb-8">MT5 Signals Debug Dashboard</h1>

        {/* Database Health */}
        <Card className="mb-6 bg-slate-800 border-purple-500">
          <CardHeader>
            <CardTitle className="text-white flex items-center gap-2">
              Database Health
              {dbHealth && (
                <Badge variant={dbHealth.healthy ? 'default' : 'destructive'}>
                  {dbHealth.healthy ? 'Connected' : 'Disconnected'}
                </Badge>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-gray-300">{dbHealth?.message || 'Checking...'}</p>
            <Button
              onClick={checkDatabaseHealth}
              className="mt-4"
              variant="outline"
            >
              Refresh Health Status
            </Button>
          </CardContent>
        </Card>

        {/* Controls */}
        <Card className="mb-6 bg-slate-800 border-purple-500">
          <CardHeader>
            <CardTitle className="text-white">Actions</CardTitle>
          </CardHeader>
          <CardContent className="flex gap-4">
            <Button
              onClick={fetchSignals}
              disabled={loading}
              className="bg-blue-600 hover:bg-blue-700"
            >
              {loading ? 'Loading...' : 'Refresh Signals'}
            </Button>
            <Button
              onClick={broadcastTestSignal}
              disabled={loading}
              className="bg-green-600 hover:bg-green-700"
            >
              {loading ? 'Broadcasting...' : 'Broadcast Test Signal'}
            </Button>
          </CardContent>
        </Card>

        {/* Signals Table */}
        <Card className="mb-6 bg-slate-800 border-purple-500">
          <CardHeader>
            <CardTitle className="text-white">Pending Signals ({signals.length})</CardTitle>
          </CardHeader>
          <CardContent>
            {signals.length === 0 ? (
              <p className="text-gray-400">No signals found. Try broadcasting a test signal.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-gray-300">
                  <thead>
                    <tr className="border-b border-purple-500">
                      <th className="text-left p-2">ID</th>
                      <th className="text-left p-2">Pair</th>
                      <th className="text-left p-2">Direction</th>
                      <th className="text-left p-2">Entry Price</th>
                      <th className="text-left p-2">Status</th>
                      <th className="text-left p-2">Created</th>
                    </tr>
                  </thead>
                  <tbody>
                    {signals.map((signal) => (
                      <tr key={signal.id} className="border-b border-slate-700 hover:bg-slate-700/50">
                        <td className="p-2 font-mono text-xs truncate max-w-32">{signal.id}</td>
                        <td className="p-2 font-bold">{signal.currencyPair}</td>
                        <td className={`p-2 font-bold ${signal.direction === 'BUY' ? 'text-green-400' : 'text-red-400'}`}>
                          {signal.direction}
                        </td>
                        <td className="p-2">{signal.entryPrice}</td>
                        <td className="p-2">{statusBadge(signal.status)}</td>
                        <td className="p-2 text-xs">{new Date(signal.createdAt).toLocaleString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Logs */}
        <Card className="bg-slate-800 border-purple-500">
          <CardHeader>
            <CardTitle className="text-white">Debug Logs</CardTitle>
          </CardHeader>
          <CardContent>
            <Textarea
              readOnly
              value={logs.join('\n')}
              className="bg-slate-900 text-gray-300 font-mono text-xs h-64"
            />
            <Button
              onClick={() => setLogs([])}
              variant="outline"
              className="mt-4"
            >
              Clear Logs
            </Button>
          </CardContent>
        </Card>

        {/* Instructions */}
        <Card className="mt-6 bg-slate-800 border-yellow-500">
          <CardHeader>
            <CardTitle className="text-yellow-400">Instructions for Testing</CardTitle>
          </CardHeader>
          <CardContent className="text-gray-300 space-y-2">
            <p>1. Click "Refresh Health Status" to verify database connection</p>
            <p>2. Click "Broadcast Test Signal" to create a test signal in the database</p>
            <p>3. Go to the Trade Terminal and broadcast a real signal</p>
            <p>4. Click "Refresh Signals" to see all pending signals</p>
            <p>5. Check logs below for detailed operation information</p>
            <p className="mt-4 text-yellow-300">
              If signals don't appear after broadcasting, check the logs and database health status.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
