/**
 * Plantillas HTML de los informes PDF (funcionalidad 8). Funciones puras: reciben datos y devuelven
 * HTML → __tests__/pdf-test.ts. La conversión a PDF y el menú Compartir están en share.ts.
 *
 * Las imágenes (escudo, foto) llegan ya como data URI base64: en iOS el PDF no puede leer
 * archivos locales (limitación de WKWebView).
 */
import type { Insight } from '@/lib/stats/analysis';
import type { StatKey } from '@/lib/stats/catalog';
import { visibleColumns } from '@/lib/stats/columns';
import { shotsByZone, ZONE_LABELS, type Zone } from '@/lib/stats/court';
import { formatDiff, type Metric } from '@/lib/stats/reference';
import { compareRows, type RankItem } from '@/lib/stats/charts';
import { valuation, type Box, type ShotPoint } from '@/lib/stats/engine';
import { CHART_CSS, columnsHtml, compareHtml, leadSvgHtml, rankedHtml, ringsHtml, splitHtml } from './charts';

/** Escapa texto para meterlo en HTML */
export function esc(s: string | number | null | undefined): string {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export type TeamHeader = {
  name: string;
  color: string;
  /** "Junior · 2026/27" */
  subtitle: string;
  logoDataUri: string | null;
  coach?: string | null;
};

const page = (title: string, color: string, body: string) => `<!doctype html>
<html lang="es"><head><meta charset="utf-8"><title>${esc(title)}</title>
<style>
  @page { margin: 28px; }
  * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  body { font-family: -apple-system, Roboto, Helvetica, Arial, sans-serif; color: #1A1A1A; font-size: 11px; margin: 0; }
  header { display: flex; align-items: center; gap: 14px; border-bottom: 4px solid ${esc(color)}; padding-bottom: 10px; margin-bottom: 14px; }
  header img { width: 56px; height: 56px; border-radius: 50%; object-fit: cover; }
  .badge { width: 56px; height: 56px; border-radius: 50%; background: ${esc(color)}; color: #fff; display: flex; align-items: center; justify-content: center; font-weight: 800; font-size: 18px; }
  h1 { font-size: 20px; margin: 0; }
  h2 { font-size: 13px; text-transform: uppercase; letter-spacing: 1px; color: #555; margin: 18px 0 6px; }
  .sub { color: #666; font-size: 11px; }
  table { width: 100%; border-collapse: collapse; margin-top: 4px; }
  th, td { padding: 4px 5px; text-align: center; border-bottom: 1px solid #E3E6EA; }
  th { background: #F2F4F7; font-size: 9px; color: #555; }
  td.l, th.l { text-align: left; }
  tr.total td { font-weight: 800; background: #F7F8FA; }
  .score { font-size: 34px; font-weight: 900; text-align: center; margin: 6px 0 2px; }
  .center { text-align: center; }
  .grid { display: flex; flex-wrap: wrap; gap: 6px; }
  .tile { flex: 1 0 18%; border: 1px solid #E3E6EA; border-radius: 6px; padding: 6px; text-align: center; }
  .tile b { display: block; font-size: 16px; }
  ul { margin: 4px 0; padding-left: 16px; }
  li { margin: 3px 0; }
  li.bad { color: #B3261E; } li.good { color: #2E7D32; }
  .photo { width: 90px; height: 90px; border-radius: 50%; object-fit: cover; }
  footer { margin-top: 18px; color: #999; font-size: 9px; text-align: center; }
${CHART_CSS}
</style></head><body>${body}<footer>Generado con Basket Stats · ${esc(new Date().toLocaleDateString('es-ES'))}</footer></body></html>`;

const headerHtml = (t: TeamHeader, title: string) => `
<header>
  ${t.logoDataUri ? `<img src="${t.logoDataUri}" alt="">` : `<div class="badge">${esc(t.name.slice(0, 3).toUpperCase())}</div>`}
  <div><h1>${esc(title)}</h1><div class="sub">${esc(t.name)} · ${esc(t.subtitle)}${t.coach ? ` · Entrenador/a: ${esc(t.coach)}` : ''}</div></div>
</header>`;

export type TableRow = { label: string; box: Box; games?: number };

/** Tabla de estadísticas con las columnas calculables */
export function boxTableHtml(rows: TableRow[], enabled: readonly StatKey[], total?: TableRow, forOpponent = false, firstHeader = 'Jugador'): string {
  const cols = visibleColumns(enabled, forOpponent);
  const tr = (r: TableRow, cls = '') =>
    `<tr class="${cls}"><td class="l">${esc(r.label)}</td>${cols.map((c) => `<td>${esc(c.value(r.box, r.games))}</td>`).join('')}</tr>`;
  return `<table><thead><tr><th class="l">${esc(firstHeader)}</th>${cols.map((c) => `<th>${esc(c.label)}</th>`).join('')}</tr></thead>
<tbody>${rows.map((r) => tr(r)).join('')}${total ? tr(total, 'total') : ''}</tbody></table>`;
}

const insightsHtml = (list: readonly Insight[]) =>
  list.length ? `<ul>${list.map((i) => `<li class="${i.tone}">${esc(i.text)}</li>`).join('')}</ul>` : '<p class="sub">Sin datos suficientes.</p>';

const zonesHtml = (shots: readonly ShotPoint[]) => {
  if (shots.length === 0) return '';
  const z = shotsByZone(shots);
  return `<h2>Tiro por zonas</h2><div class="grid">${(Object.keys(z) as Zone[])
    .map((k) => `<div class="tile"><b>${z[k].made}/${z[k].attempts}</b>${esc(ZONE_LABELS[k])}${z[k].attempts ? ` · ${Math.round((100 * z[k].made) / z[k].attempts)}%` : ''}</div>`)
    .join('')}</div>`;
};

// --- Informe de partido ------------------------------------------------------------

export type MatchReportData = {
  team: TeamHeader;
  opponent: string;
  dateText: string;
  isHome: boolean;
  matchTypeText: string;
  us: Box;
  them: Box;
  periods: { label: string; us: number; them: number }[];
  players: TableRow[];
  opponents: TableRow[];
  opponentMode: 'jugadores' | 'equipo' | 'marcador';
  enabled: readonly StatKey[];
  insights: readonly Insight[];
  shots: readonly ShotPoint[];
  /** Marcador acumulado canasta a canasta (gráfica de evolución) */
  scoreFlow?: readonly { us: number; them: number }[];
};

/** Los que más puntos han hecho, a partir de las filas de la tabla */
const rankFromRows = (rows: readonly TableRow[], limit = 6): RankItem[] =>
  rows
    .filter((r) => r.box.pts > 0)
    .sort((a, b) => b.box.pts - a.box.pts)
    .slice(0, limit)
    .map((r) => ({ key: r.label, label: r.label, value: r.box.pts }));

/** El de más valoración de unas filas (a igualdad, más puntos) */
const bestByValuation = (rows: readonly TableRow[]) =>
  [...rows].filter((r) => r.box.pts || r.box.fg2a || r.box.fg3a || r.box.fta || r.box.oreb || r.box.dreb || r.box.ast || r.box.stl || r.box.tov || r.box.pf).sort((a, b) => valuation(b.box) - valuation(a.box) || b.box.pts - a.box.pts)[0];

/** Jugador destacado por valoración de cada equipo (del rival, solo si se registró por dorsal) */
function standoutsHtml(d: MatchReportData): string {
  const us = bestByValuation(d.players);
  const them = d.opponentMode === 'jugadores' ? bestByValuation(d.opponents) : undefined;
  if (!us && !them) return '';
  const tile = (team: string, r: TableRow) => `<div class="tile"><b>${valuation(r.box)}</b>${esc(team)}: ${esc(r.label)} · ${r.box.pts} pts</div>`;
  return `<h2>Jugador destacado (valoración)</h2><div class="grid">${us ? tile(d.team.name, us) : ''}${them ? tile(d.opponent, them) : ''}</div>`;
}

/** ¿Hay estadística de tiro del rival? */
const hasShots = (b: Box) => b.fg2a + b.fg3a + b.fta > 0;

export function matchReportHtml(d: MatchReportData): string {
  const periodTable = `<table><thead><tr><th class="l"></th>${d.periods.map((p) => `<th>${esc(p.label)}</th>`).join('')}<th>Total</th></tr></thead><tbody>
<tr><td class="l">${esc(d.team.name)}</td>${d.periods.map((p) => `<td>${p.us}</td>`).join('')}<td><b>${d.us.pts}</b></td></tr>
<tr><td class="l">${esc(d.opponent)}</td>${d.periods.map((p) => `<td>${p.them}</td>`).join('')}<td><b>${d.them.pts}</b></td></tr></tbody></table>`;

  const opp =
    d.opponentMode === 'marcador'
      ? '<p class="sub">Del rival solo se registró el marcador.</p>'
      : boxTableHtml(d.opponentMode === 'jugadores' ? d.opponents : [], d.enabled, { label: d.opponent, box: d.them }, true, 'Dorsal');

  const body = `${headerHtml(d.team, `Informe del partido`)}
<p class="center sub">${esc(d.dateText)} · ${d.isHome ? 'Local' : 'Visitante'} · ${esc(d.matchTypeText)}</p>
<div class="score">${esc(d.team.name)} ${d.us.pts} – ${d.them.pts} ${esc(d.opponent)}</div>
<h2>Parciales</h2>${periodTable}
${standoutsHtml(d)}
<h2>Gráficas</h2>
<div class="charts">${ringsHtml(d.us, d.opponentMode === 'marcador' ? null : d.them)}${splitHtml(d.us)}</div>
<div class="charts" style="margin-top:12px">${compareHtml(compareRows(d.us, d.them, d.enabled, d.opponentMode), d.team.name, d.opponent)}${rankedHtml(rankFromRows(d.players), 'Anotadores')}</div>
${d.scoreFlow && d.scoreFlow.length > 1 ? `<div class="charts" style="margin-top:12px">${leadSvgHtml(d.scoreFlow)}</div>` : ''}
<h2>Análisis</h2>${insightsHtml(d.insights)}
<h2>${esc(d.team.name)}</h2>${boxTableHtml(d.players, d.enabled, { label: 'Equipo', box: d.us })}
<h2>${esc(d.opponent)}</h2>${opp}
${zonesHtml(d.shots)}`;
  return page(`${d.team.name} vs ${d.opponent}`, d.team.color, body);
}

// --- Ficha de jugador --------------------------------------------------------------

export type PlayerReportData = {
  team: TeamHeader;
  fullName: string;
  nickname: string | null;
  number: string | null;
  photoDataUri: string | null;
  facts: { label: string; value: string }[];
  seasonName: string;
  games: number;
  total: Box;
  log: { label: string; box: Box }[];
  enabled: readonly StatKey[];
  shots: readonly ShotPoint[];
  notes: string | null;
  /** Comparado con una referencia y puntos débiles (PROYECTO.md §15) */
  comparison?: { title: string; metrics: readonly Metric[]; weakPoints: readonly string[] } | null;
};

const comparisonHtml = (c: PlayerReportData['comparison']) => {
  if (!c) return '';
  const color = (m: Metric) => (m.level === 'arriba' ? '#248A3D' : m.level === 'abajo' ? '#E5302F' : '#6E6E73');
  const word = (m: Metric) => (m.level === 'arriba' ? 'por encima' : m.level === 'abajo' ? 'por debajo' : m.level === 'igual' ? 'parecido' : 'pocos tiros');
  const tiles = c.metrics
    .map(
      (m) =>
        `<div class="tile"><b>${m.pct != null ? `${m.pct}%` : '—'}</b>${esc(m.label)} · ${m.made}/${m.attempts}<br>Referencia ${m.refPct != null ? `${m.refPct}%` : '—'} · <span style="color:${color(m)};font-weight:700">${m.level === 'pocos' ? word(m) : `${formatDiff(m.diff)} ${word(m)}`}</span></div>`,
    )
    .join('');
  return `<h2>${esc(c.title)}</h2><div class="grid">${tiles}</div><h2>Puntos débiles</h2><ul>${c.weakPoints.map((w) => `<li>${esc(w)}</li>`).join('')}</ul>`;
};

export function playerReportHtml(d: PlayerReportData): string {
  const facts = d.facts.map((f) => `<div class="tile"><b>${esc(f.value)}</b>${esc(f.label)}</div>`).join('');
  const body = `${headerHtml(d.team, 'Ficha del jugador')}
<div style="display:flex;gap:16px;align-items:center">
  ${d.photoDataUri ? `<img class="photo" src="${d.photoDataUri}" alt="">` : ''}
  <div><div style="font-size:26px;font-weight:900">${d.number != null ? `#${esc(d.number)} ` : ''}${esc(d.fullName)}</div>
  ${d.nickname ? `<div class="sub">«${esc(d.nickname)}»</div>` : ''}</div>
</div>
<h2>Datos</h2><div class="grid">${facts}</div>
<h2>Temporada ${esc(d.seasonName)} · ${d.games} ${d.games === 1 ? 'partido' : 'partidos'}</h2>
${d.games > 0 ? boxTableHtml([{ label: 'Promedio', box: d.total, games: d.games }], d.enabled, { label: 'Total', box: d.total }, false, '') : '<p class="sub">Todavía no ha jugado partidos esta temporada.</p>'}
${d.games > 0 ? `<h2>Gráficas</h2><div class="charts">${ringsHtml(d.total, null, 'Tiro en la temporada')}${splitHtml(d.total)}</div>` : ''}
${d.log.length > 1 ? `<div class="charts" style="margin-top:12px">${columnsHtml([...d.log].reverse().map((g) => g.box.pts), [...d.log].reverse().map((_, i) => `J${i + 1}`), 'Puntos por partido')}</div>` : ''}
${d.log.length ? `<h2>Partido a partido</h2>${boxTableHtml(d.log, d.enabled, undefined, false, 'Partido')}` : ''}
${zonesHtml(d.shots)}
${comparisonHtml(d.comparison)}
${d.notes ? `<h2>Notas</h2><p>${esc(d.notes)}</p>` : ''}`;
  return page(`Ficha de ${d.fullName}`, d.team.color, body);
}

// --- Informe de temporada ----------------------------------------------------------

export type SeasonReportData = {
  team: TeamHeader;
  seasonName: string;
  games: number;
  wins: number;
  losses: number;
  us: Box;
  them: Box;
  players: TableRow[];
  results: { dateText: string; opponent: string; us: number; them: number }[];
  insights: readonly Insight[];
  enabled: readonly StatKey[];
};

export function seasonReportHtml(d: SeasonReportData): string {
  const results = d.results
    .map((r) => `<tr><td class="l">${esc(r.dateText)}</td><td class="l">${esc(r.opponent)}</td><td>${r.us}-${r.them}</td><td>${r.us > r.them ? 'V' : r.us < r.them ? 'D' : 'E'}</td></tr>`)
    .join('');
  const body = `${headerHtml(d.team, `Temporada ${d.seasonName}`)}
<div class="grid">
  <div class="tile"><b>${d.games}</b>Partidos</div><div class="tile"><b>${d.wins}-${d.losses}</b>Balance</div>
  <div class="tile"><b>${d.games ? (d.us.pts / d.games).toFixed(1).replace('.', ',') : '—'}</b>Pts a favor</div>
  <div class="tile"><b>${d.games ? (d.them.pts / d.games).toFixed(1).replace('.', ',') : '—'}</b>Pts en contra</div>
</div>
<h2>Gráficas</h2>
<div class="charts">${ringsHtml(d.us, hasShots(d.them) ? d.them : null, 'Tiro en la temporada')}${splitHtml(d.us)}</div>
<div class="charts" style="margin-top:12px">${columnsHtml([...d.results].reverse().map((r) => r.us - r.them), [...d.results].reverse().map((_, i) => `J${i + 1}`), 'Diferencia de puntos por partido', true)}${rankedHtml(rankFromRows(d.players), 'Anotadores (puntos totales)')}</div>
<h2>Análisis</h2>${insightsHtml(d.insights)}
<h2>Jugadores (promedios)</h2>${boxTableHtml(d.players, d.enabled)}
<h2>Resultados</h2><table><thead><tr><th class="l">Fecha</th><th class="l">Rival</th><th>Resultado</th><th></th></tr></thead><tbody>${results}</tbody></table>`;
  return page(`Temporada ${d.seasonName}`, d.team.color, body);
}

// --- Plantilla ------------------------------------------------------------------------

export type RosterReportData = {
  team: TeamHeader;
  seasonName: string;
  players: { number: string; name: string; position: string; birth: string; height: string }[];
};

export function rosterHtml(d: RosterReportData): string {
  const rows = d.players
    .map((p) => `<tr><td><b>${esc(p.number)}</b></td><td class="l">${esc(p.name)}</td><td>${esc(p.position)}</td><td>${esc(p.birth)}</td><td>${esc(p.height)}</td></tr>`)
    .join('');
  const body = `${headerHtml(d.team, `Plantilla ${d.seasonName}`)}
<table><thead><tr><th>Dorsal</th><th class="l">Jugador</th><th>Posición</th><th>Nacimiento</th><th>Altura</th></tr></thead><tbody>${rows}</tbody></table>`;
  return page(`Plantilla ${d.team.name}`, d.team.color, body);
}
