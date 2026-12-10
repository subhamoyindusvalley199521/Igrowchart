import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'IGROW Account',
  robots: { index: false, follow: false },
};

export default function UserLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}
