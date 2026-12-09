'use client';

import Link from 'next/link';
import { UserTypeSelector } from '@/components/UserTypeSelector';
import { HowItWorks } from '@/components/HowItWorks';
import { InspirationGallery, WhyUs } from '@/components/LandingSections';
import { AnimatedClosetHero, ArchitecturalGrid } from '@/components/AnimatedClosetHero';
import { VignetteShowcase } from '@/components/VignetteShowcase';
import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';

// Entrance easing. Choreography runs eyebrow → headline → subline → actions and
// settles inside ~1.4s, so the first screen is still by the time it is read.
const ease = [0.22, 1, 0.36, 1] as const;

export default function HomePage() {
  return (
    <main id="main-content" className="luxury-home min-h-screen bg-[#0c0a09]">

      {/* ── Hero ─────────────────────────────────────────────── */}
      <section className="relative min-h-svh bg-[#0c0a09] flex flex-col items-center justify-center pt-36 pb-16">
        <div className="absolute inset-0 opacity-[0.03]" style={{backgroundImage:'radial-gradient(circle at 50% 50%, #c9a87c 1px, transparent 1px)',backgroundSize:'40px 40px'}} />
        <div className="relative z-10 max-w-5xl mx-auto px-6 text-center">
          <motion.p
            initial={{ opacity: 0, y: 22 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, ease }}
            className="text-[10px] font-semibold uppercase tracking-[0.32em] text-[#c9a87c] mb-9"
          >
            Bespoke Closet Architecture
          </motion.p>

          <motion.h1
            initial={{ opacity: 0, y: 28 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, delay: 0.1, ease }}
            className="font-serif text-[clamp(2.75rem,6.5vw,5.75rem)] font-light text-[#fafaf9] leading-[1.03] tracking-[-0.04em] mb-9 text-balance"
          >
            Design the closet<br />
            <span className="text-[#a8a29e]">you&apos;ve always imagined</span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.24, ease }}
            className="text-lg md:text-xl text-[#a8a29e] max-w-xl mx-auto font-light leading-relaxed mb-11 text-pretty"
          >
            Tell us your space and wardrobe — we generate a precision layout, instantly.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 22 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.36, ease }}
            className="flex flex-col sm:flex-row items-center justify-center gap-6"
          >
            <Link
              href="/configure"
              className="inline-flex items-center gap-3 bg-[#c9a87c] text-[#0c0a09] px-9 py-4 text-xs font-medium uppercase tracking-[0.14em] hover:bg-[#d4b896] transition-all duration-300"
            >
              Start Designing
              <ArrowRight size={16} />
            </Link>
            <Link
              href="/gallery"
              className="inline-flex items-center gap-2 text-[#a8a29e] hover:text-[#c9a87c] text-xs font-medium uppercase tracking-[0.14em] border-b border-[rgba(168,162,158,0.3)] hover:border-[#c9a87c] pb-1 transition-all duration-300"
            >
              Browse gallery
            </Link>
          </motion.div>

          <motion.ul
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.48, ease }}
            className="mt-11 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-[10px] uppercase tracking-[0.2em] text-[#a8a29e]"
          >
            <li>Free to use</li>
            <li aria-hidden className="h-3 w-px bg-[rgba(168,162,158,0.2)]" />
            <li>No account needed</li>
            <li aria-hidden className="h-3 w-px bg-[rgba(168,162,158,0.2)]" />
            <li>Results in under 5 minutes</li>
          </motion.ul>

          <motion.p
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.58, ease }}
            className="mt-10 font-serif text-2xl text-[#c9a87c] italic font-light"
          >
            Carved for you.
          </motion.p>
        </div>
      </section>

      {/* ── Live Drawing Demo ────────────────────────────────── */}
      <section className="py-32 bg-[#0c0a09] relative overflow-hidden border-t border-[rgba(168,162,158,0.08)]">
        <div className="max-w-6xl mx-auto px-6 relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.7, ease }}
            className="text-center mb-14"
          >
            <span className="block text-[11px] font-medium uppercase tracking-[0.3em] text-[#c9a87c] mb-5">
              Personalized planning
            </span>
            <h2 className="font-serif text-4xl md:text-5xl font-light text-[#fafaf9] tracking-[-0.02em] mb-5">
              See your closet come to life
            </h2>
            <p className="text-lg text-[#a8a29e] max-w-xl mx-auto leading-relaxed">
              Watch as we draw your custom elevation — every rod, shelf, and drawer placed with clear dimensions.
            </p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.8, delay: 0.15, ease }}
            className="bg-[#1c1917] p-8 md:p-14 border border-[rgba(168,162,158,0.1)]"
          >
            <AnimatedClosetHero />
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6, delay: 0.3, ease }}
            className="text-center mt-12"
          >
            <Link
              href="/configure"
              className="inline-flex items-center gap-3 bg-[#c9a87c] text-[#0c0a09] px-9 py-4 text-xs font-medium uppercase tracking-[0.14em] hover:bg-[#d4b896] transition-all duration-300"
            >
              Design Your Own
              <ArrowRight size={16} />
            </Link>
          </motion.div>
        </div>
      </section>

      <VignetteShowcase />

      {/* ── Who Are You ──────────────────────────────────────── */}
      <section id="user-type" className="py-32 bg-[#0c0a09] border-t border-[rgba(168,162,158,0.08)]">
        <div className="max-w-6xl mx-auto px-6">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.7, ease }}
            className="text-center mb-16"
          >
            <span className="block text-[11px] font-medium uppercase tracking-[0.3em] text-[#c9a87c]">Personalised for you</span>
            <h2 className="font-serif text-4xl md:text-5xl font-light text-[#fafaf9] tracking-[-0.02em] mt-5 mb-5">Who are you designing for?</h2>
            <p className="text-lg text-[#a8a29e] max-w-xl mx-auto leading-relaxed">
              Your path shapes how we ask the questions — and how we build the layout.
            </p>
          </motion.div>
          <UserTypeSelector />
        </div>
      </section>

      {/* ── How It Works ─────────────────────────────────────── */}
      <section className="py-32 bg-[#1c1917] border-t border-[rgba(168,162,158,0.08)]">
        <HowItWorks />
      </section>

      {/* ── Inspiration Gallery ──────────────────────────────── */}
      <section className="py-32 bg-[#0c0a09] border-t border-[rgba(168,162,158,0.08)]">
        <InspirationGallery />
      </section>

      {/* ── Why Alvéo ────────────────────────────────────────── */}
      <section className="py-32 bg-[#1c1917] border-t border-[rgba(168,162,158,0.08)]">
        <WhyUs />
      </section>

      {/* ── CTA Footer ───────────────────────────────────────── */}
      <section className="py-36 bg-[#0c0a09] border-t border-[rgba(168,162,158,0.08)]">
        <div className="max-w-3xl mx-auto px-6 text-center">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.7, ease }}
          >
            <p className="text-[11px] font-medium uppercase tracking-[0.3em] text-[#c9a87c] mb-7">Ready to start?</p>
            <h2 className="font-serif text-4xl md:text-5xl font-light text-[#fafaf9] mb-7 leading-[1.1] tracking-[-0.02em]">
              Your dream closet is<br />5 minutes away
            </h2>
            <p className="text-[#a8a29e] text-lg mb-11 max-w-md mx-auto leading-relaxed">
              No sign-up, no paywall — just a layout built around your life.
            </p>
            <Link
              href="/configure"
              className="inline-flex items-center gap-3 bg-[#c9a87c] text-[#0c0a09] px-10 py-4 text-xs font-medium uppercase tracking-[0.14em] hover:bg-[#d4b896] transition-all duration-300"
            >
              Start for free
              <ArrowRight size={16} />
            </Link>
          </motion.div>
        </div>
      </section>

    </main>
  );
}
