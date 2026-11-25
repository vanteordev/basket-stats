/**
 * Gráficas de los informes PDF (pedido por el usuario el 2026-11-25): las mismas que en la app, pero
 * dibujadas fijas en SVG/HTML. Funciones puras → __tests__/charts-test.ts.
 * Los datos salen de lib/stats/charts.ts; los colores, de CHART_COLORS.
 */
import { CHART_COLORS, pointsSplit, ratioText, ringLength, ringOffset, shootingMeters, type CompareRow, type RankItem } from '@/lib/stats/charts';
import type { Box } from '@/lib/stats/engine';

const esc = (s: string | number) =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

/** Estilos de las gráficas (se añaden a la hoja de estilos del informe) */
export const CHART_CSS = `
  .charts { display: flex; gap: 12px; flex-wrap: wrap; }
  .chart { flex: 1 1 240px; border: 1px solid #E3E6EA; border-radius: 8px; padding: 10px; page-break-inside: avoid; break-inside: avoid; }
  .chart h3 { margin: 0 0 8px; font-size: 10px; text-transform: uppercase; letter-spacing: 1px; color: #555; }
  .rings { display: flex; justify-content: space-around; text-align: center; }
  .rings .lbl { font-size: 10px; font-weight: 600; margin-top: 2px; }
  .rings .sub { font-size: 9px; color: #666; }
  .split { display: flex; gap: 2px; height: 22px; }
  .split div { border-radius: 3px; color: #fff; font-size: 9px; font-weight: 700; display: flex; align-items: center; justify-content: center; }
  .legend { display: flex; gap: 12px; flex-wrap: wrap; margin-top: 6px; font-size: 9px; color: #555; }
  .legend i { display: inline-block; width: 8px; height: 8px; border-radius: 2px; margin-right: 4px; vertical-align: middle; }
  .cmp { margin-top: 6px; }
  .cmp .lbl { text-align: center; font-size: 9px; color: #666; }
  .cmp .row { display: flex; align-items: center; gap: 6px; }
  .cmp .v { width: 22px; text-align: center; font-size: 10px; }
  .cmp .h { flex: 1; height: 6px; display: flex; }
  .cmp .h.l { justify-content: flex-end; }
  .cmp .b { height: 6px; border-radius: 3px; }
  .rank { display: flex; align-items: center; gap: 6px; margin: 3px 0; font-size: 10px; }
  .rank .n { width: 90px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .rank .h { flex: 1; height: 6px; display: flex; }
  .rank .b { height: 6px; border-radius: 3px; background: ${CHART_COLORS.us}; }
  .rank .v { width: 22px; text-align: right; font-weight: 600; }
`;

const card = (title: string, body: string) => `<div class="chart"><h3>${esc(title)}</h3>${body}</div>`;

/** Un anillo de % de tiro */
export function ringSvg(ratio: number | null, size = 64): string {
  const stroke = 7;
  const r = (size - stroke) / 2;
  const c = size / 2;
  const len = ringLength(r);
  const arc =
    ratio != null && ratio > 0
      ? `<circle cx="${c}" cy="${c}" r="${r}" fill="none" stroke="${CHART_COLORS.us}" stroke-width="${stroke}" stroke-linecap="round" stroke-dasharray="${len.toFixed(2)} ${len.toFixed(2)}" stroke-dashoffset="${ringOffset(r, ratio).toFixed(2)}" transform="rotate(-90 ${c} ${c})"/>`
      : '';
  return `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}"><circle cx="${c}" cy="${c}" r="${r}" fill="none" stroke="${CHART_COLORS.track}" stroke-width="${stroke}"/>${arc}<text x="${c}" y="${c + 4}" text-anchor="middle" font-size="13" font-weight="700" fill="#1A1A1A">${ratioText(ratio)}</text></svg>`;
}

/** Anillos de tiros de 2, triples y tiros libres (con el % del rival si se registró) */
export function ringsHtml(box: Box, rival?: Box | null, title = 'Tiro'): string {
  const theirs = rival ? shootingMeters(rival) : null;
  const items = shootingMeters(box)
    .map(
      (m, i) =>
        `<div>${ringSvg(m.ratio)}<div class="lbl">${esc(m.label)}</div><div class="sub">${m.made}/${m.attempts}${theirs ? ` · Rival ${ratioText(theirs[i].ratio)}` : ''}</div></div>`,
    )
    .join('');
  return card(title, `<div class="rings">${items}</div>`);
}

/** Barra del reparto de puntos (de 2, de 3, tiros libres) */
export function splitHtml(box: Box): string {
  const parts = pointsSplit(box);
  if (parts.every((p) => p.points === 0)) return '';
  const bar = parts
    .filter((p) => p.points > 0)
    .map((p) => `<div style="flex:${p.share.toFixed(4)};background:${p.color}">${p.share >= 0.12 ? `${Math.round(p.share * 100)}%` : ''}</div>`)
    .join('');
  const legend = parts.map((p) => `<span><i style="background:${p.color}"></i>${esc(p.label)} <b>${p.points} pts</b></span>`).join('');
  return card('De dónde salen los puntos', `<div class="split">${bar}</div><div class="legend">${legend}</div>`);
}

