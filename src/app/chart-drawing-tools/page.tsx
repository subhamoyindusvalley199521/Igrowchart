import SeoLandingPage from '@/components/seo/SeoLandingPage';
import { createSeoMetadata, getSeoPage } from '@/lib/seo';

const page = getSeoPage('chart-drawing-tools')!;

export const metadata = createSeoMetadata(page);

export default function ChartDrawingToolsPage() {
  return <SeoLandingPage page={page} />;
}
