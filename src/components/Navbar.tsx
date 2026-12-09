'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { Menu, X } from 'lucide-react';

const navLinks = [
  { href: '/', label: 'Home' },
  { href: '/configure', label: 'Configure' },
  { href: '/gallery', label: 'Gallery' },
  { href: '/about', label: 'About' },
];

export default function Navbar() {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Close mobile menu on route change
  useEffect(() => { setMobileOpen(false); }, [pathname]);

  const isHome = pathname === '/';
  const solid = scrolled || !isHome;

  return (
    <header
      className={`atelier-navigation fixed top-0 left-0 right-0 z-50 transition-all duration-500 ${
        solid ? 'bg-[#0c0a09]/90 backdrop-blur-md border-b border-[rgba(168,162,158,0.1)]' : 'bg-transparent border-b border-transparent'
      }`}
    >
      <nav className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
        {/* Wordmark */}
        <Link href="/" className="group flex items-baseline gap-3">
          <span className="font-serif text-[1.75rem] font-light tracking-[-0.02em] text-[#fafaf9]">
            Alvéo
          </span>
          <span className="text-[10px] font-medium tracking-[0.28em] uppercase text-[#a8a29e] hidden sm:block">
            The Atelier
          </span>
        </Link>

        {/* Desktop links */}
        <ul className="hidden md:flex items-center gap-10">
          {navLinks.map(({ href, label }) => {
            const active = pathname === href;
            return (
              <li key={href}>
                <Link
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={`relative text-[11px] font-medium uppercase tracking-[0.22em] transition-colors duration-300 ${
                    active
                      ? 'text-[#fafaf9]'
                      : 'text-[#a8a29e] hover:text-[#c9a87c]'
                  }`}
                >
                  {label}
                  {active && (
                    <motion.span
                      layoutId="nav-underline"
                      className="absolute -bottom-2 left-0 right-0 h-px bg-[#c9a87c]"
                    />
                  )}
                </Link>
              </li>
            );
          })}
        </ul>

        {/* Desktop CTA */}
        <Link
          href="/configure"
          className="hidden md:inline-flex items-center bg-[#c9a87c] text-[#0c0a09] text-[11px] font-medium uppercase tracking-[0.18em] px-6 py-3 hover:bg-[#d4b896] transition-all duration-300"
        >
          Start Designing
        </Link>

        {/* Mobile hamburger */}
        <button
          aria-label="Toggle menu" aria-expanded={mobileOpen} aria-controls="mobile-navigation"
          onClick={() => setMobileOpen((v) => !v)}
          className="md:hidden p-2 text-[#fafaf9] hover:bg-[rgba(168,162,158,0.1)] transition-colors"
        >
          {mobileOpen ? <X size={22} /> : <Menu size={22} />}
        </button>
      </nav>

      {/* Mobile drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            id="mobile-navigation" onKeyDown={e => { if (e.key === 'Escape') { setMobileOpen(false); document.querySelector<HTMLButtonElement>('[aria-controls="mobile-navigation"]')?.focus(); } }} className="md:hidden bg-[#0c0a09]/95 backdrop-blur-md border-b border-[rgba(168,162,158,0.1)] px-6 pb-6 pt-1"
          >
            {navLinks.map(({ href, label }) => (
              <Link
                key={href}
                href={href}
                className={`block py-4 text-sm font-medium uppercase tracking-[0.18em] border-b border-[rgba(168,162,158,0.1)] last:border-0 transition-colors duration-300 ${
                  pathname === href
                    ? 'text-[#fafaf9]'
                    : 'text-[#a8a29e] hover:text-[#c9a87c]'
                }`}
              >
                {label}
              </Link>
            ))}
            <Link
              href="/configure"
              className="block mt-5 text-center bg-[#c9a87c] text-[#0c0a09] text-[11px] font-medium uppercase tracking-[0.18em] px-5 py-4 hover:bg-[#d4b896] transition-all duration-300"
            >
              Start Designing
            </Link>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
