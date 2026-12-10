
"use client";

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import { ArrowRight } from 'lucide-react';
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { safeJson } from '@/lib/utils';

export default function Hero() {
  const router = useRouter();
  const [data, setData] = useState({
    title: "FOREX & CRYPTO CHARTS, ANALYSIS & DEMO TRADING",
    description: "Explore interactive market charts, technical analysis tools, trading education, and simulated practice with a $2,000 virtual demo balance.",
    imageUrl: "/Group 2.png",
    popupTitle: "iGrow Learning Institute Offers",
    popupDescription: "Discover special programs, mentorship access, and exclusive training offers tailored for ambitious traders and learners.",
    popupImageUrl: "/Your crypto journey starts here (1).png",
    popupHighlights: "• Free strategy coaching for early enrollees\n• Monthly market intelligence sessions\n• Direct signal access and trade reviews\n• Mobile-ready learning community",
    popupHowItWorks: "Join the institute, access the trading dashboard, and receive curated education with real-world signal guidance, all optimized for desktop and mobile users."
  });

  useEffect(() => {
    const fetchHero = async () => {
      try {
        const response = await fetch('/api/content', { cache: 'no-store' });
        const data = await safeJson(response);
        if (response.ok && data?.success && data.content?.hero) {
          setData(data.content.hero);
        } else if (!response.ok) {
          console.warn('Hero content fetch failed', response.status, data);
        }
      } catch (error) {
        console.error('Error fetching hero content:', error);
      }
    };
    fetchHero();
  }, []);

  const [isOfferOpen, setIsOfferOpen] = useState(true);

  const popupHighlights = (data.popupHighlights || "• Free strategy coaching for early enrollees\n• Monthly market intelligence sessions\n• Direct signal access and trade reviews\n• Mobile-ready learning community").split('\n').filter(Boolean);
  const popupHowItWorks = data.popupHowItWorks || "Join the institute, access the trading dashboard, and receive curated education with real-world signal guidance, all optimized for desktop and mobile users.";

  return (
    <section 
      className="relative w-full m-0 p-0 overflow-visible min-h-[90vh] flex flex-col"
      style={{ 
        backgroundImage: 'url(/Group\ 2.png)',
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundAttachment: 'fixed'
      }}
    >
      {/* Gradient overlay */}
      <div 
        className="absolute inset-0 z-0" 
        style={{ background: 'linear-gradient(to bottom, #080D1B 0%, #273D5D 30%, #A3B3CA 70%, #EFEFEF 100%)' }}
      />
      
      <div className="relative z-10 w-full flex-1 flex flex-col items-center justify-center pt-24 md:pt-18 pb-0">
        <div className="container mx-auto px-6 text-center">
          <div className="max-w-[95rem] mx-auto space-y- md:space-y-04">
            <h1 className="text-4xl sm:text-6xl md:text-7xl lg:text-8xl font-headline font-bold leading-[1.2] tracking-normal text-white">
              {data.title.split('<br />').map((line, i) => (
                <span key={i} className="block">{line}</span>
              ))}
            </h1>
            <p className="text-base sm:text-lg md:text-xl lg:text-2xl text-white/60 font-medium max-w-4xl mx-auto leading-[1.4] px-4">
              {data.description}
            </p>
            <div className="flex flex-col items-center justify-center gap-4 pt-2 md:pt-4">
              <div className="flex flex-col sm:flex-row items-center gap-4">
                <Button size="lg" className="h-16 md:h-20 px-10 md:px-16 text-lg md:text-2xl font-bold rounded-full bg-primary text-black hover:bg-primary/90 transition-all shadow-2xl shadow-primary/40 active:scale-95" onClick={() => router.push('/user/register')}>
                  Get Started
                  <ArrowRight className="ml-4 w-6 h-6 md:w-8 md:h-8" />
                </Button>
                <Button size="lg" variant="outline" className="h-16 md:h-20 px-10 md:px-16 text-lg md:text-2xl rounded-full border border-white/15 bg-white/10 text-white hover:bg-white/15 transition-all shadow-2xl shadow-black/20" onClick={() => router.push('/user/login')}>
                  User Login
                </Button>
                <Dialog open={isOfferOpen} onOpenChange={setIsOfferOpen}>
                  <DialogTrigger asChild>
                    <Button variant="secondary" size="lg" className="h-16 md:h-20 px-10 md:px-16 text-lg md:text-2xl rounded-full border border-white/15 bg-white/10 text-white hover:bg-white/15 transition-all shadow-2xl shadow-black/20">
                      View Offer
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="w-full max-w-[min(92vw,900px)] sm:max-w-[min(82vw,920px)] md:max-w-[min(80vw,1080px)] max-h-[88vh] overflow-y-auto rounded-[28px] border border-white/10 bg-[#07111F]/95 p-0 text-white shadow-[0_25px_95px_rgba(0,0,0,0.55)] backdrop-blur-xl">
                    <div className="relative overflow-hidden">
                      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,_rgba(56,189,248,0.24),_transparent_42%),radial-gradient(circle_at_bottom_right,_rgba(168,85,247,0.18),_transparent_36%)]" />
                      <div className="relative p-4 sm:p-5 lg:p-7">
                        <DialogHeader className="text-center sm:text-left">
                          <div className="mb-3 inline-flex items-center self-center rounded-full border border-sky-400/20 bg-sky-500/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.32em] text-sky-200 sm:self-start">
                            <span className="mr-2 h-2 w-2 rounded-full bg-sky-300" />
                            Exclusive learning offer
                          </div>
                          <DialogTitle className="text-2xl font-headline font-bold tracking-tight sm:text-3xl">
                            {data.popupTitle || "iGrow Learning Institute Offers"}
                          </DialogTitle>
                          <DialogDescription className="mt-2 text-sm leading-6 text-slate-300 sm:text-base">
                            {data.popupDescription || "Discover special programs, mentorship access, and exclusive training offers tailored for ambitious traders and learners."}
                          </DialogDescription>
                        </DialogHeader>

                        <div className="mt-5 grid gap-4 grid-cols-1 lg:grid-cols-[0.95fr_1.05fr]">
                          <div className="order-2 space-y-3 lg:order-1">
                            <div className="rounded-[22px] border border-white/10 bg-black/20 p-4 shadow-sm shadow-black/20 backdrop-blur-sm sm:p-5">
                              <div className="mb-3 flex items-center gap-2 text-[11px] uppercase tracking-[0.28em] text-primary sm:text-xs">
                                <span className="inline-flex h-2 w-2 rounded-full bg-sky-300" />
                                Offer highlights
                              </div>
                              <div className="space-y-3">
                                {popupHighlights.map((item, index) => (
                                  <div key={`${item}-${index}`} className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-slate-100 shadow-sm shadow-black/10">
                                    {item.replace(/^[•-]\s*/, '')}
                                  </div>
                                ))}
                              </div>
                            </div>

                            <div className="rounded-[22px] border border-white/10 bg-white/5 p-4 shadow-sm shadow-black/20 sm:p-5">
                              <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-primary sm:text-xs">
                                How it works
                              </p>
                              <p className="mt-3 text-sm leading-7 text-slate-200">
                                {popupHowItWorks}
                              </p>
                            </div>
                          </div>

                          <div className="order-1 lg:order-2">
                            <div className="group relative overflow-hidden rounded-[28px] border border-white/10 bg-slate-950/90 shadow-xl shadow-black/40">
                              <div className="relative h-[200px] sm:h-[260px] lg:h-[420px]">
                                <Image
                                  src={data.popupImageUrl || "/Your crypto journey starts here (1).png"}
                                  alt="iGrow Learning Institute offer"
                                  fill
                                  className="object-cover transition-transform duration-500 group-hover:scale-105"
                                  quality={90}
                                />
                                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-transparent" />
                                <div className="absolute bottom-0 left-0 right-0 p-3 sm:p-4">
                                  <div className="inline-flex rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[11px] uppercase tracking-[0.28em] text-white/80 backdrop-blur-md">
                                    Premium learning bundle
                                  </div>
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>

                        <DialogFooter className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                          <p className="text-center text-xs text-slate-400 sm:text-left">
                            Designed for desktop, tablet, and mobile.
                          </p>
                          <DialogClose asChild>
                            <Button variant="secondary" size="default" className="w-full rounded-full border border-white/10 bg-white/10 px-5 py-2.5 text-sm text-white transition-all hover:bg-white/15 sm:w-auto">
                              Close
                            </Button>
                          </DialogClose>
                        </DialogFooter>
                      </div>
                    </div>
                  </DialogContent>
                </Dialog>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="w-full px-0 mx-0 mt-0 pb-0">
        <div className="relative w-full overflow-hidden">
          <Image
            src={data.imageUrl}
            alt="OrngFinance Dashboard"
            width={2560}
            height={1080}
            className="w-full h-auto block opacity-95"
            priority
            quality={100}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#080D1B] via-transparent to-transparent opacity-80 pointer-events-none" />
        </div>
        
        {/* Gradient transition image */}
        <div className="relative w-full overflow-hidden">
          <Image
            src="/Gradient.png"
            alt="Gradient Transition"
            width={2560}
            height={400}
            className="w-full h-auto block"
            quality={100}
          />
        </div>
      </div>
    </section>
  );
}
