"use client";

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, UserRound } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';

export default function RegisterPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [formError, setFormError] = useState('');

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setFormError('');
    const formData = new FormData(event.currentTarget);

    try {
      const response = await fetch('/api/users/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(Object.fromEntries(formData.entries())),
      });
      const data = await response.json();

      if (!response.ok || !data?.success || !data.user?.id) {
        throw new Error(data?.error || 'Unable to create your account.');
      }

      localStorage.setItem('igrow_user_token', data.user.id);
      localStorage.setItem('igrow_demo_token', 'true');
      toast({ title: 'Demo account created', description: 'Your simulated account starts with $2,000.' });
      const returnTo = localStorage.getItem('igrow_demo_return_to');
      localStorage.removeItem('igrow_demo_return_to');
      router.replace(returnTo?.startsWith('/trade?') ? returnTo : '/trade');
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unable to create your account.';
      setFormError(message);
      toast({
        variant: 'destructive',
        title: 'Registration failed',
        description: message,
      });
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#080D1B] px-4 py-10 text-white">
      <Card className="w-full max-w-xl border-white/10 bg-white/[0.04] text-white">
        <CardHeader>
          <Link href="/" className="mb-4 inline-flex w-fit items-center gap-2 text-sm text-white/60 hover:text-white">
            <ArrowLeft className="h-4 w-4" /> Back to IGROW
          </Link>
          <div className="mb-2 flex h-11 w-11 items-center justify-center rounded-2xl bg-primary/15 text-primary">
            <UserRound className="h-5 w-5" />
          </div>
          <CardTitle className="text-2xl">Create your demo account</CardTitle>
          <CardDescription className="text-white/60">
            Get a $2,000 virtual balance to practise on simulated crypto and forex markets. No real orders or money.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="name">Full name</Label>
              <Input id="name" name="name" autoComplete="name" maxLength={255} required />
            </div>
            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="address">Address</Label>
              <Input id="address" name="address" autoComplete="street-address" maxLength={1000} required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="contactNumber">Contact number</Label>
              <Input id="contactNumber" name="contactNumber" type="tel" autoComplete="tel" maxLength={40} required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input id="email" name="email" type="email" autoComplete="email" maxLength={254} required />
            </div>
            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="password">Password</Label>
              <Input id="password" name="password" type="password" autoComplete="new-password" minLength={8} maxLength={128} required />
              <p className="text-xs text-white/45">Use at least 8 characters.</p>
            </div>
            {formError && <p role="alert" className="text-sm text-rose-300 sm:col-span-2">{formError}</p>}
            <Button type="submit" disabled={loading} className="mt-1 h-11 bg-primary font-semibold text-black hover:bg-primary/90 sm:col-span-2">
              {loading ? 'Creating account…' : 'Create account & open demo'}
            </Button>
          </form>
          <p className="mt-5 text-center text-sm text-white/55">
            Already registered? <Link href="/user/login" className="text-primary hover:underline">Sign in</Link>
          </p>
        </CardContent>
      </Card>
    </main>
  );
}
