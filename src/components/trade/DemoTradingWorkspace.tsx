"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent } from 'react';
import { useRouter } from 'next/navigation';
import {
  Activity,
  ArrowDownRight,
  ArrowLeft,
  ArrowUpRight,
  BarChart3,
  Check,
  ChevronDown,
  CircleHelp,
  Crosshair,
  Minus,
  Search,
  Maximize2,
  Bell,
  Play,
  Pause,
  Undo2,
  Redo2,
  MousePointer2,
  RectangleHorizontal,
  RotateCcw,
  TrendingUp,
} from 'lucide-react';
import {
  CandlestickSeries,
  LineSeries,
  BarSeries,
  AreaSeries,
  createChart,
  type CandlestickData,
  type IChartApi,
  type ISeriesApi,
  type Time,
  type UTCTimestamp,
} from 'lightweight-charts';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

const instruments = [
  ...[
    ['BTC/USD', 'Bitcoin'], ['ETH/USD', 'Ethereum'], ['SOL/USD', 'Solana'], ['XRP/USD', 'XRP'],
    ['DOGE/USD', 'Dogecoin'], ['LTC/USD', 'Litecoin'], ['ADA/USD', 'Cardano'], ['BCH/USD', 'Bitcoin Cash'],
    ['DOT/USD', 'Polkadot'], ['LINK/USD', 'Chainlink'], ['AVAX/USD', 'Avalanche'], ['BNB/USD', 'BNB'],
  ].map(([symbol, label]) => ({ symbol, label, group: 'Crypto', quantity: '0.01' })),
  ...[
    ['EUR/USD', 'Euro / US Dollar'], ['GBP/USD', 'British Pound / US Dollar'], ['USD/JPY', 'US Dollar / Japanese Yen'],
    ['AUD/USD', 'Australian Dollar / US Dollar'], ['USD/CAD', 'US Dollar / Canadian Dollar'],
    ['USD/CHF', 'US Dollar / Swiss Franc'], ['NZD/USD', 'New Zealand Dollar / US Dollar'],
    ['EUR/GBP', 'Euro / British Pound'], ['EUR/JPY', 'Euro / Japanese Yen'], ['GBP/JPY', 'British Pound / Japanese Yen'],
    ['EUR/CHF', 'Euro / Swiss Franc'], ['AUD/JPY', 'Australian Dollar / Japanese Yen'],
    ['GBP/CHF', 'British Pound / Swiss Franc'], ['USD/INR', 'US Dollar / Indian Rupee'],
  ].map(([symbol, label]) => ({ symbol, label, group: 'Forex', quantity: '1000' })),
  ...[
    ['NIFTY', 'NIFTY 50'], ['BANKNIFTY', 'NIFTY Bank'], ['SENSEX', 'BSE Sensex'],
    ['SPX', 'S&P 500'], ['NDX', 'Nasdaq 100'], ['DJI', 'Dow Jones'],
    ['AAPL', 'Apple'], ['MSFT', 'Microsoft'], ['NVDA', 'NVIDIA'], ['TSLA', 'Tesla'],
    ['AMZN', 'Amazon'], ['GOOGL', 'Alphabet'], ['RELIANCE', 'Reliance Industries'],
    ['TCS', 'Tata Consultancy Services'], ['INFY', 'Infosys'],
  ].map(([symbol, label]) => ({ symbol, label, group: 'Stocks & indices', quantity: '1' })),
];

const timeframes = ['1m', '5m', '15m', '1h', '4h', '1d', '1w'];
const indicatorNames = [
  'SMA 20', 'SMA 50', 'EMA 20', 'Bollinger Bands',
  'RSI 14', 'MACD', 'Stochastic', 'ATR 14', 'ADX 14',
  'Supertrend', 'VWAP', 'Pivot Points', 'FX Market Sessions (Boitoki)',
] as const;
const demoStartingBalance = 2000;

type IndicatorName = typeof indicatorNames[number];
type ChartStyle = 'Candles' | 'Bars' | 'Line' | 'Area' | 'Heikin Ashi';
type IndicatorSeries = ISeriesApi<'Line' | 'Histogram'>[];
type DrawingTool = 'cursor' | 'trend' | 'horizontal' | 'vertical' | 'rectangle' | 'circle' | 'arrow';
type ChartCandle = CandlestickData<UTCTimestamp>;
type DrawingPoint = { time: Time; price: number };
type Drawing = { id: string; tool: Exclude<DrawingTool, 'cursor'>; points: DrawingPoint[] };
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
type DemoAccount = { balance: number; positions: DemoPosition[]; history: ClosedPosition[] };

const emptyAccount = (): DemoAccount => ({ balance: demoStartingBalance, positions: [], history: [] });
function isDemoAccount(value: unknown): value is DemoAccount {
  if (!value || typeof value !== 'object') return false;
  const account = value as Record<string, unknown>;
  const isPosition = (entry: unknown): entry is DemoPosition => {
    if (!entry || typeof entry !== 'object') return false;
    const position = entry as Record<string, unknown>;
    return typeof position.id === 'string' && position.id.length <= 100
      && typeof position.symbol === 'string' && position.symbol.length <= 20
      && (position.side === 'BUY' || position.side === 'SELL')
      && typeof position.quantity === 'number' && Number.isFinite(position.quantity) && position.quantity > 0 && position.quantity <= 1_000_000
      && typeof position.entryPrice === 'number' && Number.isFinite(position.entryPrice) && position.entryPrice > 0
      && (position.stopLoss === undefined
        || (typeof position.stopLoss === 'number' && Number.isFinite(position.stopLoss) && position.stopLoss > 0
          && (position.side === 'BUY' ? position.stopLoss < position.entryPrice : position.stopLoss > position.entryPrice)))
      && typeof position.margin === 'number' && Number.isFinite(position.margin) && position.margin >= 0
      && typeof position.openedAt === 'string' && Number.isFinite(Date.parse(position.openedAt));
  };
  return typeof account.balance === 'number' && Number.isFinite(account.balance) && account.balance >= 0 && account.balance <= 1_000_000_000_000_000
    && Array.isArray(account.positions) && account.positions.length <= 2000 && account.positions.every(isPosition)
    && Array.isArray(account.history) && account.history.length <= 100 && account.history.every((entry) => {
      if (!isPosition(entry)) return false;
      const closed = entry as Record<string, unknown>;
      return typeof closed.exitPrice === 'number' && Number.isFinite(closed.exitPrice)
        && closed.exitPrice > 0
        && typeof closed.profit === 'number' && Number.isFinite(closed.profit)
        && (closed.closeReason === undefined || closed.closeReason === 'manual' || closed.closeReason === 'stop-loss')
        && typeof closed.closedAt === 'string' && Number.isFinite(Date.parse(closed.closedAt));
    });
}
const money = (value: number) => new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
}).format(value);

function sma(candles: ChartCandle[], period: number) {
  return candles.flatMap((candle, index) => {
    if (index + 1 < period) return [];
    const average = candles.slice(index + 1 - period, index + 1).reduce((sum, item) => sum + item.close, 0) / period;
    return [{ time: candle.time, value: average }];
  });
}

function ema(candles: ChartCandle[], period: number) {
  const multiplier = 2 / (period + 1);
  let average = 0;
  return candles.map((candle, index) => {
    average = index === 0 ? candle.close : candle.close * multiplier + average * (1 - multiplier);
    return { time: candle.time, value: average };
  });
}

function rsi(candles: ChartCandle[], period = 14) {
  const result: Array<{ time: Time; value: number }> = [];
  let averageGain = 0;
  let averageLoss = 0;
  for (let index = 1; index < candles.length; index += 1) {
    const change = candles[index].close - candles[index - 1].close;
    const gain = Math.max(change, 0);
    const loss = Math.max(-change, 0);
    if (index <= period) {
      averageGain += gain / period;
      averageLoss += loss / period;
    } else {
      averageGain = (averageGain * (period - 1) + gain) / period;
      averageLoss = (averageLoss * (period - 1) + loss) / period;
    }
    if (index >= period) {
      const value = averageLoss === 0 ? 100 : 100 - 100 / (1 + averageGain / averageLoss);
      result.push({ time: candles[index].time, value });
    }
  }
  return result;
}

function trueRanges(candles: ChartCandle[]) {
  return candles.map((candle, index) => {
    const previousClose = candles[index - 1]?.close ?? candle.close;
    return Math.max(candle.high - candle.low, Math.abs(candle.high - previousClose), Math.abs(candle.low - previousClose));
  });
}

function rollingAverage(values: number[], period: number) {
  return values.map((value, index) => {
    if (index + 1 < period) return null;
    return values.slice(index + 1 - period, index + 1).reduce((sum, item) => sum + item, 0) / period;
  });
}

function movingAverageConvergence(candles: ChartCandle[]) {
  const fast = ema(candles, 12);
  const slow = ema(candles, 26);
  const macd = fast.map((point, index) => ({ time: point.time, value: point.value - slow[index].value }));
  const macdCandles = macd.map(({ time, value }) => ({ time, open: value, high: value, low: value, close: value }));
  const signalValues = ema(macdCandles, 9);
  return { macd, signal: signalValues.map((point) => ({ time: point.time, value: point.value })) };
}

function stochastic(candles: ChartCandle[], period = 14) {
  const raw = candles.map((candle, index) => {
    if (index + 1 < period) return null;
    const window = candles.slice(index + 1 - period, index + 1);
    const high = Math.max(...window.map((item) => item.high));
    const low = Math.min(...window.map((item) => item.low));
    return high === low ? 50 : ((candle.close - low) / (high - low)) * 100;
  });
  const k = raw.flatMap((value, index) => value == null ? [] : [{ time: candles[index].time, value }]);
  const d = k.flatMap((point, index) => {
    if (index < 2) return [];
    return [{ time: point.time, value: (k[index].value + k[index - 1].value + k[index - 2].value) / 3 }];
  });
  return { k, d };
}

function averageTrueRange(candles: ChartCandle[], period = 14) {
  const ranges = trueRanges(candles);
  if (ranges.length < period) return [];
  let previous = ranges.slice(0, period).reduce((sum, range) => sum + range, 0) / period;
  const result = [{ time: candles[period - 1].time, value: previous }];
  for (let index = period; index < ranges.length; index += 1) {
    previous = (previous * (period - 1) + ranges[index]) / period;
    result.push({ time: candles[index].time, value: previous });
  }
  return result;
}

