'use client';

import { useEffect, useRef, useState } from 'react';
import type { JSX } from 'react';
import Image from 'next/image';
import { Menu, PhoneCall, X } from 'lucide-react';

const NAV_LINKS = [
  { label: 'Voice Studio', href: '#voice-studio' },
  { label: 'Dispatch Lab', href: '#dispatch-lab' },
  { label: 'City Intel', href: '#city-intelligence' },
  { label: 'Ecosystem', href: '#ecosystem' },
] as const;

export function Navbar(): JSX.Element {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const headerRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!menuOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMenuOpen(false);
      }
    };

    const handlePointerDown = (event: MouseEvent | TouchEvent) => {
      if (headerRef.current && !headerRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('touchstart', handlePointerDown);

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('touchstart', handlePointerDown);
    };
  }, [menuOpen]);

  return (
    <header
      ref={headerRef}
      className={`sticky top-0 z-50 transition-all duration-200 ${
        scrolled || menuOpen
          ? 'border-b border-[var(--border)] bg-white/92 shadow-[var(--shadow-xs)] backdrop-blur-md'
          : 'border-b border-transparent bg-[var(--bg)]/85 backdrop-blur-sm'
      }`}
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 md:h-[72px] lg:px-8">
        <a
          href="#top"
          aria-label="Pulses.life Home"
          onClick={() => setMenuOpen(false)}
          className="flex h-11 shrink-0 items-center rounded-xl bg-white px-2.5 py-1 ring-1 ring-[var(--border)] transition hover:ring-[var(--border-strong)] md:h-12"
        >
          <Image
            src="/logo.webp"
            alt="Pulses.life — Multilingual Voice-First Healthcare"
            width={168}
            height={48}
            priority
            className="h-8 w-auto object-contain md:h-9"
          />
        </a>

        <nav aria-label="Primary navigation" className="hidden items-center gap-1 lg:flex">
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="inline-flex min-h-[44px] items-center rounded-full px-3.5 text-sm font-medium text-[var(--ink-secondary)] transition-colors hover:bg-[var(--surface-muted)] hover:text-[var(--ink)]"
            >
              {link.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <a
            href="tel:108"
            aria-label="Call 108 emergency ambulance"
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-[var(--emergency)]/35 bg-[var(--emergency-soft)] px-3.5 text-sm font-semibold text-[var(--emergency-dark)] transition-colors hover:border-[var(--emergency)] hover:bg-[var(--emergency)] hover:text-white"
          >
            <PhoneCall className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="font-mono-num">108</span>
            <span className="hidden sm:inline">SOS</span>
          </a>

          <a
            href="#voice-studio"
            className="hidden min-h-[44px] items-center rounded-full bg-[var(--brand-blue)] px-4 text-sm font-semibold text-white shadow-[var(--shadow-xs)] transition-colors hover:bg-[var(--brand-blue-hover)] sm:inline-flex"
          >
            Try Voice Demo
          </a>

          <button
            type="button"
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={menuOpen}
            aria-controls="mobile-nav-menu"
            onClick={() => setMenuOpen((prev) => !prev)}
            className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--border)] bg-white text-[var(--ink)] transition-colors hover:bg-[var(--surface-muted)] lg:hidden"
          >
            {menuOpen ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {menuOpen && (
        <div
          id="mobile-nav-menu"
          className="border-t border-[var(--border)] bg-white px-4 pb-5 pt-3 shadow-[var(--shadow-md)] lg:hidden"
        >
          <nav aria-label="Mobile navigation" className="flex flex-col gap-1">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={() => setMenuOpen(false)}
                className="flex min-h-[44px] items-center rounded-xl px-3.5 text-base font-medium text-[var(--ink)] transition-colors hover:bg-[var(--surface-muted)]"
              >
                {link.label}
              </a>
            ))}
          </nav>

          <div className="mt-4 flex flex-col gap-2.5 border-t border-[var(--border)] pt-4 sm:flex-row">
            <a
              href="#voice-studio"
              onClick={() => setMenuOpen(false)}
              className="inline-flex min-h-[46px] flex-1 items-center justify-center rounded-full bg-[var(--brand-blue)] px-5 text-sm font-semibold text-white transition-colors hover:bg-[var(--brand-blue-hover)]"
            >
              Try Voice Demo
            </a>
            <a
              href="tel:108"
              onClick={() => setMenuOpen(false)}
              className="inline-flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-full border border-[var(--emergency)]/40 bg-[var(--emergency-soft)] px-5 text-sm font-semibold text-[var(--emergency-dark)] transition-colors hover:bg-[var(--emergency)] hover:text-white"
            >
              <PhoneCall className="h-4 w-4" aria-hidden="true" />
              Call <span className="font-mono-num">108</span> Ambulance
            </a>
          </div>
        </div>
      )}
    </header>
  );
}
