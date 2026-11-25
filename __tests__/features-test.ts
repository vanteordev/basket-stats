/**
 * Pruebas de: cancha y zonas de tiro, columnas del box score, plantillas PDF, imagen del
 * resultado, comparar temporadas, marcador acumulado, biblioteca/planificador de entrenamientos y
 * vídeo sincronizado.
 */
import { CORNER_TOP, isThree, shotsByZone, zoneOf } from '@/lib/stats/court';
import { BOX_COLUMNS, visibleColumns } from '@/lib/stats/columns';
import { emptyBox, computeMatch } from '@/lib/stats/engine';
import { ALL_STAT_KEYS, TEMPLATE_KEYS } from '@/lib/stats/catalog';
import { boxTableHtml, esc, matchReportHtml, playerReportHtml, rosterHtml, seasonReportHtml, type TeamHeader } from '@/lib/pdf/html';
import { resultCard } from '@/lib/stats/resultCard';
import { compareSeasons } from '@/lib/stats/compare';
import { runningScore } from '@/lib/stats/live';
import { DRILLS, drillById } from '@/lib/training/drills';
import { filterDrills, fitsPlayers, planMinutes, planSession, recommendDrills, seededShuffle } from '@/lib/training/planner';
import { canDoWithKit, FULL_KIT, kitSummary, parseKit, type Kit } from '@/lib/training/equipment';
import { computeOffset, formatVideoTime, parseVideoUrl, videoSecondsFor, youtubePlayerHtml } from '@/lib/video';
import { CTX, lineup, oppShot, periodEnd, resetSeq, shot, stat, FIVE } from '../test-utils/events';
import type { PlayedMatch } from '@/lib/stats/season';

beforeEach(resetSeq);

describe('cancha: triple o no y zonas', () => {
  it('debajo del aro y en la zona → pintura', () => {
    expect(zoneOf(0.5, 0.15)).toBe('pintura');
    expect(isThree(0.5, 0.15)).toBe(false);
  });
  it('codo / tiro libre lateral → media distancia', () => {
    expect(zoneOf(0.25, 0.3)).toBe('media');
  });
  it('esquinas: triple pegado a la banda, dos un poco más dentro', () => {
    expect(zoneOf(0.02, 0.1)).toBe('triple_esquina');
    expect(zoneOf(0.98, 0.1)).toBe('triple_esquina');
    expect(isThree(0.1, 0.1)).toBe(false); // 1,5 m de la banda: dentro
  });
  it('frontal lejos → triple frontal; justo dentro del arco → 2', () => {
    expect(zoneOf(0.5, 0.7)).toBe('triple_frontal');
    expect(isThree(0.5, (1.575 + 6.6) / 14)).toBe(false);
    expect(isThree(0.5, (1.575 + 6.9) / 14)).toBe(true);
  });
  it('la esquina se une al arco a ~2,99 m del fondo', () => {
    expect(CORNER_TOP).toBeCloseTo(2.99, 2);
  });
  it('tiros por zona', () => {
    const z = shotsByZone([
      { x: 0.5, y: 0.1, made: true },
      { x: 0.5, y: 0.1, made: false },
      { x: 0.5, y: 0.8, made: true },
    ]);
    expect(z.pintura).toEqual({ made: 1, attempts: 2 });
    expect(z.triple_frontal).toEqual({ made: 1, attempts: 1 });
    expect(z.media.attempts).toBe(0);
  });
});

describe('columnas del box score', () => {
  it('Completo muestra todas; Básico oculta las que no se registran', () => {
    expect(visibleColumns(ALL_STAT_KEYS).length).toBe(BOX_COLUMNS.length);
    const basico = visibleColumns(TEMPLATE_KEYS.basico).map((c) => c.key);
    expect(basico).toContain('pts');
    expect(basico).toContain('min');
    expect(basico).not.toContain('per');
    expect(basico).not.toContain('val');
  });
  it('para el rival no hay minutos ni +/-', () => {
    const keys = visibleColumns(ALL_STAT_KEYS, true).map((c) => c.key);
    expect(keys).not.toContain('min');
    expect(keys).not.toContain('pm');
  });
  it('valores: totales y promedios', () => {
    const b = { ...emptyBox(), pts: 25, fg2m: 5, fg2a: 9, fg3m: 3, fg3a: 7, secs: 1500, pm: 6 };
    const col = (k: string) => BOX_COLUMNS.find((c) => c.key === k)!;
    expect(col('pts').value(b)).toBe('25');
    expect(col('pts').value(b, 2)).toBe('12,5');
    expect(col('t3').value(b)).toBe('3/7');
    expect(col('t3').value(b, 2)).toBe('1,5/3,5');
    expect(col('min').value(b)).toBe('25:00');
    expect(col('min').value(b, 2)).toBe('12:30');
    expect(col('pm').value(b)).toBe('+6');
    expect(col('tc_pct').value(b)).toBe('50');
    expect(col('tc_pct').value(emptyBox())).toBe('—');
  });
});