function averageDirectionalIndex(candles: ChartCandle[], period = 14) {
  const plusDm: number[] = [];
  const minusDm: number[] = [];
  const ranges = trueRanges(candles);
  for (let index = 0; index < candles.length; index += 1) {
    const previous = candles[index - 1];
    if (!previous) {
      plusDm.push(0);
      minusDm.push(0);
      continue;
    }
    const up = candles[index].high - previous.high;
    const down = previous.low - candles[index].low;
    plusDm.push(up > down && up > 0 ? up : 0);
    minusDm.push(down > up && down > 0 ? down : 0);
  }
  const plusSmoothed = rollingAverage(plusDm, period);
  const minusSmoothed = rollingAverage(minusDm, period);
  const rangeSmoothed = rollingAverage(ranges, period);
  const dx = candles.map((candle, index) => {
    const tr = rangeSmoothed[index];
    const plus = plusSmoothed[index];
    const minus = minusSmoothed[index];
    if (!tr || plus == null || minus == null || tr === 0) return null;
    const plusDi = (plus / tr) * 100;
    const minusDi = (minus / tr) * 100;
    return plusDi + minusDi === 0 ? 0 : (Math.abs(plusDi - minusDi) / (plusDi + minusDi)) * 100;
  });
  return dx.flatMap((value, index) => {
    if (value == null || index + 1 < period * 2 - 1) return [];
    const ready = dx.slice(index + 1 - period, index + 1).filter((entry): entry is number => entry != null);
    return ready.length === period ? [{ time: candles[index].time, value: ready.reduce((sum, entry) => sum + entry, 0) / period }] : [];
  });
}

function supertrend(candles: ChartCandle[], period = 10, multiplier = 3) {
  const atr = averageTrueRange(candles, period);
  let upperBand = 0;
  let lowerBand = 0;
  let trend = 1;
  return candles.flatMap((candle, index) => {
    const atrIndex = index - period + 1;
    if (atrIndex < 0) return [];
    const currentAtr = atr[atrIndex].value;
    const midpoint = (candle.high + candle.low) / 2;
    const basicUpper = midpoint + multiplier * currentAtr;
    const basicLower = midpoint - multiplier * currentAtr;
    upperBand = index === 0 || basicUpper < upperBand || candles[index - 1].close > upperBand ? basicUpper : upperBand;
    lowerBand = index === 0 || basicLower > lowerBand || candles[index - 1].close < lowerBand ? basicLower : lowerBand;
    if (trend === 1 && candle.close < lowerBand) trend = -1;
    else if (trend === -1 && candle.close > upperBand) trend = 1;
    return [{ time: candle.time, value: trend === 1 ? lowerBand : upperBand }];
  });
}

function volumeWeightedAverage(candles: ChartCandle[]) {
  let currentDay = '';
  let cumulativePrice = 0;
  let count = 0;
  return candles.map((candle) => {
    const day = new Date(Number(candle.time) * 1000).toISOString().slice(0, 10);
    if (day !== currentDay) {
      currentDay = day;
      cumulativePrice = 0;
      count = 0;
    }
    cumulativePrice += (candle.high + candle.low + candle.close) / 3;
    count += 1;
    return { time: candle.time, value: cumulativePrice / count };
  });
}

function pivotPoints(candles: ChartCandle[]) {
  const previous = new Map<string, { high: number; low: number; close: number }>();
  const byDay = new Map<string, { high: number; low: number; close: number }>();
  for (const candle of candles) {
    const day = new Date(Number(candle.time) * 1000).toISOString().slice(0, 10);
    const current = byDay.get(day);
    byDay.set(day, {
      high: Math.max(current?.high ?? -Infinity, candle.high),
      low: Math.min(current?.low ?? Infinity, candle.low),
      close: candle.close,
    });
  }
  const days = [...byDay.keys()].sort();
  for (let index = 1; index < days.length; index += 1) previous.set(days[index], byDay.get(days[index - 1])!);
  return candles.flatMap((candle) => {
    const day = new Date(Number(candle.time) * 1000).toISOString().slice(0, 10);
    const prior = previous.get(day);
    if (!prior) return [];
    const pivot = (prior.high + prior.low + prior.close) / 3;
    return [{ time: candle.time, pivot, resistance: 2 * pivot - prior.low, support: 2 * pivot - prior.high }];
  });
}

const fxSessions = [
  { name: 'Sydney', timezone: 'Australia/Sydney', start: 7, end: 16, color: '#b28cff' },
  { name: 'Tokyo', timezone: 'Asia/Tokyo', start: 9, end: 18, color: '#f08c9c' },
  { name: 'London', timezone: 'Europe/London', start: 8, end: 17, color: '#62b8ff' },
  { name: 'New York', timezone: 'America/New_York', start: 8, end: 17, color: '#f5bc42' },
];

function buildFxSessions(candles: ChartCandle[]) {
  const sessions = new Map<string, { name: string; color: string; start: UTCTimestamp; end: UTCTimestamp; high: number; low: number }>();
  for (const session of fxSessions) {
    const formatter = new Intl.DateTimeFormat('en-CA', {
      timeZone: session.timezone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      hourCycle: 'h23',
    });
    for (const candle of candles) {
      const parts = Object.fromEntries(formatter.formatToParts(new Date(Number(candle.time) * 1000)).map((part) => [part.type, part.value]));
      const hour = Number(parts.hour);
      if (hour < session.start || hour >= session.end) continue;
      const key = `${session.name}:${parts.year}-${parts.month}-${parts.day}`;
      const current = sessions.get(key);
      sessions.set(key, {
        name: session.name,
        color: session.color,
        start: current ? current.start : candle.time,
        end: candle.time,
        high: Math.max(current?.high ?? -Infinity, candle.high),
        low: Math.min(current?.low ?? Infinity, candle.low),
      });
    }
  }
  return [...sessions.values()];
}

function calculatePnl(position: DemoPosition, price: number) {
  const direction = position.side === 'BUY' ? 1 : -1;
  return (price - position.entryPrice) * position.quantity * direction;
}

function calculateMargin(symbol: string, price: number, quantity: number) {
  const isUsdBaseForex = instruments.some((instrument) => instrument.symbol === symbol && instrument.group === 'Forex')
    && symbol.startsWith('USD/');
  return (isUsdBaseForex ? quantity : price * quantity) / 10;
}

