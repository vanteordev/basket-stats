/**
 * Datos de la imagen del resultado para redes (funcionalidad 9). Lógica pura →
 * __tests__/features-test.ts (junto a las plantillas de informes).
 */
import { matchOutcome, type Outcome as MatchOutcome } from '@/lib/matchRules';
import type { OpponentMode } from './catalog';
import { valuation, type Box, type MatchStats } from './engine';
import { periodLabel } from './events';

export type ResultCard = {
  headline: string; // "¡VICTORIA!" / "DERROTA" / "EMPATE"
  outcome: MatchOutcome | null;
  usScore: number;
  themScore: number;
  periodLine: string; // "1C 18-12 · 2C 15-20 · …"
  topScorers: { name: string; pts: number }[];
};

export function resultCard(stats: MatchStats, periods: number, names: Record<string, string>, maxScorers = 3): ResultCard {
  const outcome = matchOutcome(stats.us.pts, stats.them.pts);
  const headline = outcome === 'victoria' ? '¡VICTORIA!' : outcome === 'derrota' ? 'DERROTA' : 'EMPATE';
  const topScorers = Object.entries(stats.players)
    .filter(([, b]) => b.pts > 0)
    .sort((a, b) => b[1].pts - a[1].pts)
    .slice(0, maxScorers)
    .map(([id, b]) => ({ name: names[id] ?? 'Jugador', pts: b.pts }));
  return {
    headline,
    outcome,
    usScore: stats.us.pts,
    themScore: stats.them.pts,
    periodLine: stats.periodScores.map((p) => `${periodLabel(p.period, periods)} ${p.us}-${p.them}`).join(' · '),
    topScorers,
  };
}

// --- Jugador destacado (valoración) -------------------------------------------------

export type Standout = { name: string; val: number; pts: number };

/** El de más valoración (a igualdad, más puntos). null si nadie ha hecho nada. */
function best(entries: [string, Box][], label: (key: string) => string): Standout | null {
  const played = entries.filter(([, b]) => b.pts || b.fg2a || b.fg3a || b.fta || b.oreb || b.dreb || b.ast || b.stl || b.blk || b.tov || b.pf || b.fd || b.secs);
  if (played.length === 0) return null;
  const [key, box] = [...played].sort((a, b) => valuation(b[1]) - valuation(a[1]) || b[1].pts - a[1].pts)[0];
  return { name: label(key), val: valuation(box), pts: box.pts };
}

/**
 * Jugador destacado por valoración de cada equipo. Del rival solo si se registró jugador a jugador
 * (por dorsal); si no, solo el nuestro.
 */
export function standouts(stats: MatchStats, names: Record<string, string>, opponentMode: OpponentMode): { us: Standout | null; them: Standout | null } {
  return {
    us: best(Object.entries(stats.players), (id) => names[id] ?? 'Jugador'),
    them: opponentMode === 'jugadores' ? best(Object.entries(stats.opponents), (n) => `#${n}`) : null,
  };
}

// --- Colores de la imagen -------------------------------------------------------------

export type CardStyle = 'equipo' | 'oscuro' | 'claro';

/**
 * Estilos que se ofrecen. En una derrota, solo neutros (gris claro u oscuro): ni el color del
 * equipo ni rojo (decisión del usuario, 2026-11-25).
 */
export function cardStyleOptions(outcome: MatchOutcome | null): { value: CardStyle; label: string }[] {
  return outcome === 'derrota'
    ? [
        { value: 'claro', label: 'Claro' },
        { value: 'oscuro', label: 'Oscuro' },
      ]
    : [
        { value: 'equipo', label: 'Color del equipo' },
        { value: 'oscuro', label: 'Oscuro' },
      ];
}

export const defaultCardStyle = (outcome: MatchOutcome | null): CardStyle => (outcome === 'derrota' ? 'claro' : 'equipo');

export type CardPalette = { bg: string; fg: string; badge: string };

/**
 * Colores de la imagen. `teamFg` es el color de texto que se lee bien sobre el color del equipo.
 * En una derrota se ignora el color del equipo y todo es gris neutro.
 */
export function cardPalette(style: CardStyle, outcome: MatchOutcome | null, teamColor: string, teamFg: string): CardPalette {
  if (outcome === 'derrota') {
    return style === 'oscuro' ? { bg: '#2C2C2E', fg: '#FFFFFF', badge: '#636366' } : { bg: '#F2F2F7', fg: '#1C1C1E', badge: '#8E8E93' };
  }
  if (style === 'oscuro') return { bg: '#0F1B2D', fg: '#FFFFFF', badge: teamColor };
  return { bg: teamColor, fg: teamFg, badge: teamFg };
}
