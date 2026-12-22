// lib/locale.ts
// Preferência de idioma da plataforma (PT-BR / EN / FR). Guardada num cookie que
// o servidor lê em app/layout.tsx para emitir <html lang="…"> — mesmo padrão do tema.

export const LOCALES = ['pt', 'en', 'fr'] as const;
export type Locale = (typeof LOCALES)[number];

export const DEFAULT_LOCALE: Locale = 'pt';
export const LOCALE_COOKIE = 'innova-locale';

const ONE_YEAR_SECONDS = 60 * 60 * 24 * 365;

/** Valida um valor vindo de um cookie; qualquer coisa inesperada cai no idioma por omissão. */
export function parseLocale(value: string | undefined | null): Locale {
  return (LOCALES as readonly string[]).includes(value ?? '')
    ? (value as Locale)
    : DEFAULT_LOCALE;
}

/** Aplica o idioma ao <html> e persiste-o. Só no browser. */
export function applyLocale(locale: Locale): void {
  document.documentElement.lang = locale;
  document.cookie = `${LOCALE_COOKIE}=${locale}; path=/; max-age=${ONE_YEAR_SECONDS}; SameSite=Lax`;
}

/** Idioma atualmente aplicado ao <html>. Só no browser. */
export function currentLocale(): Locale {
  return parseLocale(document.documentElement.lang);
}

type Messages = Record<string, string>;

// Dicionário da estrutura partilhada (barra superior). Chave = texto em PT.
const MESSAGES: Record<Exclude<Locale, 'pt'>, Messages> = {
  en: {
    'Abrir menu de navegação': 'Open navigation menu',
    Painel: 'Dashboard',
    Pesquisar: 'Search',
    'Pesquisar...': 'Search...',
    Notificações: 'Notifications',
    'Abrir foto de perfil': 'Open profile photo',
    'Foto de perfil': 'Profile photo',
    Utilizador: 'User',
    Tema: 'Theme',
    'Tema claro': 'Light theme',
    'Tema escuro': 'Dark theme',
    'Tema do sistema': 'System theme',
    Idioma: 'Language',
  },
  fr: {
    'Abrir menu de navegação': 'Ouvrir le menu de navigation',
    Painel: 'Tableau de bord',
    Pesquisar: 'Rechercher',
    'Pesquisar...': 'Rechercher...',
    Notificações: 'Notifications',
    'Abrir foto de perfil': 'Ouvrir la photo de profil',
    'Foto de perfil': 'Photo de profil',
    Utilizador: 'Utilisateur',
    Tema: 'Thème',
    'Tema claro': 'Thème clair',
    'Tema escuro': 'Thème sombre',
    'Tema do sistema': 'Thème du système',
    Idioma: 'Langue',
  },
};

/** Traduz um texto (escrito em PT). Sem tradução, devolve o próprio texto. */
export function translate(locale: Locale, text: string): string {
  if (locale === 'pt') return text;
  return MESSAGES[locale][text] ?? text;
}
