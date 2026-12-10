import type { Metadata } from 'next';
import DemoTradingWorkspace from '@/components/trade/DemoTradingWorkspace';

export const metadata: Metadata = {
  title: 'Interactive Trading Chart Workspace',
  description: 'Explore market charts, available technical indicators and simulated demo trading in the IGROW chart workspace.',
  alternates: { canonical: '/trade' },
  robots: { index: false, follow: true },
};

export default function TradePage() {
  return <DemoTradingWorkspace />;
}
