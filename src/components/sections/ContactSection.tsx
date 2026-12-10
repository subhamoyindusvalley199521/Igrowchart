"use client";

import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { safeJson } from '@/lib/utils';
import { Mail, Phone, MapPin, Building2 } from 'lucide-react';

type ContactContent = {
  contacts?: {
    main?: {
      address?: string;
      phone?: string;
      email?: string;
    };
    branches?: Array<{ label?: string; address?: string; phone?: string; email?: string }>;
  };
};

export default function ContactSection() {
  const [data, setData] = useState<ContactContent>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadContact = async () => {
      try {
        const response = await fetch('/api/content', { cache: 'no-store' });
        const json = await safeJson(response);
        if (response.ok && json?.success && json.content) {
          setData(json.content);
        }
      } catch (error) {
        console.error('Contact section load failed', error);
      } finally {
        setLoading(false);
      }
    };

    loadContact();
  }, []);

  const mainContact = data.contacts?.main || {
    address: 'Flat 11, B.A. Road, Kolkata, West Bengal, India',
    phone: '+91 62900 50426',
    email: 'igrow201@gmail.com',
  };

  const branches = data.contacts?.branches || [
    {
      label: 'Main Office',
      address: 'Flat 11, B.A. Road, Kolkata, West Bengal, India',
      phone: '+91 62900 50426',
      email: 'igrow201@gmail.com',
    },
  ];

  return (
    <section className="container mx-auto px-6 py-16">
      <div className="max-w-3xl mx-auto text-center mb-12">
        <p className="text-sm uppercase tracking-[0.35em] text-primary font-semibold mb-4">Contact iGrow Learning Society</p>
        <h2 className="text-3xl sm:text-4xl md:text-5xl font-headline font-bold text-white">Reach our team and branch network</h2>
        <p className="mt-4 text-white/60 text-base md:text-lg leading-relaxed">
          Get support for course enrollment, branch access, and learning programs. Update contact details directly from the admin dashboard.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="bg-white/5 border border-white/10 p-6 rounded-[32px] shadow-xl shadow-black/20">
          <CardHeader className="p-0 mb-4">
            <div className="inline-flex items-center justify-center w-12 h-12 rounded-3xl bg-primary/10 text-primary">
              <MapPin className="w-6 h-6" />
            </div>
          </CardHeader>
          <CardTitle className="text-xl font-bold text-white mb-2">Office Address</CardTitle>
          <CardContent className="p-0 text-white/70 leading-relaxed">
            {mainContact.address}
          </CardContent>
        </Card>

        <Card className="bg-white/5 border border-white/10 p-6 rounded-[32px] shadow-xl shadow-black/20">
          <CardHeader className="p-0 mb-4">
            <div className="inline-flex items-center justify-center w-12 h-12 rounded-3xl bg-primary/10 text-primary">
              <Phone className="w-6 h-6" />
            </div>
          </CardHeader>
          <CardTitle className="text-xl font-bold text-white mb-2">Contact Number</CardTitle>
          <CardContent className="p-0 text-white/70 leading-relaxed">
            <a href={`tel:${mainContact.phone}`} className="hover:text-white transition-colors">
              {mainContact.phone}
            </a>
          </CardContent>
        </Card>

        <Card className="bg-white/5 border border-white/10 p-6 rounded-[32px] shadow-xl shadow-black/20">
          <CardHeader className="p-0 mb-4">
            <div className="inline-flex items-center justify-center w-12 h-12 rounded-3xl bg-primary/10 text-primary">
              <Mail className="w-6 h-6" />
            </div>
          </CardHeader>
          <CardTitle className="text-xl font-bold text-white mb-2">Email Support</CardTitle>
          <CardContent className="p-0 text-white/70 leading-relaxed">
            <a href={`mailto:${mainContact.email}`} className="hover:text-white transition-colors">
              {mainContact.email}
            </a>
          </CardContent>
        </Card>
      </div>

      <div className="mt-12 space-y-6">
        <div className="flex items-center gap-3 text-white/50">
          <Building2 className="w-5 h-5 text-primary" />
          <span className="text-sm uppercase tracking-[0.3em] font-semibold">Branch Locations</span>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          {branches.map((branch, index) => (
            <Card key={index} className="bg-white/5 border border-white/10 p-6 rounded-[32px] shadow-xl shadow-black/20">
              <CardHeader className="p-0 mb-4">
                <div className="inline-flex items-center gap-3 text-white">
                  <span className="text-lg font-semibold">{branch.label || `Branch ${index + 1}`}</span>
                </div>
              </CardHeader>
              <CardContent className="p-0 text-white/70 leading-relaxed space-y-3">
                {branch.address && <p>{branch.address}</p>}
                {branch.phone && (
                  <p>
                    <span className="font-semibold text-white">Phone:</span>{' '}
                    <a href={`tel:${branch.phone}`} className="hover:text-white transition-colors">{branch.phone}</a>
                  </p>
                )}
                {branch.email && (
                  <p>
                    <span className="font-semibold text-white">Email:</span>{' '}
                    <a href={`mailto:${branch.email}`} className="hover:text-white transition-colors">{branch.email}</a>
                  </p>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
}
