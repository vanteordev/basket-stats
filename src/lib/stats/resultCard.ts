/**
 * Datos de la imagen del resultado para redes (funcionalidad 9). Lógica pura →
 * __tests__/pdf-test.ts (junto a las plantillas de informes).
 */
import { matchOutcome } from '@/lib/matchRules';
import type { MatchStats } from './engine';
import { periodLabel } from './events';

export type ResultCard = {
  headline: string; // "¡VICTORIA!" / "DERROTA" / "EMPATE"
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
    usScore: stats.us.pts,
    themScore: stats.them.pts,
    periodLine: stats.periodScores.map((p) => `${periodLabel(p.period, periods)} ${p.us}-${p.them}`).join(' · '),
    topScorers,
  };
}