describe('plantillas PDF', () => {
  const team: TeamHeader = { name: 'CB <Prueba>', color: '#1565C0', subtitle: 'Junior · 2026/27', logoDataUri: null, coach: 'Ana' };

  it('escapa el texto para que el HTML no se rompa', () => {
    expect(esc('<b>"A&B"</b>')).toBe('&lt;b&gt;&quot;A&amp;B&quot;&lt;/b&gt;');
    expect(esc(null)).toBe('');
  });
  it('tabla con solo las columnas calculables', () => {
    const html = boxTableHtml([{ label: 'Ana', box: { ...emptyBox(), pts: 10 } }], TEMPLATE_KEYS.basico);
    expect(html).toContain('<th>PTS</th>');
    expect(html).not.toContain('<th>VAL</th>');
    expect(html).toContain('<td class="l">Ana</td>');
  });
  it('informe de partido: marcador, parciales, análisis y rival solo marcador', () => {
    const html = matchReportHtml({
      team,
      opponent: 'Rival',
      dateText: 'sáb 28/11/2026',
      isHome: true,
      matchTypeText: 'Liga',
      us: { ...emptyBox(), pts: 70 },
      them: { ...emptyBox(), pts: 60 },
      periods: [{ label: '1C', us: 20, them: 10 }],
      players: [],
      opponents: [],
      opponentMode: 'marcador',
      enabled: ALL_STAT_KEYS,
      insights: [{ id: 'x', tone: 'bad', text: 'Demasiadas pérdidas: 20.' }],
      shots: [],
    });
    expect(html).toContain('CB &lt;Prueba&gt; 70 – 60 Rival');
    expect(html).toContain('<th>1C</th>');
    expect(html).toContain('<li class="bad">Demasiadas pérdidas: 20.</li>');
    expect(html).toContain('Del rival solo se registró el marcador');
    expect(html).toContain('Entrenador/a: Ana');
  });
  it('ficha de jugador: sin partidos lo dice; con foto la incluye', () => {
    const html = playerReportHtml({
      team,
      fullName: 'Juan García',
      nickname: 'Juanito',
      number: '7',
      photoDataUri: 'data:image/jpeg;base64,AAA',
      facts: [{ label: 'Altura', value: '185 cm' }],
      seasonName: '2026/27',
      games: 0,
      total: emptyBox(),
      log: [],
      enabled: ALL_STAT_KEYS,
      shots: [],
      notes: null,
    });
    expect(html).toContain('#7 Juan García');
    expect(html).toContain('src="data:image/jpeg;base64,AAA"');
    expect(html).toContain('Todavía no ha jugado partidos');
  });
  it('informe de temporada y plantilla', () => {
    const season = seasonReportHtml({
      team,
      seasonName: '2026/27',
      games: 2,
      wins: 1,
      losses: 1,
      us: { ...emptyBox(), pts: 130 },
      them: { ...emptyBox(), pts: 120 },
      players: [],
      results: [{ dateText: '01/10/2026', opponent: 'A', us: 70, them: 60 }],
      insights: [],
      enabled: ALL_STAT_KEYS,
    });
    expect(season).toContain('<b>1-1</b>Balance');
    expect(season).toContain('<b>65</b>Pts a favor'.replace('65', '65,0'));
    expect(season).toContain('<td>70-60</td><td>V</td>');
    const roster = rosterHtml({ team, seasonName: '2026/27', players: [{ number: '7', name: 'Juan', position: 'Base', birth: '01/01/2010', height: '180 cm' }] });
    expect(roster).toContain('<td><b>7</b></td><td class="l">Juan</td>');
  });
});

