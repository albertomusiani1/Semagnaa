/**
 * Costruzione degli URL a partire dalla base di Astro.
 *
 * L'app gira sotto `/Semagnaa/giornata/` su GitHub Pages e sotto `/` in
 * locale: nessun percorso assoluto va scritto a mano da nessuna parte.
 */
const BASE: string = import.meta.env.BASE_URL;

/** `percorso('dieta')` -> `/Semagnaa/giornata/dieta/` */
export function percorso(relativo = ''): string {
  const base = BASE.endsWith('/') ? BASE : `${BASE}/`;
  const pulito = relativo.replace(/^\/+/, '');
  if (pulito === '') return base;
  const ultimoPezzo = pulito.split('/').pop() ?? '';
  const eFile = ultimoPezzo.includes('.');
  if (eFile || pulito.includes('?') || pulito.endsWith('/')) return `${base}${pulito}`;
  return `${base}${pulito}/`;
}

export const PERCORSI = {
  home: percorso(),
  dieta: percorso('dieta'),
  ingredienti: percorso('dieta/ingredienti'),
  menu: percorso('dieta/menu'),
  piatti: percorso('dieta/piatti'),
  allenamenti: percorso('allenamenti'),
  allenamento: percorso('allenamento'),
  sessione: percorso('allenamento/sessione'),
  daFare: percorso('da-fare'),
  impostazioni: percorso('impostazioni'),
  info: percorso('info'),
} as const;

export function urlAllenamento(tipo: string): string {
  return `${PERCORSI.allenamento}?tipo=${encodeURIComponent(tipo)}`;
}

export function urlSessione(tipo: string): string {
  return `${PERCORSI.sessione}?tipo=${encodeURIComponent(tipo)}`;
}

/** Legge un parametro dalla query string corrente (solo lato client). */
export function parametro(nome: string): string | null {
  if (typeof location === 'undefined') return null;
  return new URLSearchParams(location.search).get(nome);
}
