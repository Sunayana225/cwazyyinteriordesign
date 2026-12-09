'use client';

import React from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';

const ease = [0.22, 0.61, 0.36, 1] as const;

const steps = [
  {
    number: 1,
    title: "Tell us your space",
    description: "Enter room dimensions and basic layout preferences",
    details: "Width, height, depth — we'll work with any closet size"
  },
  {
    number: 2, 
    title: "Tell us your wardrobe",
    description: "Shoes, clothes, bags — everything you need to store",
    details: "From sneakers to evening gowns, we estimate the storage you need"
  },
  {
    number: 3,
    title: "Get your custom layout",
    description: "Instant visual plan with precise measurements",
    details: "Labeled planning drawings to review with your installer"
  }
];

export function HowItWorks() {
  return (
    <div className="max-w-6xl mx-auto px-6">
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.7, ease }}
        className="text-center mb-20"
      >
        <span className="block text-[11px] font-medium uppercase tracking-[0.3em] text-[#c9a87c] mb-5">The process</span>
        <h2 className="font-serif text-4xl md:text-5xl font-light text-[#fafaf9] tracking-[-0.02em] mb-5">
          How it works
        </h2>
        <p className="text-lg text-[#a8a29e] max-w-2xl mx-auto leading-relaxed">
          From chaos to custom in three simple steps
        </p>
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-x-12 gap-y-14">
        {steps.map((step, index) => {
          return (
            <motion.div
              key={step.number}
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: index * 0.1, duration: 0.6, ease }}
              className="border-t border-[rgba(168,162,158,0.12)] pt-6"
            >
              <div className="flex items-baseline gap-4 mb-6">
                <span className="font-serif text-5xl leading-none text-[#c9a87c] font-light">
                  {String(step.number).padStart(2, '0')}
                </span>
                <h3 className="font-serif text-2xl font-light text-[#fafaf9] tracking-[-0.01em]">
                  {step.title}
                </h3>
              </div>
              
              <p className="text-[#a8a29e] leading-relaxed mb-4">
                {step.description}
              </p>
              
              <p className="text-[#78716c] text-[13px] leading-relaxed">
                {step.details}
              </p>
            </motion.div>
          );
        })}
      </div>

      {/* Call to action */}
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ delay: 0.3, duration: 0.6, ease }}
        className="text-center mt-20"
      >
        <p className="text-charcoal-400 text-lg mb-7">
          Ready to see the magic happen?
        </p>
        <Link
          href="/configure"
          className="inline-flex items-center gap-3 bg-charcoal-600 text-white px-9 py-4 text-sm font-medium uppercase tracking-[0.14em] hover:bg-charcoal-500 transition-colors"
        >
          Try the Demo
          <ArrowRight size={16} />
        </Link>
      </motion.div>
    </div>
  );
}
