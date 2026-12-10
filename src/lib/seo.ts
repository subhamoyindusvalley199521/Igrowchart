import type { Metadata } from 'next';

export const siteUrl = 'https://www.igrowlearningsociety.in';
export const siteName = 'IGROW Learning Society';

export type SeoPage = {
  path: string;
  title: string;
  description: string;
  eyebrow: string;
  heading: string;
  introduction: string;
  chartSymbol?: string;
  chartLabel?: string;
  sections: Array<{ heading: string; paragraphs: string[]; bullets?: string[] }>;
  faqs: Array<{ question: string; answer: string }>;
  related: Array<{ href: string; label: string }>;
};

export const seoPages: Record<string, SeoPage> = {
  'forex-charts': {
    path: '/forex-charts',
    title: 'Forex Charts & Currency Pair Analysis',
    description: 'Explore interactive forex price charts for major currency pairs. Compare timeframes, study candlesticks and indicators, and practise with simulated demo trading.',
    eyebrow: 'Forex charting',
    heading: 'Interactive Forex Charts for Currency Pair Analysis',
    introduction: 'Study currency price movements with an interactive chart workspace. Choose a forex pair, review candlestick history across available timeframes, and apply chart tools and technical indicators to your own analysis.',
    chartSymbol: 'EUR/USD',
    chartLabel: 'Open EUR/USD chart',
    sections: [
      {
        heading: 'Explore forex price charts',
        paragraphs: [
          'Forex charts show how one currency is priced against another over time. A pair such as EUR/USD compares the euro with the US dollar; the selected timeframe changes how much time each candle represents.',
          'Use the chart to inspect historical price movement and compare market behaviour across pairs. Available quotes and refresh timing depend on the displayed market-data source, so check the source shown in the chart before relying on a price.',
        ],
        bullets: ['Major currency pairs including EUR/USD, GBP/USD and USD/JPY', 'Multiple intraday and longer-term chart intervals', 'Candlestick, bar, line, area and Heikin Ashi views'],
      },
      {
        heading: 'Tools for technical analysis',
        paragraphs: [
          'Add moving averages, Bollinger Bands, RSI, MACD, Stochastic, ATR, ADX, Supertrend and pivot levels to help organize a chart review. Indicators are analytical aids, not predictions or guarantees.',
          'Use trend lines, horizontal and vertical levels, rectangles, circles and arrows to mark areas you want to revisit. Drawings and chart settings are intended to support your own review.',
        ],
      },
      {
        heading: 'Practise without placing real trades',
        paragraphs: [
          'The IGROW demo workspace supports simulated orders using virtual funds. Register for a demo account to receive a $2,000 virtual starting balance; demo orders do not connect to a broker and do not use real money.',
        ],
      },
    ],
    faqs: [
      { question: 'Can I view forex charts without registering?', answer: 'You can explore the chart. Registration is required for gated tools such as saved drawings and simulated trading.' },
      { question: 'Are forex prices guaranteed to be real time?', answer: 'No. Data availability and refresh timing depend on the source displayed in the chart. Verify quotes with your licensed broker or data provider before making decisions.' },
      { question: 'Does the demo account place real forex orders?', answer: 'No. Orders in the demo workspace are simulated and are not sent to a broker.' },
    ],
    related: [
      { href: '/trading-indicators', label: 'Trading indicators' },
      { href: '/chart-drawing-tools', label: 'Chart drawing tools' },
      { href: '/demo-trading', label: 'Free demo trading' },
      { href: '/courses', label: 'Trading education' },
    ],
  },
  'crypto-charts': {
    path: '/crypto-charts',
    title: 'Crypto Charts & Cryptocurrency Price Analysis',
    description: 'Explore interactive cryptocurrency charts for Bitcoin, Ethereum and other digital assets. Review candlesticks, technical indicators and historical price action.',
    eyebrow: 'Crypto charting',
    heading: 'Cryptocurrency Charts for Bitcoin, Ethereum and More',
    introduction: 'Review cryptocurrency price charts in a dedicated chart workspace. Select an available digital asset, choose a timeframe, and use technical tools to study historical price action.',
    chartSymbol: 'BTC/USD',
    chartLabel: 'Open Bitcoin chart',
    sections: [
      {
        heading: 'Compare crypto price action',
        paragraphs: [
          'Candlestick charts summarize open, high, low and close prices for each selected interval. Switching intervals can help compare shorter-term movement with broader historical context.',
          'Browse supported markets such as BTC/USD, ETH/USD, SOL/USD and other listed assets. Market availability, quote freshness and chart history vary by asset and data provider; check the source shown in the chart.',
        ],
        bullets: ['Bitcoin and Ethereum chart links', 'Candlestick, bar, line, area and Heikin Ashi styles', 'Intraday and longer-term timeframes'],
      },
      {
        heading: 'Apply indicators and drawing tools',
        paragraphs: [
          'The workspace includes moving averages, Bollinger Bands, RSI, MACD, Stochastic, ATR, ADX, Supertrend and pivot points. These indicators describe calculations on available candles and cannot predict future prices.',
          'Mark chart areas with trend lines, horizontal or vertical levels, rectangles, circles and arrows. Saved chart actions require a registered demo account.',
        ],
      },
      {
        heading: 'Use virtual funds to practise',
        paragraphs: [
          'A registered IGROW demo user receives $2,000 in virtual starting funds for simulated practice. Crypto demo orders are not routed to an exchange and do not represent ownership of digital assets.',
        ],
      },
    ],
    faqs: [
      { question: 'Which crypto charts are available?', answer: 'The chart menu includes Bitcoin, Ethereum and other listed cryptocurrency markets. Coverage and data freshness depend on the selected symbol and its provider.' },
      { question: 'Is the crypto chart a source of investment advice?', answer: 'No. Charts and indicators are informational tools, not financial advice or recommendations.' },
      { question: 'Can I trade cryptocurrency with real money here?', answer: 'No. The IGROW chart workspace provides simulated demo orders only; it is not connected to an exchange.' },
    ],
    related: [
      { href: '/crypto/bitcoin-chart', label: 'Bitcoin chart' },
      { href: '/crypto/ethereum-chart', label: 'Ethereum chart' },
      { href: '/trading-indicators', label: 'Trading indicators' },
      { href: '/demo-trading', label: 'Free demo trading' },
    ],
  },
  'trading-indicators': {
    path: '/trading-indicators',
    title: 'Trading Indicators for Forex & Crypto Chart Analysis',
    description: 'Learn how chart indicators such as RSI, MACD, moving averages, Bollinger Bands, ATR, ADX and Supertrend are used to study forex and crypto price data.',
    eyebrow: 'Technical analysis',
    heading: 'Trading Indicators for Forex and Crypto Charts',
    introduction: 'Technical indicators apply mathematical calculations to historical price data. Add supported indicators to an IGROW chart to examine trend, momentum and volatility—while keeping in mind that no indicator guarantees a result.',
    chartSymbol: 'EUR/USD',
    chartLabel: 'Try indicators on a chart',
    sections: [
      {
        heading: 'Trend and price overlays',
        paragraphs: ['Simple and exponential moving averages smooth price data over a chosen period. Bollinger Bands display a moving average with volatility-based bands, while Supertrend plots a volatility-adjusted trend reference.'],
        bullets: ['SMA 20, SMA 50 and EMA 20', 'Bollinger Bands', 'Supertrend and pivot points'],
      },
      {
        heading: 'Momentum and volatility indicators',
        paragraphs: ['RSI and Stochastic are momentum oscillators. MACD compares exponential moving averages and includes a signal line. ATR estimates recent range volatility; ADX summarizes trend strength. Interpret each calculation in context rather than treating a reading as a trade signal.'],
        bullets: ['RSI 14, MACD and Stochastic', 'ATR 14 and ADX 14', 'VWAP is shown as an equal-bar estimate when volume is unavailable'],
      },
      {
        heading: 'Choose indicators with care',
        paragraphs: ['Different indicators can describe similar information and may lag price. Start with a clear question, use a small number of tools, and test ideas against historical data without assuming past behaviour will continue.'],
      },
    ],
    faqs: [
      { question: 'Which indicators can I add to a chart?', answer: 'The chart currently supports SMA 20, SMA 50, EMA 20, Bollinger Bands, RSI 14, MACD, Stochastic, ATR 14, ADX 14, Supertrend, VWAP estimate and Pivot Points.' },
      { question: 'Is the VWAP calculation volume weighted?', answer: 'The market candle feed does not include volume, so the displayed VWAP option is an equal-bar typical-price estimate, not true volume-weighted VWAP.' },
      { question: 'Do indicators provide trading advice?', answer: 'No. Indicators are calculation and visualization tools. They are not financial advice, predictions or guaranteed strategies.' },
    ],
    related: [
      { href: '/forex-charts', label: 'Forex charts' },
      { href: '/crypto-charts', label: 'Crypto charts' },
      { href: '/chart-drawing-tools', label: 'Chart drawing tools' },
      { href: '/courses', label: 'Trading education' },
    ],
  },
  'chart-drawing-tools': {
    path: '/chart-drawing-tools',
    title: 'Online Trading Chart Drawing Tools',
    description: 'Mark forex and crypto charts with trend lines, support and resistance levels, rectangles, circles and arrows, then review your analysis in the demo workspace.',
    eyebrow: 'Chart drawing tools',
    heading: 'Drawing Tools for Online Trading Charts',
    introduction: 'Chart drawings help you mark levels, trends and areas of interest directly over price history. Use the IGROW chart workspace to add simple annotations and revisit your analysis.',
    chartSymbol: 'BTC/USD',
    chartLabel: 'Open chart drawing workspace',
    sections: [
      {
        heading: 'Mark price levels and trends',
        paragraphs: ['Use trend lines to connect chart points, horizontal lines to mark a price level, and vertical lines to mark a time. Rectangles can outline a price zone; circles and arrows can highlight an area or direction for later review.'],
        bullets: ['Trend line and arrow', 'Horizontal and vertical levels', 'Rectangle and circle annotations'],
      },
      {
        heading: 'Keep analysis attached to your chart',
        paragraphs: ['Registered users can save chart drawings in this browser for their demo workspace. Browser storage is device-specific, so saved annotations may not automatically appear on another device.'],
      },
      {
        heading: 'Use drawings as study aids',
        paragraphs: ['A drawn support or resistance level is an interpretation, not a guarantee that price will react there. Combine observations with risk controls and avoid treating annotations as instructions to buy or sell.'],
      },
    ],
    faqs: [
      { question: 'Which drawing tools are currently available?', answer: 'The chart currently supports a cursor, trend line, horizontal line, vertical line, rectangle, circle and arrow.' },
      { question: 'Are Fibonacci drawing tools available?', answer: 'Fibonacci drawing tools are not currently included in this chart workspace.' },
      { question: 'Are my drawings synchronized across devices?', answer: 'Drawings are stored in the browser for the current demo user and market; they are not currently synchronized across devices.' },
    ],
    related: [
      { href: '/forex-charts', label: 'Forex charts' },
      { href: '/crypto-charts', label: 'Crypto charts' },
      { href: '/trading-indicators', label: 'Trading indicators' },
      { href: '/demo-trading', label: 'Demo account' },
    ],
  },
  'demo-trading': {
    path: '/demo-trading',
    title: 'Free Forex & Crypto Demo Trading Account',
    description: 'Create a free IGROW demo account with a $2,000 virtual starting balance. Practise simulated forex and crypto orders without depositing or risking real money.',
    eyebrow: 'Practice with virtual funds',
    heading: 'Free Demo Trading with $2,000 in Virtual Funds',
    introduction: 'Create an IGROW demo account to explore charting and practise simulated forex and cryptocurrency orders. Eligible signups receive a $2,000 virtual starting balance; the balance has no cash value.',
    chartSymbol: 'EUR/USD',
    chartLabel: 'Open the demo trading chart',
    sections: [
      {
        heading: 'What the demo account includes',
        paragraphs: ['The demo balance is for practice only. Orders are simulated in the website and are not sent to a broker, exchange or liquidity provider. No deposit is required to use virtual funds.'],
        bullets: ['$2,000 virtual starting balance for a new eligible demo account', 'Simulated buy and sell positions across supported chart symbols', 'Balance and simulated position history saved to the account'],
      },
      {
        heading: 'Practise using chart tools',
        paragraphs: ['Review price charts, choose timeframes and apply available indicators before placing a simulated order. The demo environment does not reproduce every aspect of a live market, including execution, spreads, slippage or liquidity.'],
      },
      {
        heading: 'Important risk information',
        paragraphs: ['Forex and cryptocurrency markets can be highly volatile and involve substantial risk when traded with real money. Demo results do not guarantee future results and may differ materially from live trading. IGROW demo trading is educational and is not investment advice.'],
      },
    ],
    faqs: [
      { question: 'How much demo money do I receive?', answer: 'A new eligible demo account starts with $2,000 in virtual funds. Virtual funds cannot be withdrawn or exchanged for cash.' },
      { question: 'Are demo trades real orders?', answer: 'No. All orders in this workspace are simulated and are not routed to a broker or cryptocurrency exchange.' },
      { question: 'Can I reset my virtual balance?', answer: 'Yes. The demo workspace provides a reset option that restores the virtual starting balance and clears demo positions and history.' },
    ],
    related: [
      { href: '/trading-simulator', label: 'How the trading simulator works' },
      { href: '/forex-charts', label: 'Forex charts' },
      { href: '/crypto-charts', label: 'Crypto charts' },
      { href: '/user/register', label: 'Create a demo account' },
    ],
  },
  'trading-simulator': {
    path: '/trading-simulator',
    title: 'Online Forex & Crypto Trading Simulator',
    description: 'Practise chart analysis and simulated forex or crypto orders in an online trading simulator with a $2,000 virtual demo balance.',
    eyebrow: 'Trading simulator',
    heading: 'Practise Forex and Crypto Analysis in a Trading Simulator',
    introduction: 'The IGROW simulator combines an interactive market chart with virtual funds for practice. Review price history, study indicators and manage simulated positions without connecting a real trading account.',
    chartSymbol: 'BTC/USD',
    chartLabel: 'Start in the demo simulator',
    sections: [
      {
        heading: 'A virtual account for practice',
        paragraphs: ['Eligible new demo users receive a $2,000 virtual starting balance. The workspace tracks simulated balance, open positions and closed-trade history; virtual funds have no cash value.'],
      },
      {
        heading: 'Learn the chart workflow',
        paragraphs: ['Choose a supported market and timeframe, add chart indicators, and use drawing tools to record observations. Simulated orders let you practise the interface but do not replicate live exchange execution or market conditions.'],
        bullets: ['Forex and crypto symbols available in the chart selector', 'Technical indicators and chart annotations', 'Simulated positions with entry, exit and virtual P/L'],
      },
      {
        heading: 'Understand the limits',
        paragraphs: ['A simulator cannot fully model spreads, slippage, liquidity, outages or emotional pressure. Practice outcomes are not evidence of future performance. Use the platform for education rather than financial advice.'],
      },
    ],
    faqs: [
      { question: 'Is this a real-money trading platform?', answer: 'No. The IGROW simulator only records simulated orders with virtual funds.' },
      { question: 'Do I need a broker account?', answer: 'No broker account is connected to the simulator. Registration creates an IGROW demo profile for the simulated workspace.' },
      { question: 'Does practice performance predict live results?', answer: 'No. Simulated results do not account for all real-world market and execution conditions and cannot predict future outcomes.' },
    ],
    related: [
      { href: '/demo-trading', label: 'Free demo trading account' },
      { href: '/trading-indicators', label: 'Technical indicators' },
      { href: '/chart-drawing-tools', label: 'Chart drawing tools' },
      { href: '/courses', label: 'Trading education' },
    ],
  },
  'bitcoin-chart': {
    path: '/crypto/bitcoin-chart',
    title: 'Bitcoin Price Chart & BTC/USD Analysis',
    description: 'Open the Bitcoin price chart to review BTC/USD candlesticks, timeframes and technical indicators. Market data availability and refresh timing may vary by source.',
    eyebrow: 'Bitcoin market chart',
    heading: 'Bitcoin Price Chart for BTC/USD Analysis',
    introduction: 'Explore the BTC/USD chart and review Bitcoin price history using candlesticks, chart intervals, technical indicators and drawing annotations.',
    chartSymbol: 'BTC/USD',
    chartLabel: 'Open BTC/USD chart',
    sections: [
      {
        heading: 'Review Bitcoin price history',
        paragraphs: ['Use the chart interval selector to examine BTC/USD candles at different time scales. Price information is provided for chart analysis; data source and update timing can vary and should be checked in the workspace.'],
      },
      {
        heading: 'Add chart analysis tools',
        paragraphs: ['Apply available indicators such as RSI, MACD, moving averages and Bollinger Bands, or mark chart levels with supported drawings. Indicators are descriptive tools and do not forecast Bitcoin prices.'],
      },
      {
        heading: 'Practise with virtual funds',
        paragraphs: ['Registered demo users can practise simulated crypto orders with a $2,000 virtual starting balance. The workspace is not an exchange and does not provide real asset custody or execution.'],
      },
    ],
    faqs: [
      { question: 'Is this a live Bitcoin price feed?', answer: 'The chart displays data from the source identified in the workspace. Availability and refresh timing vary; do not assume quotes are real time.' },
      { question: 'Can I buy Bitcoin on this page?', answer: 'No. Demo orders are simulated only and do not buy, sell or transfer Bitcoin.' },
    ],
    related: [
      { href: '/crypto-charts', label: 'All crypto charts' },
      { href: '/crypto/ethereum-chart', label: 'Ethereum chart' },
      { href: '/trading-indicators', label: 'Trading indicators' },
      { href: '/demo-trading', label: 'Demo trading account' },
    ],
  },
  'ethereum-chart': {
    path: '/crypto/ethereum-chart',
    title: 'Ethereum Price Chart & ETH/USD Analysis',
    description: 'Open the Ethereum price chart to review ETH/USD candlesticks, timeframes and technical indicators. Market data availability and refresh timing may vary by source.',
    eyebrow: 'Ethereum market chart',
    heading: 'Ethereum Price Chart for ETH/USD Analysis',
    introduction: 'Explore the ETH/USD chart and review Ethereum price history using candlesticks, chart intervals, technical indicators and drawing annotations.',
    chartSymbol: 'ETH/USD',
    chartLabel: 'Open ETH/USD chart',
    sections: [
      {
        heading: 'Review Ethereum price history',
        paragraphs: ['Switch chart intervals to compare shorter and longer views of ETH/USD candles. Market data coverage and update timing depend on the source shown in the chart.'],
      },
      {
        heading: 'Study price with indicators',
        paragraphs: ['Add available tools such as RSI, MACD, moving averages, Stochastic or ATR to organize a technical review. Indicators use historical data and do not guarantee future price direction.'],
      },
      {
        heading: 'Use demo trading for practice',
        paragraphs: ['A registered IGROW demo profile starts with $2,000 in virtual funds for simulated practice. Orders are not sent to an exchange and do not represent ownership of Ether.'],
      },
    ],
    faqs: [
      { question: 'Is this an Ethereum exchange?', answer: 'No. This page opens an informational chart and simulated demo workspace; it does not execute real asset trades.' },
      { question: 'Does the chart guarantee real-time ETH/USD quotes?', answer: 'No. Check the source and update timing displayed in the chart; availability can vary by data provider.' },
    ],
    related: [
      { href: '/crypto-charts', label: 'All crypto charts' },
      { href: '/crypto/bitcoin-chart', label: 'Bitcoin chart' },
      { href: '/trading-indicators', label: 'Trading indicators' },
      { href: '/demo-trading', label: 'Demo trading account' },
    ],
  },
};

export function getSeoPage(key: string) {
  return seoPages[key];
}

export function createSeoMetadata(page: SeoPage): Metadata {
  const url = new URL(page.path, siteUrl).toString();
  return {
    title: page.title,
    description: page.description,
    alternates: { canonical: page.path },
    openGraph: {
      title: page.title,
      description: page.description,
      url,
      siteName,
      locale: 'en_IN',
      type: 'website',
    },
    twitter: {
      card: 'summary_large_image',
      title: page.title,
      description: page.description,
    },
  };
}
