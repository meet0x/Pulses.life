'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { Menu, Phone, X } from 'lucide-react';

const NAV_LINKS = [
  { label: 'Cockpit', href: '#cockpit' },
  { label: 'Manifesto', href: '#manifesto' },
  { label: 'WhatsApp', href: '#whatsapp' },
  { label: 'System', href: '#system' },
];

interface TopBarProps {
  onOpenPalette: () => void;
}

export function TopBar({ onOpenPalette }: TopBarProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setMenuOpen(false);
      menuButtonRef.current?.focus();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [menuOpen]);

  return (
    <header className="sticky top-0 z-50 border-b border-[var(--obs-line)] bg-[#fffaf0]/92 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-[1320px] items-center justify-between gap-4 px-4 sm:px-6 md:grid md:grid-cols-[1fr_auto_1fr] lg:px-8">
        <a
          href="#top"
          aria-label="Pulses.life home"
          className="inline-flex min-h-[44px] items-center justify-self-start rounded-xl bg-white px-2.5 py-1 ring-1 ring-[var(--obs-line)] transition-colors hover:ring-[var(--obs-line-strong)]"
        >
          <Image
            src="/logo.webp"
            alt="Pulses.life — Multilingual Voice-First Healthcare"
            width={140}
            height={40}
            priority
            className="h-8 w-auto object-contain"
          />
        </a>

        <nav aria-label="Primary" className="hidden items-center gap-1 md:flex">
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="inline-flex h-11 items-center rounded-full px-3.5 text-sm font-semibold text-[#374151] transition-colors duration-150 hover:bg-[#f6efe2] hover:text-[#111827]"
            >
              {link.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-2 justify-self-end">
          <button
            type="button"
            aria-label="Open quick actions"
            onClick={onOpenPalette}
            className="font-mono-num hidden h-9 items-center rounded-full border border-[var(--obs-line-strong)] bg-white px-3 text-xs font-semibold text-[#374151] transition-colors duration-150 hover:border-[#111827] hover:text-[#111827] md:inline-flex"
          >
            ⌘K
          </button>
          <a
            href="tel:108"
            aria-label="Call 108 emergency ambulance"
            className="inline-flex h-11 items-center gap-1.5 rounded-full bg-[#be123c] px-4 text-sm font-bold text-white transition-colors duration-150 hover:bg-[#9f1239] md:h-9"
          >
            <Phone className="h-3.5 w-3.5" aria-hidden="true" />
            108 SOS
          </a>
          <button
            ref={menuButtonRef}
            type="button"
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={menuOpen}
            aria-controls="topbar-mobile-menu"
            onClick={() => setMenuOpen((open) => !open)}
            className="-mr-1 inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--obs-line)] bg-white text-[#111827] md:hidden"
          >
            {menuOpen ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      <nav
        id="topbar-mobile-menu"
        aria-label="Mobile"
        hidden={!menuOpen}
        className="absolute inset-x-0 top-full border-b border-[var(--obs-line)] bg-[#fffaf0] px-4 pb-3 shadow-md md:hidden"
      >
        {NAV_LINKS.map((link) => (
          <a
            key={link.href}
            href={link.href}
            onClick={() => setMenuOpen(false)}
            className="font-display flex min-h-[48px] items-center border-b border-[var(--obs-line)] text-lg font-bold tracking-[-0.02em] text-[#111827]"
          >
            {link.label}
          </a>
        ))}
        <button
          type="button"
          onClick={() => {
            setMenuOpen(false);
            onOpenPalette();
          }}
          className="flex min-h-[48px] w-full items-center text-left text-sm font-semibold text-[#4b5563]"
        >
          Quick actions (⌘K)
        </button>
      </nav>
    </header>
  );
}
