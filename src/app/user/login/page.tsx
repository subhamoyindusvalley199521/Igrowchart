"use client";

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';

export default function UserLoginPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (typeof window !== 'undefined' && localStorage.getItem('igrow_user_token')) {
      router.replace(localStorage.getItem('igrow_demo_token') === 'true' ? '/trade' : '/user/dashboard');
    }
  }, [router]);

  const handleLogin = async (event: React.FormEvent) => {
    event.preventDefault();
    setLoading(true);

    try {
      const response = await fetch('/api/users/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await response.json();

      if (!response.ok || !data?.success) {
        throw new Error(data?.error || 'Invalid credentials');
      }

      localStorage.setItem('igrow_user_token', data.user.id);
      if (data.user.demo) {
        localStorage.setItem('igrow_demo_token', 'true');
      } else {
        localStorage.removeItem('igrow_demo_token');
      }
      toast({ title: 'Welcome back', description: 'You are now signed in.' });
      router.replace(data.user.demo ? '/trade' : '/user/dashboard');
    } catch (error) {
      toast({ variant: 'destructive', title: 'Login failed', description: error instanceof Error ? error.message : 'Unable to sign in' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#080D1B] flex items-center justify-center px-4 py-10">
      <Card className="w-full max-w-md border-white/10 bg-white/5 text-white">
        <CardHeader>
          <CardTitle className="text-2xl">User Login</CardTitle>
          <CardDescription className="text-white/60">Access your dashboard and learning channels.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleLogin} className="space-y-4">
            <div className="space-y-2">
              <Label>Email</Label>
              <Input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="user@example.com" required />
            </div>
            <div className="space-y-2">
              <Label>Password</Label>
              <Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Enter password" required />
            </div>
            <Button type="submit" disabled={loading} className="w-full bg-primary text-black">
              {loading ? 'Signing in...' : 'Sign In'}
            </Button>
          </form>
          <p className="mt-5 text-center text-sm text-white/55">
            New to IGROW? <Link href="/user/register" className="text-primary hover:underline">Create a demo account</Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
