// components/ui/LanguageSwitcher.tsx
//
// Seletor de idioma da barra superior: botão com a bandeira atual que abre uma
// lista (PT - BR, ENG, FR) com bandeiras pequenas. As bandeiras são SVG porque
// o Windows não desenha emojis de bandeira.

'use client';

import { Check } from 'lucide-react';
import type { ReactElement } from 'react';
import { useLocale } from '@/hooks/useLocale';
import { LOCALES, type Locale } from '@/lib/locale';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/DropdownMenu';

const FLAG_W = 20;
const FLAG_H = 14;

function Svg({ children }: { children: React.ReactNode }) {
  return (
    <svg
      width={FLAG_W}
      height={FLAG_H}
      viewBox="0 0 20 14"
      aria-hidden="true"
      style={{ borderRadius: 2, flexShrink: 0, boxShadow: '0 0 0 1px rgba(0,0,0,.15)' }}
    >
      {children}
    </svg>
  );
}

function FlagPT() {
  return (
    <Svg>
      <rect width="20" height="14" fill="#FF0000" />
      <rect width="8" height="14" fill="#006600" />
      <circle cx="8" cy="7" r="2.6" fill="#FFCC00" />
      <circle cx="8" cy="7" r="1.4" fill="#fff" />
    </Svg>
  );
}

function FlagBR() {
  return (
    <Svg>
      <rect width="20" height="14" fill="#009C3B" />
      <polygon points="10,1.5 18,7 10,12.5 2,7" fill="#FFDF00" />
      <circle cx="10" cy="7" r="3" fill="#002776" />
    </Svg>
  );
}

function FlagGB() {
  return (
    <Svg>
      <rect width="20" height="14" fill="#012169" />
      <path d="M0 0L20 14M20 0L0 14" stroke="#fff" strokeWidth="2.6" />
      <path d="M0 0L20 14M20 0L0 14" stroke="#C8102E" strokeWidth="1" />
      <path d="M10 0V14M0 7H20" stroke="#fff" strokeWidth="4.4" />
      <path d="M10 0V14M0 7H20" stroke="#C8102E" strokeWidth="2.6" />
    </Svg>
  );
}

function FlagFR() {
  return (
    <Svg>
      <rect width="20" height="14" fill="#fff" />
      <rect width="6.67" height="14" fill="#0055A4" />
      <rect x="13.33" width="6.67" height="14" fill="#EF4135" />
    </Svg>
  );
}

interface LocaleOption {
  label: string;
  name: string;
  flags: ReactElement;
}

const OPTIONS: Record<Locale, LocaleOption> = {
  pt: {
    label: 'PT - BR',
    name: 'Português (Portugal / Brasil)',
    flags: (
      <span style={{ display: 'inline-flex', gap: 3 }}>
        <FlagPT />
        <FlagBR />
      </span>
    ),
  },
  en: { label: 'ENG', name: 'English', flags: <FlagGB /> },
  fr: { label: 'FR', name: 'Français', flags: <FlagFR /> },
};

export function LanguageSwitcher() {
  const { locale, setLocale, t } = useLocale();
  const current = OPTIONS[locale];
  const title = `${t('Idioma')}: ${current.name}`;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label={title}
          title={title}
          className="inline-flex h-7 items-center gap-1.5 rounded-pill border border-border bg-surface-sunken px-2 text-xs font-semibold text-ink-muted transition-colors hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          {current.flags}
          <span>{current.label}</span>
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-[170px]">
        {LOCALES.map((value) => {
          const opt = OPTIONS[value];
          return (
            <DropdownMenuItem
              key={value}
              onSelect={() => setLocale(value)}
              aria-current={value === locale}
              className="flex items-center gap-2"
            >
              <span className="font-semibold">{opt.label}</span>
              {opt.flags}
              {value === locale && <Check size={14} className="ml-auto" />}
            </DropdownMenuItem>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
