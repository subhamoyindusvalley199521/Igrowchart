"use client";

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ExternalLink, LogOut, PlayCircle, ShieldCheck, TrendingUp, ChartNoAxesCombined } from 'lucide-react';

type ChannelLink = { label: string; url: string };
type PackageDetails = {
  name: string;
  price: string;
  duration: string;
  startDate: string;
  renewalDate: string;
  features: string[];
};

type PerformanceSummary = {
  day: string;
  week: string;
  month: string;
  year: string;
};

type UserDetails = {
  id: string;
  name: string;
  email: string;
  subscriptionStatus: 'active' | 'inactive';
  details: string;
  channelLinks: ChannelLink[];
  packageDetails: PackageDetails;
  performanceSummary: PerformanceSummary;
  createdAt: string;
};

export default function UserDashboardPage() {
  const router = useRouter();
  const [user, setUser] = useState<UserDetails | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('igrow_user_token') : null;
    if (!token) {
      router.replace('/user/login');
      return;
    }

    const loadUser = async () => {
      try {
        const response = await fetch('/api/admin/users');
        const data = await response.json();
        if (response.ok && data?.success) {
          const found = data.users.find((item: UserDetails) => item.id === token);
          if (found) {
            setUser(found);
          } else {
            localStorage.removeItem('igrow_user_token');
            router.replace('/user/login');
          }
        }
      } catch (error) {
        console.error('Failed to load user dashboard', error);
      } finally {
        setLoading(false);
      }
    };

    loadUser();
  }, [router]);

  const handleLogout = () => {
    localStorage.removeItem('igrow_user_token');
    router.replace('/user/login');
  };

  if (loading) {
    return <div className="min-h-screen bg-[#080D1B] flex items-center justify-center text-white">Loading dashboard...</div>;
  }

  if (!user) {
    return null;
  }

  return (
    <div className="min-h-screen bg-[#080D1B] text-white">
      <header className="border-b border-white/10 bg-black/20">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-6">
          <div>
            <p className="text-xs uppercase tracking-[0.35em] text-white/40">User Portal</p>
            <h1 className="text-xl font-semibold">{user.name}</h1>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button className="bg-primary text-black hover:bg-primary/90" onClick={() => router.push('/trade')}>
              <ChartNoAxesCombined className="mr-2 h-4 w-4" /> Open demo terminal
            </Button>
            <Button variant="outline" className="border-white/10 bg-white/5 text-white hover:bg-white/10" onClick={() => router.push('/')}>
              Home
            </Button>
            <Button variant="outline" className="border-white/10 bg-white/5 text-white" onClick={handleLogout}>
              <LogOut className="mr-2 h-4 w-4" /> Logout
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <Card className="border-white/10 bg-white/5">
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <CardTitle className="text-2xl">Welcome back</CardTitle>
                <CardDescription className="text-white/60">Your package, performance, and learning channels are listed below.</CardDescription>
              </div>
              <Badge className={user.subscriptionStatus === 'active' ? 'border-emerald-500/20 bg-emerald-500/10 text-emerald-300' : 'border-white/10 bg-white/10 text-white/70'}>
                {user.subscriptionStatus === 'active' ? 'Active Subscription' : 'Inactive Subscription'}
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid gap-4 md:grid-cols-2">
              <div className="rounded-3xl border border-white/10 bg-[#08131F] p-4">
                <p className="text-xs uppercase tracking-[0.28em] text-white/40">Email</p>
                <p className="mt-2 font-semibold">{user.email}</p>
              </div>
              <div className="rounded-3xl border border-white/10 bg-[#08131F] p-4">
                <p className="text-xs uppercase tracking-[0.28em] text-white/40">Account Details</p>
                <p className="mt-2 text-sm text-white/70">{user.details || 'No extra details provided.'}</p>
              </div>
            </div>

            <div className="grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
              <div className="rounded-3xl border border-white/10 bg-[#08131F] p-4">
                <div className="flex items-center gap-2 text-primary">
                  <ShieldCheck className="h-5 w-5" />
                  <h2 className="text-lg font-semibold">Package Overview</h2>
                </div>
                <div className="mt-4 space-y-3">
                  <div className="rounded-2xl border border-white/10 bg-white/5 p-3">
                    <p className="text-[10px] uppercase tracking-[0.3em] text-white/40">Package</p>
                    <p className="mt-1 font-semibold text-white">{user.packageDetails?.name || 'Standard'}</p>
                    <p className="text-sm text-white/70">{user.packageDetails?.price || '₹0'} • {user.packageDetails?.duration || 'N/A'}</p>
                  </div>
                  <div className="rounded-2xl border border-white/10 bg-white/5 p-3">
                    <p className="text-[10px] uppercase tracking-[0.3em] text-white/40">Subscription Dates</p>
                    <p className="mt-1 text-sm text-white/70">Start: {user.packageDetails?.startDate || '—'}</p>
                    <p className="text-sm text-white/70">Renewal: {user.packageDetails?.renewalDate || '—'}</p>
                  </div>
                  {user.packageDetails?.features?.length ? (
                    <div className="rounded-2xl border border-white/10 bg-white/5 p-3">
                      <p className="text-[10px] uppercase tracking-[0.3em] text-white/40">Included Features</p>
                      <ul className="mt-2 space-y-1 text-sm text-white/70">
                        {user.packageDetails.features.map((feature, index) => (
                          <li key={index}>• {feature}</li>
                        ))}
                      </ul>
                    </div>
                  ) : null}
                </div>
              </div>

              <div className="rounded-3xl border border-white/10 bg-[#08131F] p-4">
                <div className="flex items-center gap-2 text-primary">
                  <TrendingUp className="h-5 w-5" />
                  <h2 className="text-lg font-semibold">Performance Summary</h2>
                </div>
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  {[
                    ['day', 'Day'],
                    ['week', 'Week'],
                    ['month', 'Month'],
                    ['year', 'Year'],
                  ].map(([key, label]) => (
                    <div key={key} className="rounded-2xl border border-white/10 bg-white/5 p-3">
                      <p className="text-[10px] uppercase tracking-[0.3em] text-white/40">{label}</p>
                      <p className="mt-1 font-semibold text-white">{user.performanceSummary?.[key as keyof PerformanceSummary] || '+0.00%'}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="rounded-3xl border border-white/10 bg-[#08131F] p-4">
              <div className="flex items-center gap-2 text-primary">
                <PlayCircle className="h-5 w-5" />
                <h2 className="text-lg font-semibold">Learning Channels</h2>
              </div>
              {user.channelLinks.length === 0 ? (
                <p className="mt-4 text-sm text-white/60">No channels have been assigned yet.</p>
              ) : (
                <div className="mt-4 grid gap-3">
                  {user.channelLinks.map((link, index) => (
                    <a key={index} href={link.url} target="_blank" rel="noreferrer" className="flex items-center justify-between rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-white/80 hover:bg-white/10">
                      <span>{link.label}</span>
                      <ExternalLink className="h-4 w-4" />
                    </a>
                  ))}
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
