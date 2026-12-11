import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Svg, { Line, Polyline, Text as SvgText } from 'react-native-svg';
import Ionicons from '@expo/vector-icons/Ionicons';
import Court from '@/components/Court';
import { ChipGroup } from '@/components/form';
import type { Insight } from '@/lib/stats/analysis';
import type { StatKey } from '@/lib/stats/catalog';
import { visibleColumns } from '@/lib/stats/columns';
import { shotsByZone, ZONE_LABELS, type Zone } from '@/lib/stats/court';
import { formatMinutes, type Box, type LineupStats, type ShotPoint } from '@/lib/stats/engine';
import { formatDiff, type Level, type Metric } from '@/lib/stats/reference';
import { COLORS, createStyles, MAX_CONTENT_WIDTH, RADIUS, SPACING } from '@/theme';

// --- Box score -------------------------------------------------------------------

export type BoxRow = { key: string; label: string; sublabel?: string; box: Box; games?: number; onPress?: () => void };

type BoxTableProps = {
  rows: BoxRow[];
  total?: BoxRow;
  enabled: readonly StatKey[];
  forOpponent?: boolean;
};

/** Tabla de estadísticas con scroll horizontal. Solo columnas calculables. */
export function BoxScoreTable({ rows, total, enabled, forOpponent }: BoxTableProps) {
  const columns = visibleColumns(enabled, forOpponent);
  const [sortKey, setSortKey] = useState<string | null>(null);
  const sorted = sortKey ? [...rows].sort((a, b) => columns.find((c) => c.key === sortKey)!.sort(b.box) - columns.find((c) => c.key === sortKey)!.sort(a.box)) : rows;

  const renderRow = (r: BoxRow, isTotal = false) => (
    <Pressable key={r.key} onPress={r.onPress} disabled={!r.onPress} style={[styles.tr, isTotal && styles.trTotal]}>
      <View style={styles.nameCell}>
        <Text style={[styles.name, isTotal && styles.bold]} numberOfLines={1}>
          {r.label}
        </Text>
        {r.sublabel && <Text style={styles.sub}>{r.sublabel}</Text>}
      </View>
      {columns.map((c) => (
        <Text key={c.key} style={[styles.td, isTotal && styles.bold]}>
          {c.value(r.box, r.games)}
        </Text>
      ))}
    </Pressable>
  );

  return (
    <View style={styles.tableBox}>
      <ScrollView horizontal showsHorizontalScrollIndicator>
        <View>
          <View style={[styles.tr, styles.thead]}>
            <Text style={[styles.nameCell, styles.th]}>{forOpponent ? 'Dorsal' : 'Jugador'}</Text>
            {columns.map((c) => (
              <Pressable key={c.key} onPress={() => setSortKey((k) => (k === c.key ? null : c.key))} accessibilityLabel={`Ordenar por ${c.title}`}>
                <Text style={[styles.th, styles.td, sortKey === c.key && { color: COLORS.primary }]}>{c.label}</Text>
              </Pressable>
            ))}
          </View>
          {sorted.map((r) => renderRow(r))}
          {total && renderRow(total, true)}
        </View>
      </ScrollView>
      <Text style={styles.legend}>{columns.map((c) => `${c.label}: ${c.title}`).join(' · ')}. Toca una columna para ordenar.</Text>
    </View>
  );
}

// --- Parciales --------------------------------------------------------------------

