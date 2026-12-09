'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';

const ease = [0.22, 0.61, 0.36, 1] as const;

const fadeUp = {
  hidden: { opacity: 0, y: 16 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { delay: i * 0.08, duration: 0.6, ease },
  }),
};

// ─── Inspiration Gallery ────────────────────────────────────────────────────
const galleryItems = [
  { label: 'Minimal', palette: ['#F5F0EB', '#DDD5C8', '#2C2C2C'], desc: 'Clean lines, white oak, nothing unnecessary.' },
  { label: 'Glam',    palette: ['#F8F0E8', '#C9A96E', '#1A1A1A'], desc: 'Velvet drawers, brass rail, mirror panels.' },
  { label: 'Small Space', palette: ['#EFF0F2', '#B0B8C1', '#3A3A3A'], desc: 'Every centimetre earning its keep.' },
  { label: 'Luxury', palette: ['#F0EBE3', '#8B6F47', '#1C1C1C'], desc: 'Dark walnut, island seating, full-height shelving.' },
  { label: 'Modern', palette: ['#EBEBED', '#9899A6', '#2A2A2E'], desc: 'Flat-front drawers, integrated LED, lacquer finish.' },
  { label: 'Rustic',  palette: ['#EDE8E0', '#A0896A', '#3C3028'], desc: 'Reclaimed pine, wrought-iron brackets, woven baskets.' },
];

export function InspirationGallery() {
  return (
    <div className="max-w-6xl mx-auto px-6">
      <motion.div
        initial="hidden" whileInView="visible" viewport={{ once: true, amount: 0.15 }}
        custom={0} variants={fadeUp}
        className="text-center mb-20"
      >
        <span className="block text-[11px] font-medium uppercase tracking-[0.3em] text-[#c9a87c]">Styles</span>
        <h2 className="font-serif text-4xl md:text-5xl font-light text-[#fafaf9] tracking-[-0.02em] mt-5 mb-5">Find your aesthetic</h2>
        <p className="text-lg text-[#a8a29e] max-w-xl mx-auto leading-relaxed">
          Six distinct moods — each one a starting point, not a constraint.
        </p>
      </motion.div>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-px bg-[rgba(168,162,158,0.1)] border border-[rgba(168,162,158,0.1)]">
        {galleryItems.map(({ label, palette, desc }, i) => (
          <motion.article
            key={label}
            initial="hidden" whileInView="visible" viewport={{ once: true, amount: 0.1 }}
            custom={i} variants={fadeUp}
            className="group flex flex-col bg-[#1c1917] hover:bg-[#292524] transition-colors duration-500"
          >
            {/* Colour palette preview */}
            <div className="flex h-24" aria-hidden>
              {palette.map((c, j) => (
                <div key={j} className="flex-1" style={{ backgroundColor: c }} />
              ))}
            </div>

            <div className="flex flex-1 flex-col p-6">
              <h3 className="font-serif text-xl font-light text-[#fafaf9] mb-2 tracking-[-0.01em]">{label}</h3>
              <p className="text-sm text-[#a8a29e] leading-relaxed">{desc}</p>
              <Link
                href="/gallery"
                className="mt-6 inline-flex items-center gap-2 self-start text-[11px] font-medium uppercase tracking-[0.18em] text-[#a8a29e] border-b border-[rgba(168,162,158,0.2)] group-hover:border-[#c9a87c] group-hover:text-[#c9a87c] pb-1 transition-all duration-300"
              >
                See full gallery <ArrowRight size={14} />
              </Link>
            </div>
          </motion.article>
        ))}
      </div>
    </div>
  );
}

// ─── Why Alvéo ──────────────────────────────────────────────────────────────
const features = [
  {
    number: '01',
    title: 'Precision-calculated',
    description:
      'Every shelf height, rod position and drawer stack is derived from your actual wardrobe count — not a generic template.',
  },
  {
    number: '02',
    title: 'Detailed planning drawings',
    description:
      'Review labeled elevations and capacity estimates. Print them to discuss your plan, then verify measurements and installation details with your builder.',
  },
  {
    number: '03',
    title: 'Instant & free',
    description:
      'No account, no waiting, no sales call. Complete the guided steps and your layout is ready to download in under 5 minutes.',
  },
];

export function WhyUs() {
  return (
    <div className="max-w-6xl mx-auto px-6">
      <motion.div
        initial="hidden" whileInView="visible" viewport={{ once: true, amount: 0.15 }}
        custom={0} variants={fadeUp}
        className="text-center mb-20"
      >
        <span className="block text-[11px] font-medium uppercase tracking-[0.3em] text-[#c9a87c]">Why Alvéo</span>
        <h2 className="font-serif text-4xl md:text-5xl font-light text-[#fafaf9] tracking-[-0.02em] mt-5">Built different, by design</h2>
      </motion.div>

      <div className="grid md:grid-cols-3 gap-x-16 gap-y-12">
        {features.map(({ number, title, description }, i) => (
          <motion.div
            key={number}
            initial="hidden" whileInView="visible" viewport={{ once: true, amount: 0.1 }}
            custom={i + 1} variants={fadeUp}
            className="border-t border-[rgba(168,162,158,0.12)] pt-6"
          >
            <p className="font-serif text-4xl text-[#c9a87c] mb-5 leading-none font-light">{number}</p>
            <h3 className="font-serif text-xl font-light text-[#fafaf9] mb-3 tracking-[-0.01em]">{title}</h3>
            <p className="text-[#a8a29e] leading-relaxed text-sm">{description}</p>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