describe('imagen del resultado', () => {
  it('titular, parciales y máximos anotadores', () => {
    const s = computeMatch([shot('a', 'fg3', true), shot('a', 'fg2', true), shot('b', 'fg2', true), oppShot('fg2', true, { period: 2 })], CTX);
    const card = resultCard(s, 4, { a: 'Ana', b: 'Bea' });
    expect(card.headline).toBe('¡VICTORIA!');
    expect(card.usScore).toBe(7);
    expect(card.periodLine).toBe('1C 7-0 · 2C 0-2');
    expect(card.topScorers).toEqual([
      { name: 'Ana', pts: 5 },
      { name: 'Bea', pts: 2 },
    ]);
  });
  it('derrota y empate', () => {
    expect(resultCard(computeMatch([oppShot('fg2', true)], CTX), 4, {}).headline).toBe('DERROTA');
    expect(resultCard(computeMatch([], CTX), 4, {}).headline).toBe('EMPATE');
  });
});

describe('comparar temporadas', () => {
  const pm = (id: string, us: number, them: number, enabled = ALL_STAT_KEYS): PlayedMatch => ({
    id,
    date: `2026-10-0${id}`,
    opponent: 'R',
    isHome: true,
    enabled,
    squad: [],
    stats: computeMatch([...Array(us / 2)].map(() => shot('a', 'fg2', true)).concat([...Array(them / 2)].map(() => oppShot('fg2', true))), CTX),
  });
  it('marca en verde la temporada mejor en cada dato', () => {
    const rows = compareSeasons([pm('1', 70, 60), pm('2', 80, 60)], [pm('3', 50, 70)]);
    const row = (l: string) => rows.find((r) => r.label === l)!;
    expect(row('Partidos')).toMatchObject({ a: '2', b: '1', better: null });
    expect(row('Puntos a favor')).toMatchObject({ a: '75', b: '50', better: 'a' });
    expect(row('Puntos en contra')).toMatchObject({ a: '60', b: '70', better: 'a' });
    expect(row('% Victorias')).toMatchObject({ a: '100%', b: '0%' });
  });
  it('no compara lo que no se registró en alguna temporada', () => {
    const rows = compareSeasons([pm('1', 70, 60, ['tiros'])], [pm('2', 60, 50)]);
    expect(rows.some((r) => r.label === 'Asistencias')).toBe(false);
  });
});

describe('marcador acumulado (jugada a jugada)', () => {
  it('suma por equipo tras cada jugada', () => {
    const r = runningScore([shot('a', 'fg3', true), stat('reb_def', 'us', 'a'), oppShot('fg2', true)]);
    expect(r.map((x) => [x.us, x.them])).toEqual([
      [3, 0],
      [3, 0],
      [3, 2],
    ]);
  });
});

describe('biblioteca de ejercicios', () => {
  it('todos los ejercicios están completos y con id único', () => {
    expect(new Set(DRILLS.map((d) => d.id)).size).toBe(DRILLS.length);
    for (const d of DRILLS) {
      expect(d.name.length).toBeGreaterThan(3);
      expect(d.steps.length).toBeGreaterThan(0);
      expect(d.minutes).toBeGreaterThan(0);
      expect(d.maxPlayers == null || d.maxPlayers >= d.minPlayers).toBe(true);
    }
    expect(drillById('tl-rutina')?.name).toBe('Rutina de tiro libre');
    expect(drillById('no-existe')).toBeNull();
  });
  it('hay ejercicios para cada objetivo del análisis', () => {
    const topics = ['rebote', 'perdidas', 'tiro_libre', 'tiro_exterior', 'tiro_interior', 'defensa', 'juego_colectivo', 'faltas', 'final_partido', 'concentracion'] as const;
    for (const t of topics) expect(filterDrills({ topic: t }).length).toBeGreaterThan(0);
  });
  it('filtrar por nº de jugadores, objetivo y duración', () => {
    expect(filterDrills({ players: 3 }).every((d) => fitsPlayers(d, 3))).toBe(true);
    expect(filterDrills({ players: 3 }).some((d) => d.id === 'def-ayudas-4c4')).toBe(false); // necesita 8
    expect(filterDrills({ topic: 'rebote', maxMinutes: 10 }).every((d) => d.topics.includes('rebote') && d.minutes <= 10)).toBe(true);
  });
  it('recomendados: los que cubren más temas primero', () => {
    const rec = recommendDrills(['rebote', 'defensa']);
    expect(rec[0].topics).toEqual(expect.arrayContaining(['rebote', 'defensa']));
  });
});

