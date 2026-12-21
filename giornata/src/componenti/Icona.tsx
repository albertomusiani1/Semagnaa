/**
 * Icone come SVG inline: nessun file da scaricare, nessun font di icone.
 * Sono decorative; il significato lo porta il testo accanto.
 */
export type NomeIcona =
  | 'oggi'
  | 'settimana'
  | 'pensieri'
  | 'impostazioni'
  | 'spunta'
  | 'cerchio'
  | 'piu'
  | 'croce'
  | 'matita'
  | 'play'
  | 'pausa'
  | 'avanti'
  | 'indietro'
  | 'video'
  | 'dadi'
  | 'cestino'
  | 'manubrio'
  | 'archivio'
  | 'lista'
  | 'microfono'
  | 'libri'
  | 'forchetta';

const TRACCIATI: Record<NomeIcona, string> = {
  oggi: '<circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.2 5.2l1.6 1.6M17.2 17.2l1.6 1.6M18.8 5.2l-1.6 1.6M6.8 17.2l-1.6 1.6"/>',
  settimana: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  pensieri: '<path d="M12 3a6.5 6.5 0 0 1 3.9 11.7c-.6.4-.9 1-.9 1.7v.6H9v-.6c0-.7-.3-1.3-.9-1.7A6.5 6.5 0 0 1 12 3z"/><path d="M9.8 20.5h4.4"/>',
  impostazioni: '<path d="M4 7h4.5M12.5 7H20M4 17h7.5M15.5 17H20"/><circle cx="10.5" cy="7" r="2.2"/><circle cx="13.5" cy="17" r="2.2"/>',
  spunta: '<path d="m5 12.5 4.5 4.5L19 7"/>',
  cerchio: '<circle cx="12" cy="12" r="9"/>',
  piu: '<path d="M12 5.5v13M5.5 12h13"/>',
  croce: '<path d="M6 6l12 12M18 6L6 18"/>',
  matita: '<path d="M4 20h4L20 8l-4-4L4 16z"/>',
  play: '<path d="M8 5.5v13l11-6.5z"/>',
  pausa: '<path d="M9.5 5v14M14.5 5v14"/>',
  avanti: '<path d="M9 5l7 7-7 7"/>',
  indietro: '<path d="M15 5l-7 7 7 7"/>',
  video: '<rect x="3" y="6" width="13" height="12" rx="2.5"/><path d="m16 11 5-3v8l-5-3z"/>',
  dadi: '<rect x="4" y="4" width="16" height="16" rx="4"/><circle cx="9" cy="9" r="1.3" fill="currentColor" stroke="none"/><circle cx="15" cy="15" r="1.3" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.3" fill="currentColor" stroke="none"/>',
  cestino: '<path d="M4 7h16M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13"/>',
  manubrio: '<path d="M3 9v6M6.5 7v10M17.5 7v10M21 9v6M6.5 12h11"/>',
  archivio: '<path d="M3 7h18v3H3zM5 10v9h14v-9M10 14h4"/>',
  lista: '<path d="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01"/>',
  microfono: '<path d="M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3zM5 11a7 7 0 0 0 14 0M12 18v3"/>',
  libri: '<path d="M4 4h6a2 2 0 0 1 2 2v14a2 2 0 0 0-2-2H4zM20 4h-6a2 2 0 0 0-2 2v14a2 2 0 0 1 2-2h6z"/>',
  forchetta: '<path d="M7 3v6a2.5 2.5 0 0 0 5 0V3M9.5 11v10M17 3c-1.5 1.5-2 3-2 5s.6 2.5 2 2.5V3zM17 10.5V21"/>',
};

interface Props {
  nome: NomeIcona;
  dimensione?: number;
}

export function Icona({ nome, dimensione = 22 }: Props) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={dimensione}
      height={dimensione}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="1.8"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
      focusable="false"
      dangerouslySetInnerHTML={{ __html: TRACCIATI[nome] }}
    />
  );
}
