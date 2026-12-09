/**
 * Manifest generato, non scritto a mano: `start_url`, `scope` e i percorsi
 * delle icone devono seguire la base path, quindi si costruiscono da
 * `percorso()`. Lo `scope` stretto su questa cartella è anche ciò che tiene
 * Giornata e Semagnaa due app installabili separate sulla stessa origine.
 */
import type { APIRoute } from 'astro';
import { T } from '../i18n';
import { percorso } from '../lib/percorsi';

export const prerender = true;

export const GET: APIRoute = async () => {
  const manifest = {
    name: `${T.app.nome} — ${T.app.tagline}`,
    short_name: T.app.nome,
    description: T.app.descrizione,
    lang: 'it',
    dir: 'ltr',
    start_url: percorso(),
    scope: percorso(),
    id: percorso(),
    display: 'standalone',
    orientation: 'portrait',
    theme_color: '#2b5a87',
    background_color: '#fcfcfb',
    categories: ['lifestyle', 'health', 'productivity'],
    icons: [
      { src: percorso('icone/icona-192.png'), sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: percorso('icone/icona-512.png'), sizes: '512x512', type: 'image/png', purpose: 'any' },
      {
        src: percorso('icone/icona-maskable-512.png'),
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
      { src: percorso('icone/icona.svg'), sizes: 'any', type: 'image/svg+xml', purpose: 'any' },
    ],
    shortcuts: [
      { name: T.nav.allenamenti, url: percorso('allenamenti') },
      { name: T.nav.dieta, url: percorso('dieta') },
      { name: T.nav.daFare, url: percorso('da-fare') },
    ],
  };

  return new Response(JSON.stringify(manifest, null, 2), {
    headers: { 'content-type': 'application/manifest+json; charset=utf-8' },
  });
};
