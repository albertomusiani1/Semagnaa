/**
 * Il bilancio della giornata: l'anello delle calorie e le barre dei
 * macronutrienti, ognuno col suo colore.
 *
 * Sono linee guida, non una bilancia: la tolleranza è larga e il numero
 * che manca non è mai un rimprovero.
 */
import { T, interpola } from '../i18n';
import { giudizio, kcalDa } from '../dominio/nutrizione.ts';
import type { Obiettivi } from '../dominio/nutrizione.ts';
import type { Valori } from '../dominio/tipi.ts';
import { Anello } from './Anello.tsx';

interface Props {
  titolo: string;
  avuto: Valori;
  obiettivo: Obiettivi;
  /** Quanti piatti non hanno valori: il totale è per difetto. */
  senza?: number;
}

const MACRO = [
  { chiave: 'carboidrati', nome: () => T.nutrizione.carboidrati, colore: 'var(--carboidrati)' },
  { chiave: 'proteine', nome: () => T.nutrizione.proteine, colore: 'var(--proteine)' },
  { chiave: 'grassi', nome: () => T.nutrizione.grassi, colore: 'var(--grassi)' },
  { chiave: 'fibra', nome: () => T.nutrizione.fibra, colore: 'var(--fibra)' },
] as const;

export function Bilancio({ titolo, avuto, obiettivo, senza = 0 }: Props) {
  const kcal = kcalDa(avuto);
  const scarto = obiettivo.kcal - kcal;
  const stato = giudizio(kcal, obiettivo.kcal);
  // Il consiglio arriva solo quando lo scarto conta davvero: le quantità
  // non le decide l'app, quindi si suggerisce come muoverle, non quanto.
  const consiglio =
    stato === 'sotto'
      ? interpola(T.nutrizione.consiglioSotto, { n: scarto })
      : stato === 'sopra'
        ? interpola(T.nutrizione.consiglioSopra, { n: -scarto })
        : null;

  return (
    <section class="bilancio">
      <p class="nodo__etichetta">{titolo}</p>

      <div class="bilancio__anello">
        <Anello
          parte={obiettivo.kcal <= 0 ? 0 : kcal / obiettivo.kcal}
          valore={String(kcal)}
          sotto={interpola(T.nutrizione.suKcal, { obiettivo: obiettivo.kcal })}
        />
        <p class="bilancio__kcal" data-stato={stato}>
          {T.nutrizione[stato === 'ok' ? 'inLinea' : stato]}
        </p>
      </div>

      <div class="bilancio__macro">
        {MACRO.map(({ chiave, nome, colore }) => {
          const quanto = avuto[chiave];
          const meta = obiettivo[chiave];
          const parte = meta <= 0 ? 0 : Math.min(1, quanto / meta);
          return (
            <div class="macro" key={chiave} data-stato={giudizio(quanto, meta)}>
              <div class="macro__riga">
                <span>{nome()}</span>
                <span class="micro">
                  {interpola(T.nutrizione.grammiSu, { avuto: quanto, obiettivo: meta })}
                </span>
              </div>
              <div class="macro__barra" aria-hidden="true">
                <div style={`width:${Math.round(parte * 100)}%;background:${colore}`} />
              </div>
            </div>
          );
        })}
      </div>

      {consiglio !== null && <p class="micro bilancio__consiglio">{consiglio}</p>}
      {senza > 0 && <p class="micro">{interpola(T.nutrizione.mancanoValori, { n: senza })}</p>}
    </section>
  );
}