export function PeriodTable({
  periods,
  labels,
  usName,
  themName,
}: {
  periods: { period: number; us: number; them: number }[];
  labels: (p: number) => string;
  usName: string;
  themName: string;
}) {
  const totalUs = periods.reduce((s, p) => s + p.us, 0);
  const totalThem = periods.reduce((s, p) => s + p.them, 0);
  return (
    <View style={styles.tableBox}>
      <ScrollView horizontal>
        <View>
          <View style={[styles.tr, styles.thead]}>
            <Text style={[styles.nameCell, styles.th]}> </Text>
            {periods.map((p) => (
              <Text key={p.period} style={[styles.th, styles.td]}>
                {labels(p.period)}
              </Text>
            ))}
            <Text style={[styles.th, styles.td]}>Total</Text>
          </View>
          {(['us', 'them'] as const).map((side) => (
            <View key={side} style={styles.tr}>
              <Text style={[styles.nameCell, styles.name]} numberOfLines={1}>
                {side === 'us' ? usName : themName}
              </Text>
              {periods.map((p) => (
                <Text key={p.period} style={[styles.td, p[side] > p[side === 'us' ? 'them' : 'us'] && styles.bold]}>
                  {p[side]}
                </Text>
              ))}
              <Text style={[styles.td, styles.bold]}>{side === 'us' ? totalUs : totalThem}</Text>
            </View>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

// --- Análisis -----------------------------------------------------------------------

const TONE = {
  bad: { icon: 'alert-circle', color: COLORS.danger },
  good: { icon: 'checkmark-circle', color: COLORS.success },
  info: { icon: 'information-circle', color: COLORS.textMuted },
} as const;

const LEVEL: Record<Level, { icon: React.ComponentProps<typeof Ionicons>['name']; color: string; bg: string; text: string }> = {
  arriba: { icon: 'arrow-up-circle', color: COLORS.success, bg: 'rgba(36,138,61,0.12)', text: 'por encima' },
  abajo: { icon: 'arrow-down-circle', color: COLORS.danger, bg: 'rgba(229,48,47,0.12)', text: 'por debajo' },
  igual: { icon: 'remove-circle-outline', color: COLORS.textMuted, bg: COLORS.surface, text: 'parecido' },
  pocos: { icon: 'ellipsis-horizontal-circle-outline', color: COLORS.textMuted, bg: COLORS.surface, text: 'pocos tiros' },
};

/**
 * Mapa de calor por zonas frente a una referencia (PROYECTO.md §15): verde si está por encima, rojo
 * si está por debajo, y siempre la cifra, la diferencia escrita y un icono (el color nunca va solo).
 */
export function ReferenceGrid({ metrics, refLabel }: { metrics: readonly Metric[]; refLabel: string }) {
  return (
    <View style={styles.zones}>
      {metrics.map((m) => {
        const l = LEVEL[m.level];
        return (
          <View
            key={m.id}
            style={[styles.zone, { backgroundColor: l.bg }]}
            accessible
            accessibilityLabel={`${m.label}: ${m.pct ?? 0}%, ${m.made} de ${m.attempts}. ${refLabel}: ${m.refPct ?? 0}%. ${l.text}`}
          >
            <Text style={styles.zoneLabel}>{m.label}</Text>
            <Text style={styles.zoneValue}>{m.pct != null ? `${m.pct}%` : '—'}</Text>
            <Text style={styles.zoneLabel}>
              {m.made}/{m.attempts} · {refLabel} {m.refPct != null ? `${m.refPct}%` : '—'}
            </Text>
            <View style={styles.refDiff}>
              <Ionicons name={l.icon} size={15} color={l.color} />
              <Text style={[styles.zonePct, { color: l.color }]}>{m.level === 'pocos' ? l.text : `${formatDiff(m.diff)} · ${l.text}`}</Text>
            </View>
          </View>
        );
      })}
    </View>
  );
}

export function InsightList({ insights, empty }: { insights: readonly Insight[]; empty?: string }) {
  if (insights.length === 0) return <Text style={styles.muted}>{empty ?? 'Sin datos suficientes para el análisis.'}</Text>;
  return (
    <View style={styles.insights}>
      {insights.map((i) => (
        <View key={i.id} style={styles.insight}>
          <Ionicons name={TONE[i.tone].icon} size={20} color={TONE[i.tone].color} />
          <Text style={styles.insightText}>{i.text}</Text>
        </View>
      ))}
    </View>
  );
}

// --- Quintetos ----------------------------------------------------------------------

export function LineupList({ lineups, name, limit = 8 }: { lineups: readonly LineupStats[]; name: (id: string) => string; limit?: number }) {
  const list = lineups.filter((l) => l.secs >= 30).slice(0, limit);
  if (list.length === 0) return <Text style={styles.muted}>Sin quintetos todavía (hacen falta cambios registrados).</Text>;
  return (
    <View style={styles.insights}>
      {list.map((l) => {
        const diff = l.ptsFor - l.ptsAgainst;
        return (
          <View key={l.ids.join('|')} style={styles.lineup}>
            <Text style={styles.lineupNames}>{l.ids.map(name).join(', ')}</Text>
            <Text style={styles.lineupMeta}>
              {formatMinutes(l.secs)} min · {l.ptsFor}-{l.ptsAgainst} ·{' '}
              <Text style={{ color: diff > 0 ? COLORS.success : diff < 0 ? COLORS.danger : COLORS.textMuted, fontWeight: '800' }}>
                {diff > 0 ? `+${diff}` : diff}
              </Text>
            </Text>
          </View>
        );
      })}
    </View>
  );
}

// --- Mapa de tiro --------------------------------------------------------------------

export function ShotChart({ shots, filters }: { shots: readonly ShotPoint[]; filters?: { value: string; label: string; match: (s: ShotPoint) => boolean }[] }) {
  const { width } = useWindowDimensions();
  const [filter, setFilter] = useState<string>('todos');
  const courtWidth = Math.min(width - SPACING.lg * 2, MAX_CONTENT_WIDTH);
  const active = filters?.find((f) => f.value === filter);
  const visible = active ? shots.filter(active.match) : shots;
  const zones = shotsByZone(visible);

  return (
    <View style={styles.insights}>
      {filters && filters.length > 0 && (
        <ChipGroup options={[{ value: 'todos', label: 'Todos' }, ...filters.map((f) => ({ value: f.value, label: f.label }))]} value={filter} onChange={(v) => setFilter(v ?? 'todos')} />
      )}
      {shots.length === 0 ? (
        <Text style={styles.muted}>Todavía no hay tiros con posición.</Text>
      ) : (
        <>
          <Court width={courtWidth} shots={visible} />
          <View style={styles.shotLegend}>
            <View style={[styles.legendDot, { backgroundColor: COLORS.success }]} />
            <Text style={styles.muted}>Anotado</Text>
            <Text style={[styles.legendCross, { color: COLORS.danger }]}>×</Text>
            <Text style={styles.muted}>Fallado</Text>
          </View>
          <View style={styles.zones}>
            {(Object.keys(zones) as Zone[]).map((z) => (
              <View key={z} style={styles.zone}>
                <Text style={styles.zoneValue}>
                  {zones[z].made}/{zones[z].attempts}
                </Text>
                <Text style={styles.zoneLabel}>{ZONE_LABELS[z]}</Text>
                <Text style={styles.zonePct}>{zones[z].attempts ? `${Math.round((100 * zones[z].made) / zones[z].attempts)}%` : '—'}</Text>
              </View>
            ))}
          </View>
        </>
      )}
    </View>
  );
}

// --- Gráficas sencillas ----------------------------------------------------------------

/** Evolución de la diferencia en el marcador */
export function LeadChart({ flow }: { flow: readonly { us: number; them: number }[] }) {
  const { width } = useWindowDimensions();
  const w = Math.min(width - SPACING.lg * 2, MAX_CONTENT_WIDTH);
  const h = 120;
  if (flow.length < 2) return <Text style={styles.muted}>Sin canastas suficientes para la gráfica.</Text>;
  const diffs = [0, ...flow.map((f) => f.us - f.them)];
  const max = Math.max(5, ...diffs.map(Math.abs));
  const pts = diffs.map((d, i) => `${(i / (diffs.length - 1)) * w},${h / 2 - (d / max) * (h / 2 - 8)}`).join(' ');
  return (
    <Svg width={w} height={h}>
      <Line x1={0} y1={h / 2} x2={w} y2={h / 2} stroke={COLORS.border} strokeWidth={1} />
      <Polyline points={pts} fill="none" stroke={COLORS.primary} strokeWidth={2.5} />
      <SvgText x={4} y={12} fontSize={10} fill={COLORS.textMuted}>
        +{max} a favor
      </SvgText>
      <SvgText x={4} y={h - 4} fontSize={10} fill={COLORS.textMuted}>
        −{max} en contra
      </SvgText>
    </Svg>
  );
}

/** Barras sencillas (p. ej. puntos por partido); positivas y negativas */
export function BarChart({ values, labels, color = COLORS.primary }: { values: number[]; labels?: string[]; color?: string }) {
  const { width } = useWindowDimensions();
  const w = Math.min(width - SPACING.lg * 2, MAX_CONTENT_WIDTH);
  const h = 130;
  if (values.length === 0) return <Text style={styles.muted}>Sin datos.</Text>;
  const max = Math.max(1, ...values.map(Math.abs));
  const hasNeg = values.some((v) => v < 0);
  const base = hasNeg ? h / 2 : h - 16;
  const scale = (hasNeg ? h / 2 - 14 : h - 30) / max;
  const bw = w / values.length;
  return (
    <Svg width={w} height={h}>
      {hasNeg && <Line x1={0} y1={base} x2={w} y2={base} stroke={COLORS.border} />}
      {values.map((v, i) => {
        const bh = Math.abs(v) * scale;
        const y = v >= 0 ? base - bh : base;
        return (
          <Line
            key={i}
            x1={i * bw + bw / 2}
            x2={i * bw + bw / 2}
            y1={y}
            y2={y + Math.max(bh, 1)}
            stroke={v < 0 ? COLORS.danger : color}
            strokeWidth={Math.max(4, bw * 0.6)}
          />
        );
      })}
      {labels?.map((l, i) => (
        <SvgText key={i} x={i * bw + bw / 2} y={h - 2} fontSize={9} fill={COLORS.textMuted} textAnchor="middle">
          {l}
        </SvgText>
      ))}
    </Svg>
  );
}

/** Bloque con título */
export function Block({ title, children, right }: { title: string; children: React.ReactNode; right?: React.ReactNode }) {
  return (
    <View style={styles.block}>
      <View style={styles.blockHead}>
        <Text style={styles.blockTitle}>{title}</Text>
        {right}
      </View>
      {children}
    </View>
  );
}

const CELL = 52;
const NAME = 120;

const styles = createStyles({
  shotLegend: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  legendDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginLeft: 2,
  },
  legendCross: {
    fontSize: 17,
    fontWeight: '700',
    marginLeft: SPACING.sm,
  },
  tableBox: {
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: 'hidden',
  },
  tr: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 40,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.border,
  },
  thead: {
    minHeight: 34,
  },
  trTotal: {
    backgroundColor: COLORS.surfacePressed,
  },
  nameCell: {
    width: NAME,
    paddingHorizontal: SPACING.sm,
  },
  th: {
    color: COLORS.textMuted,
    fontSize: 11,
    fontWeight: '800',
  },
  td: {
    width: CELL,
    textAlign: 'center',
    color: COLORS.text,
    fontSize: 13,
    fontVariant: ['tabular-nums'],
  },
  name: {
    color: COLORS.text,
    fontSize: 13,
    fontWeight: '600',
  },
  sub: {
    color: COLORS.textMuted,
    fontSize: 11,
  },
  bold: {
    fontWeight: '800',
  },
  legend: {
    color: COLORS.textMuted,
    fontSize: 11,
    padding: SPACING.sm,
  },
  muted: {
    color: COLORS.textMuted,
    fontSize: 14,
  },
  insights: {
    gap: SPACING.sm,
  },
  insight: {
    flexDirection: 'row',
    gap: SPACING.sm,
    alignItems: 'flex-start',
  },
  insightText: {
    flex: 1,
    color: COLORS.text,
    fontSize: 15,
    lineHeight: 21,
  },
  lineup: {
    padding: SPACING.sm,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.surface,
    gap: 2,
  },
  lineupNames: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: '700',
  },
  lineupMeta: {
    color: COLORS.textMuted,
    fontSize: 13,
  },
  zones: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
  },
  zone: {
    flexGrow: 1,
    flexBasis: '45%',
    padding: SPACING.sm,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
  },
  zoneValue: {
    color: COLORS.text,
    fontSize: 18,
    fontWeight: '800',
  },
  zoneLabel: {
    color: COLORS.textMuted,
    fontSize: 12,
  },
  refDiff: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
  },
  zonePct: {
    color: COLORS.primary,
    fontSize: 13,
    fontWeight: '700',
  },
  block: {
    gap: SPACING.sm,
  },
  blockHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  blockTitle: {
    color: COLORS.textMuted,
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
});