export default function DemoTradingWorkspace() {
  const router = useRouter();
  const chartContainerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const fittedRangeRef = useRef('');
  const candleSeriesRef = useRef<ISeriesApi<'Candlestick'> | null>(null);
  const barSeriesRef = useRef<ISeriesApi<'Bar'> | null>(null);
  const lineSeriesRef = useRef<ISeriesApi<'Line'> | null>(null);
  const areaSeriesRef = useRef<ISeriesApi<'Area'> | null>(null);
  const indicatorSeriesRef = useRef<Partial<Record<IndicatorName, IndicatorSeries>>>({});
  const drawingLayerRef = useRef<HTMLDivElement>(null);
  const [userId, setUserId] = useState('');
  const [registrationPromptOpen, setRegistrationPromptOpen] = useState(false);
  const [symbol, setSymbol] = useState(instruments[0].symbol);
  const [timeframe, setTimeframe] = useState('15m');
  const [chartStyle, setChartStyle] = useState<ChartStyle>('Candles');
  const [symbolSearch, setSymbolSearch] = useState('');
  const [showSymbolSearch, setShowSymbolSearch] = useState(false);
  const [replayMode, setReplayMode] = useState(false);
  const [replayIndex, setReplayIndex] = useState(1);
  const [redoDrawings, setRedoDrawings] = useState<Drawing[][]>([]);
  const [alertPrice, setAlertPrice] = useState('');
  const [alertDirection, setAlertDirection] = useState<'above' | 'below'>('above');
  const [alertMessage, setAlertMessage] = useState('');
  const [candles, setCandles] = useState<ChartCandle[]>([]);
  const [lastPrice, setLastPrice] = useState<number | null>(null);
  const [priceChange, setPriceChange] = useState('');
  const [source, setSource] = useState('');
  const [chartError, setChartError] = useState('');
  const [loadingChart, setLoadingChart] = useState(true);
  const [account, setAccount] = useState<DemoAccount>(emptyAccount);
  const [accountReady, setAccountReady] = useState(false);
  const [positionPrices, setPositionPrices] = useState<Record<string, number>>({});
  const [selectedIndicators, setSelectedIndicators] = useState<IndicatorName[]>([]);
  const [coordinateRevision, setCoordinateRevision] = useState(0);
  const [showIndicators, setShowIndicators] = useState(false);
  const [showWatchlist, setShowWatchlist] = useState(true);
  const [showMobileMarkets, setShowMobileMarkets] = useState(false);
  const [drawingTool, setDrawingTool] = useState<DrawingTool>('cursor');
  const [drawings, setDrawings] = useState<Drawing[]>([]);
  const [loadedDrawingsKey, setLoadedDrawingsKey] = useState('');
  const [pendingDrawing, setPendingDrawing] = useState<DrawingPoint | null>(null);
  const [draftPoint, setDraftPoint] = useState<DrawingPoint | null>(null);
  const [side, setSide] = useState<'BUY' | 'SELL'>('BUY');
  const [quantity, setQuantity] = useState(instruments[0].quantity);
  const [stopLoss, setStopLoss] = useState('');
  const [orderError, setOrderError] = useState('');
  const [activeTab, setActiveTab] = useState<'positions' | 'history'>('positions');
  const accountLoadPromiseRef = useRef<Promise<DemoAccount> | null>(null);
  const accountSaveQueueRef = useRef<Promise<void>>(Promise.resolve());

  const selectedInstrument = instruments.find((item) => item.symbol === symbol) ?? instruments[0];
  const filteredInstruments = useMemo(() => {
    const query = symbolSearch.trim().toLowerCase();
    return instruments.filter((item) => !query || item.symbol.toLowerCase().includes(query) || item.label.toLowerCase().includes(query));
  }, [symbolSearch]);
  const currentPrice = lastPrice ?? candles[candles.length - 1]?.close ?? null;
  const visibleCandles = useMemo(() => {
    const data = replayMode ? candles.slice(0, Math.max(1, replayIndex)) : candles;
    if (chartStyle !== 'Heikin Ashi') return data;
    let previousOpen = data[0]?.open ?? 0;
    let previousClose = data[0]?.close ?? 0;
    return data.map((candle, index) => {
      const close = (candle.open + candle.high + candle.low + candle.close) / 4;
      const open = index === 0 ? (candle.open + candle.close) / 2 : (previousOpen + previousClose) / 2;
      previousOpen = open;
      previousClose = close;
      return { ...candle, open, close, high: Math.max(candle.high, open, close), low: Math.min(candle.low, open, close) };
    });
  }, [candles, chartStyle, replayIndex, replayMode]);
  const changeIsUp = !priceChange.startsWith('-');
  const positionSymbolsKey = [...new Set(account.positions.map((position) => position.symbol))].sort().join('|');
  const getPositionMark = (position: DemoPosition) => (
    position.symbol === symbol && currentPrice != null
      ? currentPrice
      : positionPrices[position.symbol] ?? position.entryPrice
  );
  const openPnl = account.positions.reduce((total, position) => (
    total + calculatePnl(position, getPositionMark(position))
  ), 0);
  const lockedMargin = account.positions.reduce((total, position) => total + position.margin, 0);
  const equity = account.balance + lockedMargin + openPnl;
  const availableBalance = Math.max(0, account.balance + openPnl);
  const drawingsStorageKey = `igrow_demo_drawings_${userId}_${symbol}`;

  useEffect(() => {
    const token = localStorage.getItem('igrow_user_token');
    const requestedSymbol = new URLSearchParams(window.location.search).get('symbol')?.trim().toUpperCase();
    const hasRequestedSymbol = Boolean(requestedSymbol);
    const matchedInstrument = instruments.find((instrument) => instrument.symbol === requestedSymbol);
    if (matchedInstrument) {
      setSymbol(matchedInstrument.symbol);
      setQuantity(matchedInstrument.quantity);
    } else if (requestedSymbol && /^[A-Z0-9._:-]{1,20}(\/[A-Z0-9._:-]{1,20})?$/.test(requestedSymbol)) {
      setSymbol(requestedSymbol.length === 6 && !requestedSymbol.includes('/') ? `${requestedSymbol.slice(0, 3)}/${requestedSymbol.slice(3)}` : requestedSymbol);
    }

    if (!token) return;
    setUserId(token);
    try {
      const savedLayout = localStorage.getItem(`igrow_chart_layout_${token}`);
      if (savedLayout) {
        const layout = JSON.parse(savedLayout) as { symbol?: string; timeframe?: string; chartStyle?: ChartStyle; selectedIndicators?: IndicatorName[] };
        if (layout.symbol && !hasRequestedSymbol) {
          setSymbol(layout.symbol);
          setQuantity(instruments.find((item) => item.symbol === layout.symbol)?.quantity ?? '1');
        }
        if (layout.timeframe && timeframes.includes(layout.timeframe)) setTimeframe(layout.timeframe);
        if (layout.chartStyle && ['Candles', 'Bars', 'Line', 'Area', 'Heikin Ashi'].includes(layout.chartStyle)) setChartStyle(layout.chartStyle);
        if (Array.isArray(layout.selectedIndicators)) setSelectedIndicators(layout.selectedIndicators.filter((item) => indicatorNames.includes(item)));
      }
    } catch (error) {
      console.error('Unable to restore demo account:', error);
      setOrderError('Could not restore this demo account from this browser.');
    }
  }, []);

  useEffect(() => {
    if (!userId) return;
    let active = true;
    setAccountReady(false);
    accountLoadPromiseRef.current ??= (async () => {
      const response = await fetch('/api/demo-account', {
        headers: { Authorization: `Bearer ${userId}` },
        cache: 'no-store',
      });
      const result = await response.json();
      if (!response.ok || !result.success || !isDemoAccount(result.account)) {
        throw new Error(result.error || 'Unable to load the demo account.');
      }

      let loadedAccount = result.account as DemoAccount;
      if (result.created) {
        const legacyAccount = localStorage.getItem(`igrow_demo_account_${userId}`);
        if (legacyAccount) {
          let parsed: unknown;
          try {
            parsed = JSON.parse(legacyAccount) as unknown;
          } catch (error) {
            console.error('Unable to migrate existing local demo account data:', error);
          }
          if (parsed !== undefined) {
            if (!isDemoAccount(parsed)) {
              console.error('Existing local demo account data is invalid and was not migrated.');
            } else {
              const saveResponse = await fetch('/api/demo-account', {
                method: 'PUT',
                headers: {
                  Authorization: `Bearer ${userId}`,
                  'Content-Type': 'application/json',
                },
                body: JSON.stringify(parsed),
              });
              const saveResult = await saveResponse.json();
              if (!saveResponse.ok || !saveResult.success) {
                throw new Error(saveResult.error || 'Unable to migrate the demo account.');
              }
              loadedAccount = parsed;
            }
          }
        }
      }
      return loadedAccount;
    })();

    accountLoadPromiseRef.current
      .then((loadedAccount) => {
        if (active) {
          setAccount(loadedAccount);
          setAccountReady(true);
          setOrderError('');
        }
      })
      .catch((error) => {
        console.error('Unable to load demo account:', error);
        if (active) setOrderError('Could not load your demo account. Refresh and try again.');
      });
    return () => {
      active = false;
    };
  }, [userId]);

  useEffect(() => {
    if (!userId || !accountReady) return;
    const timeoutId = window.setTimeout(() => {
      accountSaveQueueRef.current = accountSaveQueueRef.current
        .then(async () => {
          const response = await fetch('/api/demo-account', {
            method: 'PUT',
            headers: {
              Authorization: `Bearer ${userId}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify(account),
          });
          const result = await response.json();
          if (!response.ok || !result.success) {
            throw new Error(result.error || 'Unable to save the demo account.');
          }
        })
        .catch((error) => {
          console.error('Unable to persist demo account:', error);
          setOrderError('Your demo account could not be saved. Check your connection and try again.');
        });
    }, 200);
    return () => window.clearTimeout(timeoutId);
  }, [account, accountReady, userId]);

  useEffect(() => {
    if (!chartContainerRef.current) return;

    const chart = createChart(chartContainerRef.current, {
      autoSize: true,
      layout: {
        background: { color: '#080f20' },
        textColor: '#b5c3dd',
        fontFamily: 'Inter, sans-serif',
        fontSize: 11,
      },
      grid: {
        vertLines: { color: 'rgba(96,132,190,0.10)' },
        horzLines: { color: 'rgba(96,132,190,0.10)' },
      },
      rightPriceScale: {
        borderColor: 'rgba(125,155,205,0.22)',
        minimumWidth: 62,
        scaleMargins: { top: 0.06, bottom: 0.06 },
      },
      timeScale: {
        borderColor: 'rgba(125,155,205,0.22)',
        timeVisible: true,
        secondsVisible: false,
        rightOffset: 1,
        fixLeftEdge: true,
      },
      crosshair: { mode: 0 },
      localization: {
        priceFormatter: (price: number) => price.toLocaleString('en-US', { maximumFractionDigits: price < 10 ? 5 : 2 }),
      },
    });
    const series = chart.addSeries(CandlestickSeries, {
      upColor: '#21b98a',
      downColor: '#f05b6f',
      borderUpColor: '#21b98a',
      borderDownColor: '#f05b6f',
      wickUpColor: '#21b98a',
      wickDownColor: '#f05b6f',
    });

    chartRef.current = chart;
    candleSeriesRef.current = series;
    const updateCoordinates = () => setCoordinateRevision((revision) => revision + 1);
    chart.timeScale().subscribeVisibleLogicalRangeChange(updateCoordinates);
    return () => {
      chart.timeScale().unsubscribeVisibleLogicalRangeChange(updateCoordinates);
      chart.remove();
      chartRef.current = null;
      fittedRangeRef.current = '';
      candleSeriesRef.current = null;
      barSeriesRef.current = null;
      lineSeriesRef.current = null;
      areaSeriesRef.current = null;
      indicatorSeriesRef.current = {};
    };
  }, []);

  useEffect(() => {
    let active = true;
    let initialLoad = true;

    async function loadCandles() {
      try {
        const response = await fetch(
          `/api/market/candles?symbol=${encodeURIComponent(symbol)}&period=${timeframe}&limit=100`,
          { cache: 'no-store' },
        );
        const data = await response.json();
        if (!response.ok || !Array.isArray(data?.candles)) {
          throw new Error(data?.error || `Market data request failed (${response.status}).`);
        }
        const normalized = data.candles
          .map((item: { time: string; open: number; high: number; low: number; close: number }) => ({
            time: Math.floor(new Date(item.time).getTime() / 1000) as UTCTimestamp,
            open: Number(item.open),
            high: Number(item.high),
            low: Number(item.low),
            close: Number(item.close),
          }))
          .filter((item: ChartCandle) => (
            Number.isFinite(item.time)
            && Number.isFinite(item.open)
            && Number.isFinite(item.high)
            && Number.isFinite(item.low)
            && Number.isFinite(item.close)
          ))
          .sort((a: ChartCandle, b: ChartCandle) => Number(a.time) - Number(b.time));
        if (!normalized.length) throw new Error('No chart data is available for this market.');

        if (active) {
          setCandles(normalized);
          setLastPrice(Number(data.price ?? normalized[normalized.length - 1].close));
          setPriceChange(String(data.change ?? ''));
          setSource(String(data.source ?? ''));
          setChartError('');
        }
      } catch (error) {
        if (active) {
          setChartError(error instanceof Error ? error.message : 'Unable to load market data.');
        }
      } finally {
        if (active && initialLoad) {
          setLoadingChart(false);
          initialLoad = false;
        }
      }
    }

    setLoadingChart(true);
    loadCandles();
    const intervalId = window.setInterval(loadCandles, 30000);
    return () => {
      active = false;
      window.clearInterval(intervalId);
    };
  }, [symbol, timeframe]);

  useEffect(() => {
    if (!accountReady || !positionSymbolsKey) {
      setPositionPrices({});
      setOrderError((current) => current.startsWith('Stop-loss checks could not refresh prices') ? '' : current);
      return;
    }

    let active = true;
    const symbols = positionSymbolsKey.split('|');

    async function refreshOpenPositions() {
      const results = await Promise.all(symbols.map(async (positionSymbol) => {
        try {
          const response = await fetch(
            `/api/market/candles?symbol=${encodeURIComponent(positionSymbol)}&period=1m&limit=1`,
            { cache: 'no-store' },
          );
          const data = await response.json();
          const candle = Array.isArray(data?.candles) ? data.candles[data.candles.length - 1] : null;
          const price = Number(data?.price ?? candle?.close);
          if (!response.ok || !Number.isFinite(price) || price <= 0) {
            throw new Error(data?.error || `Could not refresh ${positionSymbol} market price.`);
          }
          return {
            symbol: positionSymbol,
            price,
            canTriggerStopLoss: typeof data.source === 'string' && data.source !== 'fallback',
          };
        } catch (error) {
          console.error(`Unable to refresh open demo position price for ${positionSymbol}:`, error);
          return { symbol: positionSymbol, error };
        }
      }));

      if (!active) return;
      const prices = Object.fromEntries(
        results.flatMap((result) => 'price' in result ? [[result.symbol, result.price]] : []),
      ) as Record<string, number>;
      const failedSymbols = results.filter((result) => 'error' in result).map((result) => result.symbol);
      if (Object.keys(prices).length) {
        setPositionPrices((current) => ({ ...current, ...prices }));
        const stopped = account.positions.filter((position) => {
          const price = prices[position.symbol];
          const quote = results.find((result) => result.symbol === position.symbol);
          if (position.stopLoss == null || price == null || !quote || !('canTriggerStopLoss' in quote) || !quote.canTriggerStopLoss) return false;
          return position.side === 'BUY' ? price <= position.stopLoss : price >= position.stopLoss;
        });
        if (stopped.length) {
          setAccount((current) => {
            const closedPositions = current.positions.flatMap((position): ClosedPosition[] => {
              const exitPrice = prices[position.symbol];
              const quote = results.find((result) => result.symbol === position.symbol);
              if (
                position.stopLoss == null
                || exitPrice == null
                || !quote
                || !('canTriggerStopLoss' in quote)
                || !quote.canTriggerStopLoss
                || (position.side === 'BUY' ? exitPrice > position.stopLoss : exitPrice < position.stopLoss)
              ) return [];
              const profit = calculatePnl(position, exitPrice);
              return [{
                ...position,
                exitPrice,
                profit,
                closedAt: new Date().toISOString(),
                closeReason: 'stop-loss',
              }];
            });
            if (!closedPositions.length) return current;
            const closedIds = new Set(closedPositions.map((position) => position.id));
            const returnedMarginAndPnl = closedPositions.reduce((sum, position) => sum + position.margin + position.profit, 0);
            return {
              ...current,
              balance: Math.max(0, current.balance + returnedMarginAndPnl),
              positions: current.positions.filter((position) => !closedIds.has(position.id)),
              history: [...closedPositions, ...current.history].slice(0, 100),
            };
          });
          setAlertMessage(`Stop loss triggered for ${stopped.map((position) => position.symbol).join(', ')}.`);
        }
      }

      const fallbackSymbols = results
        .filter((result) => 'canTriggerStopLoss' in result && !result.canTriggerStopLoss)
        .map((result) => result.symbol);
      if (failedSymbols.length) {
        setOrderError(`Stop-loss checks could not refresh prices for ${failedSymbols.join(', ')}.`);
      } else if (fallbackSymbols.length) {
        setOrderError(`Stop losses are not checked without a live market quote for ${fallbackSymbols.join(', ')}.`);
      } else {
        setOrderError((current) => current.startsWith('Stop-loss checks could not refresh prices')
          || current.startsWith('Stop losses are not checked without a live market quote')
          ? ''
          : current);
      }
    }

    void refreshOpenPositions();
    const timer = window.setInterval(() => { void refreshOpenPositions(); }, 30000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [account.positions, accountReady, positionSymbolsKey]);

  useEffect(() => {
    if (!replayMode) return;
    const timer = window.setInterval(() => {
      setReplayIndex((index) => {
        if (index >= candles.length) {
          setReplayMode(false);
          return candles.length;
        }
        return index + 1;
      });
    }, 700);
    return () => window.clearInterval(timer);
  }, [candles.length, replayMode]);

  useEffect(() => {
    if (!alertPrice || currentPrice == null) return;
    const threshold = Number(alertPrice);
    if (!Number.isFinite(threshold)) return;
    const reached = alertDirection === 'above' ? currentPrice >= threshold : currentPrice <= threshold;
    if (!reached) return;
    setAlertMessage(`Price alert for ${symbol}: ${currentPrice.toPrecision(7)}`);
    setAlertPrice('');
  }, [alertDirection, alertPrice, currentPrice, symbol]);

  useEffect(() => {
    if (!visibleCandles.length || !candleSeriesRef.current || !chartRef.current) return;
    const chart = chartRef.current;
    const showCandles = chartStyle === 'Candles' || chartStyle === 'Heikin Ashi';
    candleSeriesRef.current.applyOptions({ visible: showCandles });
    candleSeriesRef.current.setData(visibleCandles);
    const rangeKey = `${symbol}:${timeframe}`;
    if (fittedRangeRef.current !== rangeKey) {
      chart.timeScale().fitContent();
      chart.timeScale().applyOptions({ rightOffset: 1 });
      fittedRangeRef.current = rangeKey;
    }

    if (chartStyle === 'Bars') {
      barSeriesRef.current ??= chart.addSeries(BarSeries, {
        upColor: '#21b98a',
        downColor: '#f05b6f',
        thinBars: false,
      });
      barSeriesRef.current.applyOptions({ visible: true });
      barSeriesRef.current.setData(visibleCandles);
    } else {
      barSeriesRef.current?.applyOptions({ visible: false });
    }

    if (chartStyle === 'Line') {
      lineSeriesRef.current ??= chart.addSeries(LineSeries, { color: '#55a7ff', lineWidth: 2 });
      lineSeriesRef.current.applyOptions({ visible: true });
      lineSeriesRef.current.setData(visibleCandles.map(({ time, close }) => ({ time, value: close })));
    } else {
      lineSeriesRef.current?.applyOptions({ visible: false });
    }

    if (chartStyle === 'Area') {
      areaSeriesRef.current ??= chart.addSeries(AreaSeries, {
        lineColor: '#55a7ff',
        topColor: 'rgba(85,167,255,0.35)',
        bottomColor: 'rgba(85,167,255,0.02)',
        lineWidth: 2,
      });
      areaSeriesRef.current.applyOptions({ visible: true });
      areaSeriesRef.current.setData(visibleCandles.map(({ time, close }) => ({ time, value: close })));
    } else {
      areaSeriesRef.current?.applyOptions({ visible: false });
    }

    for (const [name, seriesList] of Object.entries(indicatorSeriesRef.current) as [IndicatorName, IndicatorSeries][]) {
      seriesList.forEach((series) => chartRef.current?.removeSeries(series));
      delete indicatorSeriesRef.current[name];
    }

    while (chart.panes().length > 1) chart.removePane(chart.panes().length - 1);
    const indicatorColors: Record<IndicatorName, string> = {
      'SMA 20': '#f5bc42',
      'SMA 50': '#60a5fa',
      'EMA 20': '#c084fc',
      'Bollinger Bands': '#48a7d8',
      'RSI 14': '#d28cff',
      MACD: '#49c5b6',
      Stochastic: '#ed9b63',
      'ATR 14': '#8bb8ff',
      'ADX 14': '#f08c9c',
      Supertrend: '#56d6a5',
      VWAP: '#f2d35e',
      'Pivot Points': '#e5a0ff',
      'FX Market Sessions (Boitoki)': '#83baff',
    };
    const addLine = (indicator: IndicatorName, data: Array<{ time: Time; value: number }>, color = indicatorColors[indicator], pane?: ReturnType<IChartApi['addPane']>) => {
      if (!data.length) return undefined;
      const series = pane
        ? pane.addSeries(LineSeries, { color, lineWidth: 1, priceLineVisible: false, lastValueVisible: false, crosshairMarkerVisible: false })
        : chart.addSeries(LineSeries, { color, lineWidth: 2, priceLineVisible: false, lastValueVisible: false, crosshairMarkerVisible: false });
      series.setData(data);
      return series;
    };

    for (const indicator of selectedIndicators) {
      const added: IndicatorSeries = [];
      const addOverlay = (data: Array<{ time: Time; value: number }>, color = indicatorColors[indicator]) => {
        const series = addLine(indicator, data, color);
        if (series) added.push(series);
      };

      if (indicator === 'SMA 20') addOverlay(sma(visibleCandles, 20));
      else if (indicator === 'SMA 50') addOverlay(sma(visibleCandles, 50));
      else if (indicator === 'EMA 20') addOverlay(ema(visibleCandles, 20));
      else if (indicator === 'Bollinger Bands') {
        const deviation = visibleCandles.flatMap((candle, index) => {
          if (index < 19) return [];
          const window = visibleCandles.slice(index - 19, index + 1);
          const average = window.reduce((sum, item) => sum + item.close, 0) / 20;
          const variance = window.reduce((sum, item) => sum + (item.close - average) ** 2, 0) / 20;
          const spread = Math.sqrt(variance) * 2;
          return [{ time: candle.time, upper: average + spread, lower: average - spread }];
        });
        addOverlay(deviation.map(({ time, upper: value }) => ({ time, value })), '#48a7d8');
        addOverlay(deviation.map(({ time, lower: value }) => ({ time, value })), '#48a7d8');
      } else if (indicator === 'RSI 14') {
        const values = rsi(visibleCandles);
        if (values.length) {
          const pane = chart.addPane();
          pane.setStretchFactor(0.22);
          const line = addLine(indicator, values, indicatorColors[indicator], pane);
          if (line) added.push(line);
        }
      } else if (indicator === 'MACD') {
        const values = movingAverageConvergence(visibleCandles);
        if (values.macd.length) {
          const pane = chart.addPane();
          pane.setStretchFactor(0.22);
          const macdLine = addLine(indicator, values.macd, '#49c5b6', pane);
          const signalLine = addLine(indicator, values.signal, '#e5a0ff', pane);
          if (macdLine) added.push(macdLine);
          if (signalLine) added.push(signalLine);
        }
      } else if (indicator === 'Stochastic') {
        const values = stochastic(visibleCandles);
        if (values.k.length) {
          const pane = chart.addPane();
          pane.setStretchFactor(0.22);
          const kLine = addLine(indicator, values.k, '#ed9b63', pane);
          const dLine = addLine(indicator, values.d, '#8bb8ff', pane);
          if (kLine) added.push(kLine);
          if (dLine) added.push(dLine);
        }
      } else if (indicator === 'ATR 14') {
        const values = averageTrueRange(visibleCandles);
        if (values.length) {
          const pane = chart.addPane();
          pane.setStretchFactor(0.2);
          const line = addLine(indicator, values, indicatorColors[indicator], pane);
          if (line) added.push(line);
        }
      } else if (indicator === 'ADX 14') {
        const values = averageDirectionalIndex(visibleCandles);
        if (values.length) {
          const pane = chart.addPane();
          pane.setStretchFactor(0.2);
          const line = addLine(indicator, values, indicatorColors[indicator], pane);
          if (line) added.push(line);
        }
      } else if (indicator === 'Supertrend') {
        addOverlay(supertrend(visibleCandles));
      } else if (indicator === 'VWAP') {
        addOverlay(volumeWeightedAverage(visibleCandles));
      } else if (indicator === 'Pivot Points') {
        const pivots = pivotPoints(visibleCandles);
        addOverlay(pivots.map(({ time, pivot }) => ({ time, value: pivot })), '#e5a0ff');
        addOverlay(pivots.map(({ time, resistance }) => ({ time, value: resistance })), '#ef7f91');
        addOverlay(pivots.map(({ time, support }) => ({ time, value: support })), '#54c8a4');
      }
      if (added.length) indicatorSeriesRef.current[indicator] = added;
    }
  }, [visibleCandles, chartStyle, selectedIndicators, symbol, timeframe]);

  useEffect(() => {
    if (!userId) return;
    try {
      const saved = localStorage.getItem(drawingsStorageKey);
      setDrawings(saved ? JSON.parse(saved) as Drawing[] : []);
      setLoadedDrawingsKey(drawingsStorageKey);
    } catch (error) {
      console.error('Unable to restore chart drawings:', error);
      setDrawings([]);
      setLoadedDrawingsKey(drawingsStorageKey);
    }
  }, [drawingsStorageKey, userId]);

  useEffect(() => {
    if (!userId || loadedDrawingsKey !== drawingsStorageKey) return;
    localStorage.setItem(drawingsStorageKey, JSON.stringify(drawings));
  }, [drawings, drawingsStorageKey, loadedDrawingsKey, userId]);

  const getDrawingCoordinates = useCallback((point: DrawingPoint) => {
    const chart = chartRef.current;
    const series = candleSeriesRef.current;
    const x = chart?.timeScale().timeToCoordinate(point.time);
    const y = series?.priceToCoordinate(point.price);
    return x == null || y == null ? null : { x, y };
  }, []);

  function pointFromPointer(event: PointerEvent<HTMLDivElement>): DrawingPoint | null {
    const bounds = drawingLayerRef.current?.getBoundingClientRect();
    const chart = chartRef.current;
    const series = candleSeriesRef.current;
    if (!bounds || !chart || !series) return null;
    const x = event.clientX - bounds.left;
    const y = event.clientY - bounds.top;
    const time = chart.timeScale().coordinateToTime(x);
    const price = series.coordinateToPrice(y);
    return time == null || price == null ? null : { time, price };
  }

  function handleDrawingPointerDown(event: PointerEvent<HTMLDivElement>) {
    if (drawingTool === 'cursor') return;
    const point = pointFromPointer(event);
    if (!point) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    setPendingDrawing(point);
    setDraftPoint(point);
  }

  function handleDrawingPointerMove(event: PointerEvent<HTMLDivElement>) {
    if (!pendingDrawing) return;
    setDraftPoint(pointFromPointer(event));
  }

  function handleDrawingPointerUp(event: PointerEvent<HTMLDivElement>) {
    if (!pendingDrawing || drawingTool === 'cursor') return;
    const endPoint = pointFromPointer(event) ?? draftPoint ?? pendingDrawing;
    setDrawings((current) => [...current, {
      id: crypto.randomUUID(),
      tool: drawingTool,
      points: [pendingDrawing, endPoint],
    }]);
    setRedoDrawings([]);
    setPendingDrawing(null);
    setDraftPoint(null);
    setDrawingTool('cursor');
  }

  function toggleIndicator(name: IndicatorName) {
    if (!requireRegistration()) return;
    setSelectedIndicators((current) => (
      current.includes(name) ? current.filter((item) => item !== name) : [...current, name]
    ));
  }

  function requireRegistration() {
    if (userId) return true;
    setRegistrationPromptOpen(true);
    return false;
  }

  function continueToRegistration() {
    localStorage.setItem('igrow_demo_return_to', `/trade?symbol=${encodeURIComponent(symbol)}`);
    router.push('/user/register');
  }

  function handleSymbolChange(nextSymbol: string) {
    if (nextSymbol !== symbol) fittedRangeRef.current = '';
    setSymbol(nextSymbol);
    window.history.replaceState(null, '', `/trade?symbol=${encodeURIComponent(nextSymbol)}`);
    setQuantity(instruments.find((item) => item.symbol === nextSymbol)?.quantity ?? '1');
    setStopLoss('');
    setLastPrice(null);
    setShowSymbolSearch(false);
    setShowMobileMarkets(false);
    setSymbolSearch('');
    setReplayMode(false);
    setCandles([]);
    setReplayIndex(1);
  }

  function submitSymbolSearch() {
    const input = symbolSearch.trim().toUpperCase().replace(/\s+/g, '');
    if (!input) return;
    const exact = instruments.find((item) => item.symbol.toUpperCase() === input || item.label.toUpperCase() === input);
    if (exact) {
      handleSymbolChange(exact.symbol);
      return;
    }

    const normalized = input.includes('/') ? input : input.length === 6 && /^[A-Z]{6}$/.test(input)
      ? `${input.slice(0, 3)}/${input.slice(3)}`
      : input;
    if (!/^[A-Z0-9._:-]{1,20}(\/[A-Z0-9._:-]{1,20})?$/.test(normalized)) return;
    handleSymbolChange(normalized);
  }

  function saveChartLayout() {
    if (!requireRegistration()) return;
    localStorage.setItem(`igrow_chart_layout_${userId}`, JSON.stringify({
      symbol,
      timeframe,
      chartStyle,
      selectedIndicators,
    }));
    setAlertMessage('Chart layout saved in this browser.');
  }

  function createPriceAlert() {
    if (!requireRegistration()) return;
    const value = window.prompt(
      `Alert when ${symbol} moves above or below this price. Current price: ${currentPrice?.toPrecision(7) ?? '—'}`,
      String(currentPrice ?? ''),
    );
    if (value === null) return;
    const threshold = Number(value);
    if (!Number.isFinite(threshold) || threshold <= 0) {
      setOrderError('Enter a valid alert price greater than zero.');
      return;
    }
    setAlertPrice(String(threshold));
    setAlertDirection(currentPrice != null && threshold <= currentPrice ? 'below' : 'above');
    setOrderError('');
    setAlertMessage(`Price alert set for ${threshold}.`);
  }

  function undoDrawing() {
    if (!requireRegistration() || !drawings.length) return;
    setRedoDrawings((history) => [...history, drawings]);
    setDrawings((current) => current.slice(0, -1));
  }

  function redoDrawing() {
    if (!requireRegistration() || !redoDrawings.length) return;
    const next = redoDrawings[redoDrawings.length - 1];
    setRedoDrawings((history) => history.slice(0, -1));
    setDrawings(next);
  }

  function openPosition(orderSide: 'BUY' | 'SELL' = side) {
    if (!requireRegistration()) return;
    setOrderError('');
    if (!accountReady) {
      setOrderError('Wait for your demo account to finish loading before placing an order.');
      return;
    }
    const parsedQuantity = Number(quantity);
    if (!Number.isFinite(parsedQuantity) || parsedQuantity <= 0 || parsedQuantity > 1_000_000) {
      setOrderError('Enter a quantity greater than zero and no more than 1,000,000.');
      return;
    }
    if (!currentPrice || !Number.isFinite(currentPrice) || currentPrice <= 0) {
      setOrderError('Wait for a valid market price before placing a demo order.');
      return;
    }

    let stopLossPrice: number | undefined;
    if (stopLoss.trim()) {
      stopLossPrice = Number(stopLoss);
      if (!Number.isFinite(stopLossPrice) || stopLossPrice <= 0) {
        setOrderError('Enter a valid stop-loss price greater than zero, or leave it blank.');
        return;
      }
      if (orderSide === 'BUY' && stopLossPrice >= currentPrice) {
        setOrderError('A buy/long stop loss must be below the current market price.');
        return;
      }
      if (orderSide === 'SELL' && stopLossPrice <= currentPrice) {
        setOrderError('A sell/short stop loss must be above the current market price.');
        return;
      }
    }

    const margin = calculateMargin(symbol, currentPrice, parsedQuantity);
    if (margin > availableBalance) {
      setOrderError('Insufficient demo funds for this position at 10× simulated leverage.');
      return;
    }

    setAccount((current) => ({
      ...current,
      balance: current.balance - margin,
      positions: [{
        id: crypto.randomUUID(),
        symbol,
        side: orderSide,
        quantity: parsedQuantity,
        entryPrice: currentPrice,
        ...(stopLossPrice == null ? {} : { stopLoss: stopLossPrice }),
        margin,
        openedAt: new Date().toISOString(),
      }, ...current.positions],
    }));
    setPositionPrices((current) => ({ ...current, [symbol]: currentPrice }));
    setStopLoss('');
    setOrderError('');
  }

  function closePosition(position: DemoPosition) {
    if (!accountReady) {
      setOrderError('Wait for your demo account to finish loading before closing a position.');
      return;
    }
    setAccount((current) => {
      const activePosition = current.positions.find((item) => item.id === position.id);
      if (!activePosition) return current;
      const exitPrice = getPositionMark(activePosition);
      const profit = calculatePnl(activePosition, exitPrice);
      const closed: ClosedPosition = {
        ...activePosition,
        exitPrice,
        profit,
        closedAt: new Date().toISOString(),
        closeReason: 'manual',
      };
      return {
        ...current,
        balance: Math.max(0, current.balance + activePosition.margin + profit),
        positions: current.positions.filter((item) => item.id !== position.id),
        history: [closed, ...current.history].slice(0, 100),
      };
    });
  }

  function resetDemo() {
    if (!requireRegistration()) return;
    if (!accountReady) {
      setOrderError('Wait for your demo account to finish loading before resetting it.');
      return;
    }
    if (!window.confirm('Reset your virtual balance to $2,000 and clear all demo positions and history?')) return;
    setAccount(emptyAccount());
  }

  function logOut() {
    localStorage.removeItem('igrow_user_token');
    localStorage.removeItem('igrow_demo_token');
    router.replace('/user/login');
  }

  const drawingSvg = useMemo(() => {
    const visibleDrawings = pendingDrawing && draftPoint
      ? [...drawings, {
        id: 'draft',
        tool: drawingTool === 'cursor' ? 'trend' : drawingTool,
        points: [pendingDrawing, draftPoint],
      } as Drawing]
      : drawings;
    const sessions = selectedIndicators.includes('FX Market Sessions (Boitoki)')
      && instruments.find((item) => item.symbol === symbol)?.group === 'Forex'
      && ['1m', '5m', '15m', '1h', '4h'].includes(timeframe)
      ? buildFxSessions(visibleCandles).flatMap((session) => {
        const chart = chartRef.current;
        const series = candleSeriesRef.current;
        const startX = chart?.timeScale().timeToCoordinate(session.start);
        const endX = chart?.timeScale().timeToCoordinate(session.end);
        const highY = series?.priceToCoordinate(session.high);
        const lowY = series?.priceToCoordinate(session.low);
        if (startX == null || endX == null || highY == null || lowY == null) return [];
        const width = Math.max(4, endX - startX + 6);
        return [(
          <g key={`session-${session.name}-${session.start}`}>
            <rect
              x={startX}
              y={Math.min(highY, lowY)}
              width={width}
              height={Math.max(2, Math.abs(lowY - highY))}
              fill={session.color}
              fillOpacity="0.08"
              stroke={session.color}
              strokeOpacity="0.62"
              strokeWidth="1"
            />
            <text x={startX + 4} y={Math.min(highY, lowY) + 12} fill={session.color} fontSize="10">{session.name}</text>
          </g>
        )];
      })
      : [];
    const drawingNodes = visibleDrawings.map((drawing) => {
      const first = getDrawingCoordinates(drawing.points[0]);
      const second = getDrawingCoordinates(drawing.points[1] ?? drawing.points[0]);
      if (!first || !second) return null;
      const color = drawing.id === 'draft' ? '#f5bc42' : '#f5bc42';
      if (drawing.tool === 'horizontal') {
        return <line key={drawing.id} x1="0" y1={first.y} x2="100%" y2={first.y} stroke={color} strokeWidth="1.5" />;
      }
      if (drawing.tool === 'vertical') {
        return <line key={drawing.id} x1={first.x} y1="0" x2={first.x} y2="100%" stroke={color} strokeWidth="1.5" />;
      }
      if (drawing.tool === 'circle') {
        return <circle key={drawing.id} cx={(first.x + second.x) / 2} cy={(first.y + second.y) / 2} r={Math.max(1, Math.hypot(second.x - first.x, second.y - first.y) / 2)} fill="rgba(245,188,66,0.06)" stroke={color} strokeWidth="1.5" />;
      }
      if (drawing.tool === 'rectangle') {
        return (
          <rect
            key={drawing.id}
            x={Math.min(first.x, second.x)}
            y={Math.min(first.y, second.y)}
            width={Math.max(1, Math.abs(second.x - first.x))}
            height={Math.max(1, Math.abs(second.y - first.y))}
            fill="rgba(245,188,66,0.08)"
            stroke={color}
            strokeWidth="1.5"
          />
        );
      }
      return <line key={drawing.id} x1={first.x} y1={first.y} x2={second.x} y2={second.y} stroke={color} strokeWidth="1.5" markerEnd={drawing.tool === 'arrow' ? 'url(#chart-arrow)' : undefined} />;
    });
    return [...sessions, ...drawingNodes];
  }, [coordinateRevision, drawings, draftPoint, drawingTool, getDrawingCoordinates, pendingDrawing, selectedIndicators, symbol, timeframe, visibleCandles]);

  return (
    <>
    <main
      className="flex h-[100dvh] min-h-0 flex-col overflow-hidden bg-[#070b18] pb-[calc(5.5rem+env(safe-area-inset-bottom))] text-slate-100 xl:min-h-[650px] xl:pb-0"
      style={{ backgroundImage: 'radial-gradient(ellipse at 50% -20%, rgba(52, 86, 155, 0.26), transparent 58%)' }}
    >
      <header className="flex h-12 shrink-0 items-center justify-between gap-2 border-b border-blue-200/10 bg-[#0a1121]/95 px-2.5 shadow-[0_8px_30px_rgba(2,8,23,0.3)] sm:h-14 sm:px-4">
        <div className="flex min-w-0 items-center gap-1.5 sm:gap-3">
          <Button variant="ghost" size="icon" className="h-9 w-9 shrink-0 text-slate-400 hover:text-white" onClick={() => router.push('/')}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div className="flex min-w-0 items-center gap-2">
            <div className="hidden h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-amber-300/20 bg-gradient-to-br from-blue-400/20 to-amber-300/10 text-amber-200 shadow-[0_0_20px_rgba(245,188,66,0.12)] sm:flex"><BarChart3 className="h-4 w-4" /></div>
            <div className="min-w-0">
              <p className="text-sm font-semibold leading-4">IGROW Markets</p>
              <p className="hidden text-[10px] text-slate-500 sm:block">Practice terminal</p>
            </div>
          </div>
          <span className="hidden rounded-full border border-amber-400/20 bg-amber-400/10 px-2 py-1 text-[10px] font-semibold uppercase tracking-wide text-amber-300 sm:inline-flex">Simulated · Demo only</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="min-w-0 text-right text-[9px] leading-3 sm:hidden">
            <p className="text-slate-500">{userId ? 'Demo balance' : 'Account'}</p>
            <p className="font-semibold tabular-nums text-slate-200">{!userId ? 'Locked' : accountReady ? money(equity) : 'Loading…'}</p>
          </div>
          <div className="hidden text-right sm:block">
            <p className="text-[10px] uppercase tracking-wider text-slate-500">{userId ? 'Demo balance' : 'Demo account'}</p>
            <p className="text-sm font-semibold tabular-nums">{!userId ? 'Register to unlock' : accountReady ? money(equity) : 'Loading demo account…'}</p>
          </div>
          {userId ? (
            <Button variant="ghost" size="sm" className="text-slate-400 hover:text-white" onClick={logOut}>Sign out</Button>
          ) : (
            <Button size="sm" className="h-9 shrink-0 bg-primary px-2.5 text-xs text-black hover:bg-primary/90 sm:px-3 sm:text-sm" onClick={continueToRegistration}>
              <span className="sm:hidden">Get $2k</span><span className="hidden sm:inline">Get $2,000 demo</span>
            </Button>
          )}
        </div>
      </header>

      <div className="flex min-h-0 flex-1">
        {showWatchlist && (
          <aside className="hidden w-56 shrink-0 overflow-y-auto border-r border-blue-200/10 bg-[#091122]/95 lg:block">
            <div className="flex h-12 items-center justify-between border-b border-blue-200/10 px-4">
              <span className="text-xs font-semibold tracking-[0.12em] text-slate-200">MARKETS</span>
              <Activity className="h-4 w-4 text-slate-500" />
            </div>
            {(['Crypto', 'Forex', 'Stocks & indices'] as const).map((group) => (
              <div key={group}>
                <p className="px-4 pb-2 pt-4 text-[10px] font-semibold uppercase tracking-[0.15em] text-slate-500">{group}</p>
                {instruments.filter((item) => item.group === group).map((item) => (
                  <button
                    key={item.symbol}
                    type="button"
                    onClick={() => handleSymbolChange(item.symbol)}
                    className={`flex w-full items-center justify-between px-4 py-2.5 text-left transition-colors hover:bg-blue-300/[0.06] ${symbol === item.symbol ? 'border-l-2 border-amber-300 bg-blue-400/[0.08]' : 'border-l-2 border-transparent'}`}
                  >
                    <span>
                      <span className="block text-xs font-medium text-slate-200">{item.symbol}</span>
                      <span className="block pt-0.5 text-[10px] text-slate-500">{item.label}</span>
                    </span>
                    {symbol === item.symbol && <span className="h-1.5 w-1.5 rounded-full bg-primary" />}
                  </button>
                ))}
              </div>
            ))}
          </aside>
        )}

        <section className="flex min-w-0 flex-1 flex-col">
          <div className="flex shrink-0 flex-wrap items-center justify-between gap-1 border-b border-blue-200/10 bg-[#0a1121]/90 px-2 py-1.5 shadow-[0_4px_18px_rgba(2,8,23,0.2)] sm:min-h-14 sm:gap-2 sm:px-5 sm:py-2">
            <div className="flex w-full items-center justify-between gap-2 sm:w-auto sm:justify-start sm:gap-3">
              <div className="relative">
                <form onSubmit={(event) => { event.preventDefault(); submitSymbolSearch(); }} className="relative">
                  <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-slate-500" />
                  <Input
                    aria-label="Search any market symbol"
                    placeholder={symbol}
                    value={symbolSearch}
                    onFocus={() => setShowSymbolSearch(true)}
                    onChange={(event) => { setSymbolSearch(event.target.value); setShowSymbolSearch(true); }}
                    onKeyDown={(event) => { if (event.key === 'Escape') setShowSymbolSearch(false); }}
                    className="h-10 w-32 border-white/10 bg-[#121a27] pl-8 text-sm font-semibold text-white placeholder:text-white focus:border-primary sm:h-9 sm:w-48"
                  />
                </form>
                {showSymbolSearch && (
                  <div className="absolute left-0 top-10 z-40 max-h-80 w-64 overflow-auto rounded-lg border border-white/10 bg-[#151d2b] p-1 shadow-xl">
                    {filteredInstruments.map((item) => (
                      <button key={item.symbol} type="button" onClick={() => handleSymbolChange(item.symbol)} className="flex w-full items-center justify-between rounded px-3 py-2 text-left hover:bg-white/[0.06]">
                        <span><span className="block text-xs font-medium text-white">{item.symbol}</span><span className="text-[10px] text-slate-500">{item.label}</span></span>
                        <span className="text-[9px] uppercase text-slate-600">{item.group}</span>
                      </button>
                    ))}
                    {symbolSearch.trim() && !filteredInstruments.some((item) => item.symbol.toLowerCase() === symbolSearch.trim().toLowerCase()) && (
                      <button type="button" onClick={submitSymbolSearch} className="w-full rounded px-3 py-2 text-left text-xs text-primary hover:bg-white/[0.06]">
                        Open “{symbolSearch.toUpperCase()}” chart
                      </button>
                    )}
                    {!filteredInstruments.length && !symbolSearch.trim() && <p className="px-3 py-2 text-xs text-slate-500">Search for a symbol or enter a custom market.</p>}
                  </div>
                )}
              </div>
              <div>
                <p className="text-sm font-semibold tabular-nums">
                  {currentPrice == null ? '—' : currentPrice.toLocaleString('en-US', { maximumFractionDigits: currentPrice < 10 ? 5 : 2 })}
                </p>
                <p className={`text-[10px] tabular-nums ${changeIsUp ? 'text-emerald-400' : 'text-rose-400'}`}>
                  {priceChange || 'Waiting for quote'}
                </p>
              </div>
            </div>
            <div className="flex w-full min-w-0 items-center gap-1 overflow-x-auto overscroll-x-contain pb-0.5 sm:w-auto sm:overflow-visible sm:pb-0">
              <div className="hidden items-center gap-0.5 sm:flex">
                {timeframes.map((frame) => (
                  <button key={frame} type="button" onClick={() => setTimeframe(frame)} className={`rounded px-2 py-1.5 text-xs ${timeframe === frame ? 'bg-white/10 text-white' : 'text-slate-500 hover:text-white'}`}>
                    {frame}
                  </button>
                ))}
              </div>
              <label className="sm:hidden">
                <span className="sr-only">Chart timeframe</span>
                <select aria-label="Chart timeframe" value={timeframe} onChange={(event) => setTimeframe(event.target.value)} className="h-9 shrink-0 rounded border border-white/10 bg-[#121a27] px-2 text-xs text-white">
                  {timeframes.map((frame) => <option key={frame} value={frame}>{frame}</option>)}
                </select>
              </label>
              <label>
                <span className="sr-only">Chart type</span>
                <select
                  aria-label="Chart type"
                  value={chartStyle}
                  onChange={(event) => setChartStyle(event.target.value as ChartStyle)}
                  className="h-9 max-w-32 shrink-0 rounded border border-white/10 bg-[#121a27] px-2 text-xs text-white"
                >
                  {(['Candles', 'Bars', 'Line', 'Area', 'Heikin Ashi'] as const).map((style) => <option key={style} value={style}>{style}</option>)}
                </select>
              </label>
              <div className="relative">
                <Button variant="ghost" size="sm" aria-label="Toggle indicators" aria-expanded={showIndicators} className="h-9 shrink-0 gap-1 text-slate-300" onClick={() => setShowIndicators((show) => !show)}>
                  <TrendingUp className="h-4 w-4" /><span className="hidden sm:inline">Indicators</span><ChevronDown className="h-3 w-3" />
                </Button>
                {showIndicators && (
                  <div className="fixed right-2 top-[8.5rem] z-50 max-h-[65dvh] w-56 overflow-y-auto rounded-lg border border-white/10 bg-[#151d2b] p-2 shadow-xl sm:absolute sm:right-0 sm:top-10 sm:max-h-[70vh]">
                    {indicatorNames.map((name) => (
                      <button key={name} type="button" title={name === 'VWAP' ? 'Equal-bar estimate; this market data feed does not provide volume.' : undefined} onClick={() => toggleIndicator(name)} className="flex w-full items-center gap-2 rounded px-2 py-2 text-left text-xs text-slate-300 hover:bg-white/[0.06]">
                        <span className="flex h-4 w-4 items-center justify-center rounded border border-white/20">
                          {selectedIndicators.includes(name) && <Check className="h-3 w-3 text-primary" />}
                        </span>
                        {name === 'VWAP' ? 'VWAP (equal-bar estimate)' : name}
                      </button>
                    ))}
                    <p className="px-2 pb-1 pt-2 text-[10px] leading-4 text-slate-500">FX sessions use Sydney, Tokyo, London, and New York local times. Best viewed on intraday FX charts.</p>
                  </div>
                )}
              </div>
              <Button variant="ghost" size="icon" className="hidden h-9 w-9 shrink-0 text-slate-400 hover:text-white lg:flex" title={showWatchlist ? 'Hide markets' : 'Show markets'} aria-label={showWatchlist ? 'Hide markets' : 'Show markets'} onClick={() => setShowWatchlist((show) => !show)}>
                <Activity className="h-4 w-4" />
              </Button>
              <Button variant="ghost" size="icon" className="h-9 w-9 shrink-0 text-slate-400 hover:text-white lg:hidden" title={showMobileMarkets ? 'Hide markets' : 'Show markets'} aria-label={showMobileMarkets ? 'Hide markets' : 'Show markets'} onClick={() => setShowMobileMarkets((show) => !show)}>
                <Activity className="h-4 w-4" />
              </Button>
              <Button variant="ghost" size="icon" className="h-9 w-9 shrink-0 text-slate-400 hover:text-white" title="Create price alert" aria-label="Create price alert" onClick={createPriceAlert}>
                <Bell className="h-4 w-4" />
              </Button>
              <Button variant="ghost" size="icon" className="h-9 w-9 shrink-0 text-slate-400 hover:text-white" title={replayMode ? 'Pause replay' : 'Replay candles'} aria-label={replayMode ? 'Pause replay' : 'Replay candles'} onClick={() => {
                if (!requireRegistration()) return;
                if (!candles.length) return;
                setReplayIndex(replayMode || replayIndex >= candles.length ? 1 : Math.max(1, replayIndex));
                setReplayMode((playing) => !playing);
              }}>
                {replayMode ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
              </Button>
              <Button variant="ghost" size="icon" className="h-9 w-9 shrink-0 text-slate-400 hover:text-white" title="Save chart layout" aria-label="Save chart layout" onClick={saveChartLayout}>
                <Check className="h-4 w-4" />
              </Button>
              <Button variant="ghost" size="icon" className="h-9 w-9 shrink-0 text-slate-400 hover:text-white" title="Full screen" aria-label="Full screen" onClick={() => { void chartContainerRef.current?.parentElement?.requestFullscreen(); }}>
                <Maximize2 className="h-4 w-4" />
              </Button>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1 overflow-x-auto overscroll-x-contain border-b border-blue-200/10 bg-[#0a1121] px-2 py-1.5 sm:px-4">
            {([
              ['cursor', MousePointer2, 'Select / crosshair'],
              ['trend', TrendingUp, 'Trend line'],
              ['horizontal', Minus, 'Horizontal line'],
              ['vertical', Activity, 'Vertical line'],
              ['rectangle', RectangleHorizontal, 'Rectangle'],
              ['circle', CircleHelp, 'Circle'],
              ['arrow', ArrowUpRight, 'Arrow'],
            ] as const).map(([tool, Icon, label]) => (
              <Button key={tool} variant="ghost" size="icon" title={label} aria-label={label} onClick={() => { if (tool !== 'cursor' && !requireRegistration()) return; setDrawingTool(tool); setPendingDrawing(null); setDraftPoint(null); }} className={`h-10 w-10 shrink-0 touch-manipulation ${drawingTool === tool ? 'bg-primary/15 text-primary' : 'text-slate-400 hover:text-white'}`}>
                <Icon className="h-4 w-4" />
              </Button>
            ))}
            <span className="mx-1 h-5 w-px bg-white/10" />
            <Button variant="ghost" size="icon" title="Clear drawings" aria-label="Clear drawings" onClick={() => { if (requireRegistration()) setDrawings([]); }} className="h-10 w-10 shrink-0 text-slate-400 hover:text-white">
              <RotateCcw className="h-3.5 w-3.5" />
            </Button>
            <Button variant="ghost" size="icon" title="Undo drawing" aria-label="Undo drawing" onClick={undoDrawing} className="h-10 w-10 shrink-0 text-slate-400 hover:text-white"><Undo2 className="h-3.5 w-3.5" /></Button>
            <Button variant="ghost" size="icon" title="Redo drawing" aria-label="Redo drawing" onClick={redoDrawing} className="h-10 w-10 shrink-0 text-slate-400 hover:text-white"><Redo2 className="h-3.5 w-3.5" /></Button>
            <span className="ml-2 hidden text-[10px] text-slate-500 sm:inline">
              {drawingTool === 'cursor' ? 'Select a drawing tool, then drag on the chart.' : 'Drag on the chart to add a drawing.'}
            </span>
            <div className="ml-auto flex items-center gap-1 text-[10px] text-slate-500">
              <Crosshair className="h-3.5 w-3.5" /> {source || 'Market feed'}
            </div>
          </div>

          {showMobileMarkets && (
            <nav aria-label="Select a market" className="shrink-0 border-b border-blue-200/10 bg-[#091122] px-2 py-2 lg:hidden">
              <div className="flex gap-2 overflow-x-auto overscroll-x-contain">
                {instruments.map((item) => (
                  <button
                    key={item.symbol}
                    type="button"
                    onClick={() => { handleSymbolChange(item.symbol); setShowMobileMarkets(false); }}
                    className={`min-h-10 shrink-0 rounded-lg border px-3 text-left ${symbol === item.symbol ? 'border-amber-300/40 bg-amber-300/10 text-amber-200' : 'border-white/10 bg-white/[0.03] text-slate-300'}`}
                  >
                    <span className="block text-xs font-semibold">{item.symbol}</span>
                    <span className="block text-[9px] text-slate-500">{item.group}</span>
                  </button>
                ))}
              </div>
            </nav>
          )}

          <div className="relative min-h-[180px] flex-1 bg-[#080f20] sm:min-h-[260px]" ref={chartContainerRef}>
            {alertMessage && <button type="button" onClick={() => setAlertMessage('')} className="absolute right-4 top-4 z-20 rounded border border-primary/30 bg-[#151d2b] px-3 py-2 text-left text-xs text-primary shadow-lg">{alertMessage} · dismiss</button>}
            {loadingChart && <div className="pointer-events-none absolute left-4 top-4 z-10 rounded bg-[#0c111b]/80 px-2 py-1 text-xs text-slate-400">Loading chart…</div>}
            {!!chartError && <div className="absolute left-4 top-4 z-10 max-w-sm rounded border border-rose-400/20 bg-rose-950/80 px-3 py-2 text-xs text-rose-200">{chartError}</div>}
            {drawingSvg.length > 0 && (
              <svg className="pointer-events-none absolute inset-0 z-[2] h-full w-full overflow-hidden" aria-label="Chart drawings">
                <defs><marker id="chart-arrow" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto"><path d="M0,0 L0,6 L7,3 z" fill="#f5bc42" /></marker></defs>
                {drawingSvg}
              </svg>
            )}
            <div
              ref={drawingLayerRef}
              className={`absolute inset-0 z-[3] ${drawingTool === 'cursor' ? 'pointer-events-none' : 'cursor-crosshair'}`}
              style={{ touchAction: drawingTool === 'cursor' ? 'auto' : 'none' }}
              onPointerDown={handleDrawingPointerDown}
              onPointerMove={handleDrawingPointerMove}
              onPointerUp={handleDrawingPointerUp}
              onPointerCancel={() => { setPendingDrawing(null); setDraftPoint(null); }}
            />
          </div>

          <section className="h-[160px] shrink-0 border-t border-blue-200/10 bg-[#091122] sm:h-[230px]">
            <div className="flex h-10 items-center justify-between gap-2 border-b border-blue-200/10 px-2 sm:px-4">
              <div className="flex h-full items-center gap-4">
                <button type="button" onClick={() => setActiveTab('positions')} className={`h-full border-b-2 text-xs font-semibold ${activeTab === 'positions' ? 'border-primary text-white' : 'border-transparent text-slate-500'}`}>
                  Positions <span className="ml-1 text-slate-400">{account.positions.length}</span>
                </button>
                <button type="button" onClick={() => setActiveTab('history')} className={`h-full border-b-2 text-xs font-semibold ${activeTab === 'history' ? 'border-primary text-white' : 'border-transparent text-slate-500'}`}>
                  History <span className="ml-1 text-slate-400">{account.history.length}</span>
                </button>
              </div>
              <div className="flex items-center gap-3 text-[10px] text-slate-400">
                <span>{!userId ? 'Register to unlock demo funds' : accountReady ? <>Available <b className="ml-1 text-white">{money(availableBalance)}</b></> : 'Loading demo account…'}</span>
                {userId && <span className={`hidden sm:inline ${openPnl >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>Open P/L {money(openPnl)}</span>}
                <Button variant="ghost" size="icon" title="Reset demo account" aria-label="Reset demo account" onClick={resetDemo} className="h-7 w-7 text-slate-500 hover:text-white"><RotateCcw className="h-3.5 w-3.5" /></Button>
              </div>
            </div>
            <div className="h-[118px] overflow-auto sm:h-[188px]">
              {activeTab === 'positions' ? (
                account.positions.length === 0 ? (
                  <div className="flex h-full flex-col items-center justify-center gap-2 text-center">
                    <CircleHelp className="h-5 w-5 text-slate-600" />
                    <p className="text-xs text-slate-500">No open demo positions. Place a simulated order to get started.</p>
                  </div>
                ) : (
                  <table className="w-full min-w-[760px] text-left text-xs">
                    <thead className="sticky top-0 bg-[#0c111b] text-[10px] uppercase tracking-wider text-slate-500">
                      <tr>{['Market', 'Side', 'Quantity', 'Entry', 'Mark', 'Stop loss', 'P/L', 'Margin', ''].map((heading) => <th key={heading} className="px-4 py-2 font-medium">{heading}</th>)}</tr>
                    </thead>
                    <tbody>{account.positions.map((position) => {
                      const mark = getPositionMark(position);
                      const pnl = calculatePnl(position, mark);
                      return (
                        <tr key={position.id} className="border-t border-white/[0.05]">
                          <td className="px-4 py-2.5 font-medium text-white">{position.symbol}</td>
                          <td className={`px-4 py-2.5 ${position.side === 'BUY' ? 'text-emerald-400' : 'text-rose-400'}`}>{position.side}</td>
                          <td className="px-4 py-2.5 tabular-nums">{position.quantity}</td>
                          <td className="px-4 py-2.5 tabular-nums">{position.entryPrice.toPrecision(7)}</td>
                          <td className="px-4 py-2.5 tabular-nums">{mark.toPrecision(7)}</td>
                          <td className="px-4 py-2.5 tabular-nums">{position.stopLoss == null ? '—' : position.stopLoss.toPrecision(7)}</td>
                          <td className={`px-4 py-2.5 tabular-nums ${pnl >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>{money(pnl)}</td>
                          <td className="px-4 py-2.5 tabular-nums">{money(position.margin)}</td>
                          <td className="px-4 py-2.5"><Button variant="ghost" size="sm" onClick={() => closePosition(position)} className="h-7 text-[10px] text-slate-400 hover:text-white">Close</Button></td>
                        </tr>
                      );
                    })}</tbody>
                  </table>
                )
              ) : (
                account.history.length === 0 ? (
                  <div className="flex h-full items-center justify-center text-xs text-slate-500">Closed demo trades will appear here.</div>
                ) : (
                  <table className="w-full min-w-[680px] text-left text-xs">
                    <thead className="sticky top-0 bg-[#0c111b] text-[10px] uppercase tracking-wider text-slate-500">
                      <tr>{['Market', 'Side', 'Quantity', 'Entry', 'Exit', 'Realized P/L', 'Exit reason', 'Closed'].map((heading) => <th key={heading} className="px-4 py-2 font-medium">{heading}</th>)}</tr>
                    </thead>
                    <tbody>{account.history.map((position) => (
                      <tr key={position.id} className="border-t border-white/[0.05]">
                        <td className="px-4 py-2.5 font-medium text-white">{position.symbol}</td>
                        <td className={`px-4 py-2.5 ${position.side === 'BUY' ? 'text-emerald-400' : 'text-rose-400'}`}>{position.side}</td>
                        <td className="px-4 py-2.5">{position.quantity}</td>
                        <td className="px-4 py-2.5 tabular-nums">{position.entryPrice.toPrecision(7)}</td>
                        <td className="px-4 py-2.5 tabular-nums">{position.exitPrice.toPrecision(7)}</td>
                        <td className={`px-4 py-2.5 tabular-nums ${position.profit >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>{money(position.profit)}</td>
                        <td className="px-4 py-2.5 text-slate-400">{position.closeReason === 'stop-loss' ? 'Stop loss' : 'Manual close'}</td>
                        <td className="px-4 py-2.5 text-slate-400">{new Date(position.closedAt).toLocaleString()}</td>
                      </tr>
                    ))}</tbody>
                  </table>
                )
              )}
            </div>
          </section>
        </section>

        <aside className="hidden w-[260px] shrink-0 flex-col border-l border-blue-200/10 bg-[#091122]/95 xl:flex">
          <div className="border-b border-blue-200/10 p-4">
            <p className="text-xs font-semibold text-slate-300">DEMO ORDER</p>
            <p className="mt-1 text-[10px] text-slate-500">{selectedInstrument.label} · {selectedInstrument.group}</p>
            <div className="mt-4 grid grid-cols-2 gap-2">
              <button type="button" onClick={() => { if (requireRegistration()) setSide('BUY'); }} className={`flex h-9 items-center justify-center gap-1 rounded-md text-xs font-semibold ${side === 'BUY' ? 'bg-emerald-500 text-white' : 'bg-white/[0.05] text-slate-400 hover:bg-white/10'}`}>
                <ArrowUpRight className="h-4 w-4" /> Buy / Long
              </button>
              <button type="button" onClick={() => { if (requireRegistration()) setSide('SELL'); }} className={`flex h-9 items-center justify-center gap-1 rounded-md text-xs font-semibold ${side === 'SELL' ? 'bg-rose-500 text-white' : 'bg-white/[0.05] text-slate-400 hover:bg-white/10'}`}>
                <ArrowDownRight className="h-4 w-4" /> Sell / Short
              </button>
            </div>
            <label className="mt-4 block text-[10px] font-medium uppercase tracking-wide text-slate-500" htmlFor="demo-quantity">Quantity</label>
            <Input id="demo-quantity" type="number" min="0.000001" step="any" value={quantity} onChange={(event) => setQuantity(event.target.value)} className="mt-1 h-9 border-white/10 bg-[#121a27] text-sm text-white" />
            <label className="mt-3 block text-[10px] font-medium uppercase tracking-wide text-slate-500" htmlFor="demo-stop-loss">Stop loss (optional)</label>
            <Input id="demo-stop-loss" type="number" min="0" step="any" value={stopLoss} onChange={(event) => setStopLoss(event.target.value)} placeholder={currentPrice == null ? 'Enter stop-loss price' : `Current ${currentPrice.toPrecision(7)}`} className="mt-1 h-9 border-white/10 bg-[#121a27] text-sm text-white placeholder:text-slate-600" />
            <p className="mt-1 text-[9px] leading-4 text-slate-500">Buy stop below market; sell stop above. Simulated stop checks follow market-data refreshes.</p>
            <div className="mt-3 space-y-2 rounded-md bg-white/[0.035] p-3 text-[10px] text-slate-400">
              <div className="flex justify-between"><span>Mark price</span><span className="tabular-nums text-slate-200">{currentPrice == null ? '—' : currentPrice.toPrecision(7)}</span></div>
              <div className="flex justify-between"><span>Initial margin (10×)</span><span className="tabular-nums text-slate-200">{currentPrice == null ? '—' : money(calculateMargin(symbol, currentPrice, Number(quantity) || 0))}</span></div>
              <div className="flex justify-between"><span>Available demo funds</span><span className="tabular-nums text-slate-200">{!userId ? 'Register to unlock' : accountReady ? money(availableBalance) : 'Loading…'}</span></div>
            </div>
            {!!orderError && <p role="alert" className="mt-3 text-[11px] text-rose-300">{orderError}</p>}
            <Button onClick={() => openPosition()} className={`mt-4 h-10 w-full font-semibold text-white ${side === 'BUY' ? 'bg-emerald-600 hover:bg-emerald-500' : 'bg-rose-600 hover:bg-rose-500'}`}>
              {side === 'BUY' ? 'Open simulated long' : 'Open simulated short'}
            </Button>
            <p className="mt-2 text-center text-[9px] leading-4 text-slate-600">Demo orders only. No broker connection or real funds.</p>
          </div>
          <div className="space-y-3 p-4">
            <div className="flex items-center justify-between">
              <span className="text-[10px] uppercase tracking-wide text-slate-500">Account overview</span>
              <Button variant="ghost" size="icon" title="Reset demo account" aria-label="Reset demo account" onClick={resetDemo} className="h-6 w-6 text-slate-500 hover:text-white"><RotateCcw className="h-3 w-3" /></Button>
            </div>
            <div className="flex justify-between text-xs"><span className="text-slate-500">Starting balance</span><span>{userId ? money(demoStartingBalance) : 'Locked'}</span></div>
            <div className="flex justify-between text-xs"><span className="text-slate-500">Available</span><span>{!userId ? 'Locked' : accountReady ? money(availableBalance) : 'Loading…'}</span></div>
            <div className="flex justify-between text-xs"><span className="text-slate-500">Unrealized P/L</span><span className={openPnl >= 0 ? 'text-emerald-400' : 'text-rose-400'}>{!userId ? '—' : accountReady ? money(openPnl) : 'Loading…'}</span></div>
            <div className="flex justify-between border-t border-white/[0.08] pt-3 text-sm font-semibold"><span>Demo balance (equity)</span><span>{!userId ? 'Register to unlock' : accountReady ? money(equity) : 'Loading…'}</span></div>
          </div>
        </aside>
      </div>

      <footer className="hidden h-7 shrink-0 items-center justify-between border-t border-white/[0.08] bg-[#0c111b] px-4 text-[9px] text-slate-600 xl:flex">
        <span>All prices may be delayed or simulated. This workspace is for practice and education only.</span>
        <span className="hidden sm:block">Virtual funds · Not investment advice</span>
      </footer>

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-white/10 bg-[#0c111b]/95 px-2 py-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))] backdrop-blur-xl xl:hidden">
        <div className="mx-auto flex max-w-xl items-center gap-1.5 sm:gap-2">
          <label className="min-w-0 flex-1">
            <span className="sr-only">Demo quantity</span>
            <Input aria-label="Demo quantity" placeholder="Qty" type="number" min="0.000001" step="any" value={quantity} onChange={(event) => setQuantity(event.target.value)} className="h-11 min-w-0 border-white/10 bg-[#121a27] px-2 text-xs text-white" />
          </label>
          <label className="min-w-0 flex-1">
            <span className="sr-only">Stop loss (optional)</span>
            <Input aria-label="Stop loss price (below market for Buy, above market for Sell; optional)" title="Buy stop below market; sell stop above market." placeholder="Stop" type="number" min="0" step="any" value={stopLoss} onChange={(event) => setStopLoss(event.target.value)} className="h-11 min-w-0 border-white/10 bg-[#121a27] px-2 text-xs text-white" />
          </label>
          <Button size="sm" onClick={() => openPosition('BUY')} className="h-11 min-w-[4.25rem] bg-emerald-600 px-2 text-xs text-white hover:bg-emerald-500"><ArrowUpRight className="mr-1 h-3.5 w-3.5" />Buy</Button>
          <Button size="sm" onClick={() => openPosition('SELL')} className="h-11 min-w-[4.25rem] bg-rose-600 px-2 text-xs text-white hover:bg-rose-500"><ArrowDownRight className="mr-1 h-3.5 w-3.5" />Sell</Button>
        </div>
        {!!orderError && <p role="alert" className="mx-auto mt-1 max-w-xl text-[10px] text-rose-300">{orderError}</p>}
      </div>
    </main>
    <Dialog open={registrationPromptOpen} onOpenChange={setRegistrationPromptOpen}>
      <DialogContent className="border-white/10 bg-[#0c111b] text-white sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Unlock the full demo chart</DialogTitle>
          <DialogDescription className="text-slate-400">
            Create a free account to draw on charts, add indicators, and place simulated crypto and forex trades with $2,000 in virtual funds.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter className="gap-2 sm:justify-between">
          <Button variant="outline" className="border-white/10 text-white hover:bg-white/5" onClick={() => { setRegistrationPromptOpen(false); router.push('/user/login'); }}>
            I already have an account
          </Button>
          <Button className="bg-primary text-black hover:bg-primary/90" onClick={continueToRegistration}>
            Register for free
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
    </>
  );
}
