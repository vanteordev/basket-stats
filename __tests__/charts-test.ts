/**
 * Gráficas del partido y de los PDF (PROYECTO.md §4.3.1): datos (lib/stats/charts.ts) y dibujo
 * fijo para los informes (lib/pdf/charts.ts).
 */
import { matchReportHtml, playerReportHtml, seasonReportHtml, type TeamHeader } from '@/lib/pdf/html';
import { columnsHtml, compareHtml, rankedHtml, ringSvg, splitHtml } from '@/lib/pdf/charts';
import { ALL_STAT_KEYS, TEMPLATE_KEYS } from '@/lib/stats/catalog';
import { CHART_COLORS, compareRows, pointsSplit, ratioText, ringLength, ringOffset, shootingMeters, topScorers } from '@/lib/stats/charts';
import { emptyBox, type Box } from '@/lib/stats/engine';

const box = (b: Partial<Box>): Box => ({ ...emptyBox(), ...b });
const us = box({ pts: 57, fg2m: 15, fg2a: 30, fg3m: 5, fg3a: 20, ftm: 12, fta: 16, oreb: 8, dreb: 20, ast: 11, tov: 14, stl: 6, blk: 2, pf: 18 });
const them = box({ pts: 50, fg2m: 14, fg2a: 35, fg3m: 4, fg3a: 18, ftm: 10, fta: 12, oreb: 12, dreb: 18, ast: 7, tov: 16, stl: 8, blk: 1, pf: 20 });

describe('datos de las gráficas', () => {
  it('anillos de tiro: aciertos, intentos y proporción (sin intentos, sin dato)', () => {
    const m = shootingMeters(us);
    expect(m.map((x) => x.key)).toEqual(['fg2', 'fg3', 'ft']);
    expect(m[0]).toMatchObject({ made: 15, attempts: 30, ratio: 0.5 });
    expect(shootingMeters(emptyBox())[1].ratio).toBeNull();
    expect(ratioText(0.754)).toBe('75%');
    expect(ratioText(null)).toBe('—');
  });
  it('el anillo se dibuja con el desplazamiento justo (y no se pasa de 0-100 %)', () => {
    expect(ringOffset(10, 0)).toBeCloseTo(ringLength(10));
    expect(ringOffset(10, 1)).toBeCloseTo(0);
    expect(ringOffset(10, 0.25)).toBeCloseTo(ringLength(10) * 0.75);
    expect(ringOffset(10, 1.5)).toBeCloseTo(0);
  });
  it('reparto de puntos: de 2, de 3 y libres suman el total', () => {
    const parts = pointsSplit(us);
    expect(parts.map((p) => p.points)).toEqual([30, 15, 12]);
    expect(parts.reduce((s, p) => s + p.share, 0)).toBeCloseTo(1);
    expect(pointsSplit(emptyBox()).every((p) => p.share === 0)).toBe(true);
  });
  it('comparativa: solo lo registrado, y nada si del rival solo hay marcador', () => {
    const all = compareRows(us, them, ALL_STAT_KEYS, 'equipo').map((r) => r.key);
    expect(all).toEqual(['pts', 'fgm', 'fg3m', 'reb', 'oreb', 'ast', 'tov', 'stl', 'blk', 'pf']);
    const basic = compareRows(us, them, TEMPLATE_KEYS.basico, 'equipo').map((r) => r.key);
    expect(basic).not.toContain('tov');
    expect(basic).not.toContain('stl');
    expect(compareRows(us, them, ALL_STAT_KEYS, 'marcador')).toEqual([]);
    expect(compareRows(us, them, ALL_STAT_KEYS, 'equipo').find((r) => r.key === 'reb')).toMatchObject({ us: 28, them: 30 });
  });
  it('anotadores: de más a menos, sin los que no anotaron', () => {
    const list = topScorers({ a: box({ pts: 4 }), b: box({ pts: 12 }), c: box({ pts: 0 }) }, (id) => id.toUpperCase());
    expect(list.map((i) => `${i.label}${i.value}`)).toEqual(['B12', 'A4']);
  });
});