/** Comparativa con el rival: nuestra barra hacia la izquierda, la del rival hacia la derecha */
export function compareHtml(rows: readonly CompareRow[], usName: string, themName: string): string {
  if (rows.length === 0) return '';
  const legend = `<div class="legend"><span><i style="background:${CHART_COLORS.us}"></i>${esc(usName)}</span><span><i style="background:${CHART_COLORS.them}"></i>${esc(themName)}</span></div>`;
  const body = rows
    .map((r) => {
      const max = Math.max(r.us, r.them, 1);
      const w = (v: number) => ((v / max) * 100).toFixed(1);
      return `<div class="cmp"><div class="lbl">${esc(r.label)}</div><div class="row"><span class="v">${r.us > r.them ? `<b>${r.us}</b>` : r.us}</span><span class="h l"><span class="b" style="width:${w(r.us)}%;background:${CHART_COLORS.us}"></span></span><span class="h"><span class="b" style="width:${w(r.them)}%;background:${CHART_COLORS.them}"></span></span><span class="v">${r.them > r.us ? `<b>${r.them}</b>` : r.them}</span></div></div>`;
    })
    .join('');
  return card(`Comparativa con ${themName}`, legend + body);
}

/** Ranking en barras horizontales (anotadores) */
export function rankedHtml(items: readonly RankItem[], title: string): string {
  if (items.length === 0) return '';
  const max = Math.max(...items.map((i) => i.value), 1);
  const body = items
    .map((i) => `<div class="rank"><span class="n">${esc(i.label)}</span><span class="h"><span class="b" style="width:${((i.value / max) * 100).toFixed(1)}%"></span></span><span class="v">${i.value}</span></div>`)
    .join('');
  return card(title, body);
}

/** Evolución de la diferencia en el marcador (línea) */
export function leadSvgHtml(flow: readonly { us: number; them: number }[]): string {
  if (flow.length < 2) return '';
  const w = 500;
  const h = 110;
  const diffs = [0, ...flow.map((f) => f.us - f.them)];
  const max = Math.max(5, ...diffs.map(Math.abs));
  const pts = diffs.map((d, i) => `${((i / (diffs.length - 1)) * w).toFixed(1)},${(h / 2 - (d / max) * (h / 2 - 8)).toFixed(1)}`).join(' ');
  const svg = `<svg width="100%" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" style="height:${h}px"><line x1="0" y1="${h / 2}" x2="${w}" y2="${h / 2}" stroke="#C6C6C8" stroke-width="1"/><polyline points="${pts}" fill="none" stroke="${CHART_COLORS.us}" stroke-width="2" vector-effect="non-scaling-stroke"/></svg>`;
  return card('Evolución del marcador', `<div class="legend"><span>Arriba: a favor (máx. +${max})</span><span>Abajo: en contra</span></div>${svg}`);
}

/**
 * Columnas por partido. Con `signed`, las positivas en verde y las negativas en rojo (diferencia de
 * puntos: bien o mal); si no, todas en el naranja del equipo. El valor va escrito en cada columna.
 */
export function columnsHtml(values: readonly number[], labels: readonly string[], title: string, signed = false): string {
  if (values.length === 0) return '';
  const w = 420;
  const h = 140;
  const max = Math.max(1, ...values.map(Math.abs));
  const hasNeg = signed && values.some((v) => v < 0);
  const base = hasNeg ? h / 2 : h - 16;
  const scale = (hasNeg ? h / 2 - 28 : h - 34) / max;
  const bw = w / values.length;
  const barW = Math.max(3, Math.min(28, bw * 0.6));
  const bars = values
    .map((v, i) => {
      const bh = Math.max(Math.abs(v) * scale, 1);
      const x = i * bw + (bw - barW) / 2;
      const y = v >= 0 ? base - bh : base;
      const color = signed ? (v >= 0 ? CHART_COLORS.good : CHART_COLORS.bad) : CHART_COLORS.us;
      const ty = v >= 0 ? y - 4 : y + bh + 12;
      const text = values.length <= 20 ? `<text x="${(x + barW / 2).toFixed(1)}" y="${ty.toFixed(1)}" text-anchor="middle" font-size="11" fill="#555">${signed && v > 0 ? `+${v}` : v}</text>` : '';
      return `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${barW.toFixed(1)}" height="${bh.toFixed(1)}" rx="2" fill="${color}"/>${text}`;
    })
    .join('');
  const axis = hasNeg ? `<line x1="0" y1="${base}" x2="${w}" y2="${base}" stroke="#C6C6C8" stroke-width="1"/>` : '';
  const ticks =
    values.length <= 20
      ? labels.map((l, i) => `<text x="${(i * bw + bw / 2).toFixed(1)}" y="${h - 2}" text-anchor="middle" font-size="10" fill="#888">${esc(l)}</text>`).join('')
      : '';
  return card(title, `<svg width="100%" viewBox="0 0 ${w} ${h}">${axis}${bars}${ticks}</svg>`);
}