describe('planificador de entrenamientos', () => {
  it('calentamiento al principio, parte final al final y sin pasarse del tiempo', () => {
    const plan = planSession({ attendance: 10, durationMin: 90, topics: ['rebote'] });
    expect(planMinutes(plan)).toBeLessThanOrEqual(90);
    expect(planMinutes(plan)).toBeGreaterThanOrEqual(75);
    expect(drillById(plan[0].drillId)?.phase).toBe('calentamiento');
    expect(drillById(plan[plan.length - 1].drillId)?.phase).toBe('final');
  });
  it('prioriza los objetivos', () => {
    const plan = planSession({ attendance: 10, durationMin: 60, topics: ['rebote'] });
    const mains = plan.map((p) => drillById(p.drillId)!).filter((d) => d.phase === 'principal');
    expect(mains[0].topics).toContain('rebote');
  });
  it('con tiros libres como objetivo, la parte final es de tiros libres', () => {
    const plan = planSession({ attendance: 10, durationMin: 60, topics: ['tiro_libre'] });
    expect(drillById(plan[plan.length - 1].drillId)?.topics).toContain('tiro_libre');
  });
  it('solo propone ejercicios posibles con la asistencia (pocos jugadores)', () => {
    const plan = planSession({ attendance: 3, durationMin: 60, topics: ['defensa'] });
    expect(plan.length).toBeGreaterThan(0);
    for (const p of plan) expect(fitsPlayers(drillById(p.drillId)!, 3)).toBe(true);
  });
  it('sin ejercicios repetidos', () => {
    const plan = planSession({ attendance: 12, durationMin: 120, topics: [] });
    expect(new Set(plan.map((p) => p.drillId)).size).toBe(plan.length);
  });
});

describe('calentamientos y material', () => {
  const bare: Kit = { items: [], balls: 'few' };
  it('hay calentamientos de prevención y con balón, con su fuente cuando vienen de un programa', () => {
    const warm = DRILLS.filter((d) => d.phase === 'calentamiento');
    expect(warm.length).toBeGreaterThanOrEqual(20);
    expect(warm.every((d) => d.block === 'prevencion' || d.block === 'balon')).toBe(true);
    expect(warm.filter((d) => d.source).length).toBeGreaterThanOrEqual(12);
    expect(new Set(DRILLS.map((d) => d.id)).size).toBe(DRILLS.length);
  });
  it('material: hace falta todo lo pedido; en una lista vale cualquiera; y los balones cuentan', () => {
    expect(canDoWithKit({ equipment: ['conos'] }, bare)).toBe(false);
    expect(canDoWithKit({ equipment: ['conos'] }, { ...bare, items: ['conos'] })).toBe(true);
    expect(canDoWithKit({ equipment: [['picas', 'vallas']] }, { ...bare, items: ['vallas'] })).toBe(true);
    expect(canDoWithKit({ balls: 'each' }, { items: [], balls: 'pair' })).toBe(false);
    expect(canDoWithKit({ balls: 'none' }, bare)).toBe(true);
    expect(canDoWithKit({}, bare)).toBe(true);
  });
  it('lo guardado se lee bien, y si no hay nada se supone que hay de todo', () => {
    expect(parseKit(null)).toEqual(FULL_KIT);
    expect(parseKit('roto')).toEqual(FULL_KIT);
    expect(parseKit(JSON.stringify({ items: ['conos', 'nada'], balls: 'pair' }))).toEqual({ items: ['conos'], balls: 'pair' });
    expect(kitSummary({ items: ['conos', 'fitball'], balls: 'few' })).toBe('Balones: pocos · Conos, Fitball');
    expect(kitSummary(FULL_KIT)).toBe('Balones: uno por jugador · todo el material');
  });
  it('la biblioteca filtra por material y por fase', () => {
    const list = filterDrills({ kit: bare });
    expect(list.every((d) => canDoWithKit(d, bare))).toBe(true);
    expect(list.some((d) => d.id === 'cal-fitball-finalizar')).toBe(false);
    expect(filterDrills({ kit: { ...bare, items: ['fitball'] } }).some((d) => d.id === 'cal-fitball-finalizar')).toBe(true);
    expect(filterDrills({ phase: 'calentamiento' }).every((d) => d.phase === 'calentamiento')).toBe(true);
  });
  it('el calentamiento del plan tiene un bloque de prevención y otro con balón', () => {
    const plan = planSession({ attendance: 10, durationMin: 90, topics: [] }).map((p) => drillById(p.drillId)!);
    expect(plan[0]).toMatchObject({ phase: 'calentamiento', block: 'prevencion' });
    expect(plan[1]).toMatchObject({ phase: 'calentamiento', block: 'balon' });
  });
  it('el plan solo usa el material que hay', () => {
    const kit: Kit = { items: [], balls: 'few' };
    for (const seed of [0, 1, 2, 3]) {
      const plan = planSession({ attendance: 10, durationMin: 90, topics: ['perdidas'], kit, seed });
      expect(plan.length).toBeGreaterThan(2);
      for (const p of plan) expect(canDoWithKit(drillById(p.drillId)!, kit)).toBe(true);
    }
  });
  it('"Otra propuesta" cambia la combinación sin romper las reglas', () => {
    const plans = [0, 1, 2, 3, 4].map((seed) => planSession({ attendance: 10, durationMin: 90, topics: ['rebote'], seed }));
    expect(new Set(plans.map((p) => p.map((i) => i.drillId).join(','))).size).toBeGreaterThan(1);
    for (const plan of plans) {
      expect(planMinutes(plan)).toBeLessThanOrEqual(90);
      expect(drillById(plan[0].drillId)?.phase).toBe('calentamiento');
      expect(drillById(plan[plan.length - 1].drillId)?.phase).toBe('final');
    }
    expect(seededShuffle([1, 2, 3], 0)).toEqual([1, 2, 3]);
    expect(seededShuffle([1, 2, 3, 4, 5], 7).sort()).toEqual([1, 2, 3, 4, 5]);
  });
});