describe('gráficas de los PDF', () => {
  it('anillo: arco solo si hay aciertos; el % escrito en el centro', () => {
    expect(ringSvg(0.5)).toContain(`stroke="${CHART_COLORS.us}"`);
    expect(ringSvg(0.5)).toContain('>50%</text>');
    expect(ringSvg(null)).not.toContain(`stroke="${CHART_COLORS.us}"`);
    expect(ringSvg(null)).toContain('>—</text>');
  });
  it('reparto, comparativa, ranking y columnas', () => {
    expect(splitHtml(us)).toContain('De 2 <b>30 pts</b>');
    expect(splitHtml(emptyBox())).toBe('');
    const cmp = compareHtml(compareRows(us, them, ALL_STAT_KEYS, 'equipo'), 'Nosotros', 'Rival <B>');
    expect(cmp).toContain('Comparativa con Rival &lt;B&gt;');
    expect(cmp).toContain('<b>57</b>');
    expect(compareHtml([], 'a', 'b')).toBe('');
    expect(rankedHtml([{ key: 'x', label: 'Ana', value: 10 }], 'Anotadores')).toContain('<span class="n">Ana</span>');
    const cols = columnsHtml([5, -3], ['J1', 'J2'], 'Diferencia', true);
    expect(cols).toContain(`fill="${CHART_COLORS.good}"`);
    expect(cols).toContain(`fill="${CHART_COLORS.bad}"`);
    expect(cols).toContain('>+5</text>');
  });
  const team: TeamHeader = { name: 'CB Prueba', color: '#1565C0', subtitle: 'Junior · 2026/27', logoDataUri: null };
  it('el informe del partido lleva las gráficas (sin comparativa si del rival solo hay marcador)', () => {
    const base = {
      team,
      opponent: 'Rival',
      dateText: 'sáb 28/11/2026',
      isHome: true,
      matchTypeText: 'Liga',
      us,
      them,
      periods: [{ label: '1C', us: 20, them: 10 }],
      players: [{ label: '7 Ana', box: box({ pts: 20 }) }],
      opponents: [],
      enabled: ALL_STAT_KEYS,
      insights: [],
      shots: [],
      scoreFlow: [
        { us: 2, them: 0 },
        { us: 2, them: 3 },
      ],
    };
    const html = matchReportHtml({ ...base, opponentMode: 'equipo' });
    expect(html).toContain('<h2>Gráficas</h2>');
    expect(html).toContain('Tiros libres');
    expect(html).toContain('De dónde salen los puntos');
    expect(html).toContain('Comparativa con Rival');
    expect(html).toContain('Anotadores');
    expect(html).toContain('Evolución del marcador');
    expect(html).toContain('print-color-adjust: exact');
    expect(matchReportHtml({ ...base, opponentMode: 'marcador' })).not.toContain('Comparativa con');
  });
  it('ficha del jugador y temporada con gráficas', () => {
    const player = playerReportHtml({
      team,
      fullName: 'Ana López',
      nickname: null,
      number: '7',
      photoDataUri: null,
      facts: [],
      seasonName: '2026/27',
      games: 2,
      total: box({ pts: 20, fg2m: 7, fg2a: 12, ftm: 6, fta: 8 }),
      log: [
        { label: 'B', box: box({ pts: 12 }) },
        { label: 'A', box: box({ pts: 8 }) },
      ],
      enabled: ALL_STAT_KEYS,
      shots: [],
      notes: null,
    });
    expect(player).toContain('Tiro en la temporada');
    expect(player).toContain('Puntos por partido');
    const season = seasonReportHtml({
      team,
      seasonName: '2026/27',
      games: 2,
      wins: 1,
      losses: 1,
      us,
      them,
      players: [{ label: '7 Ana', box: box({ pts: 30 }), games: 2 }],
      results: [
        { dateText: '08/10/2026', opponent: 'B', us: 50, them: 60 },
        { dateText: '01/10/2026', opponent: 'A', us: 70, them: 60 },
      ],
      insights: [],
      enabled: ALL_STAT_KEYS,
    });
    expect(season).toContain('Diferencia de puntos por partido');
    // En orden cronológico: primero el +10 y después el −10
    expect(season.indexOf('>+10</text>')).toBeLessThan(season.indexOf('>-10</text>'));
    expect(season).toContain('Anotadores (puntos totales)');
  });
});