describe('vídeo sincronizado', () => {
  it('reconoce enlaces de YouTube (normal, corto, directo, shorts), Drive, archivos y mp4', () => {
    expect(parseVideoUrl('https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=10')).toEqual({ kind: 'youtube', id: 'dQw4w9WgXcQ' });
    expect(parseVideoUrl('https://youtu.be/dQw4w9WgXcQ')).toEqual({ kind: 'youtube', id: 'dQw4w9WgXcQ' });
    expect(parseVideoUrl('https://www.youtube.com/live/dQw4w9WgXcQ')).toEqual({ kind: 'youtube', id: 'dQw4w9WgXcQ' });
    expect(parseVideoUrl('https://youtube.com/shorts/dQw4w9WgXcQ')).toEqual({ kind: 'youtube', id: 'dQw4w9WgXcQ' });
    expect(parseVideoUrl('https://drive.google.com/file/d/1AbCdEfGhIjKlMn/view?usp=sharing')).toEqual({ kind: 'drive', id: '1AbCdEfGhIjKlMn' });
    expect(parseVideoUrl('file:///videos/partido.mp4')).toEqual({ kind: 'file', uri: 'file:///videos/partido.mp4' });
    expect(parseVideoUrl('https://ejemplo.com/v/partido.MP4')).toEqual({ kind: 'url', uri: 'https://ejemplo.com/v/partido.MP4' });
    expect(parseVideoUrl('https://ejemplo.com')).toBeNull();
    expect(parseVideoUrl('')).toBeNull();
  });
  it('sincronizar un punto y encontrar cualquier jugada en el vídeo', () => {
    // El salto inicial (18:00:00) se ve en el segundo 95 del vídeo
    const offset = computeOffset(95, '2026-11-28T18:00:00.000Z');
    // Una canasta a las 18:12:30 → 95 + 750 = 845 s, con 4 s de margen → 841
    expect(videoSecondsFor('2026-11-28T18:12:30.000Z', offset)).toBe(841);
    expect(videoSecondsFor('2026-11-28T18:12:30.000Z', offset, 0)).toBe(845);
    // Nunca negativo
    expect(videoSecondsFor('2026-11-28T17:00:00.000Z', offset)).toBe(0);
  });
  it('formato del tiempo del vídeo', () => {
    expect(formatVideoTime(65)).toBe('1:05');
    expect(formatVideoTime(3725)).toBe('1:02:05');
  });
  it('reproductor de YouTube con el vídeo y el control para saltar', () => {
    const html = youtubePlayerHtml('dQw4w9WgXcQ');
    expect(html).toContain('"dQw4w9WgXcQ"');
    expect(html).toContain('window.seekTo');
    expect(html).toContain('playsinline:1');
  });
});

describe('caso integrado: partido con cambios → quintetos y minutos para la imagen', () => {
  it('un partido real produce datos coherentes en todas las salidas', () => {
    const s = computeMatch([lineup(FIVE, 1, 600_000), shot('a', 'fg2', true), periodEnd(1)], CTX);
    expect(s.lineups[0].secs).toBe(600);
    expect(resultCard(s, 4, { a: 'Ana' }).topScorers[0]).toEqual({ name: 'Ana', pts: 2 });
  });
});
