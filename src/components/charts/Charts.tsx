import { useEffect, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import {
  CHART_COLORS,
  pointsSplit,
  ratioText,
  ringLength,
  ringOffset,
  shootingMeters,
  type CompareRow,
  type RankItem,
} from '@/lib/stats/charts';
import type { Box } from '@/lib/stats/engine';
import { COLORS, createStyles, RADIUS, SPACING } from '@/theme';

/**
 * Gráficas sencillas del partido (y de la ficha): anillos de % de tiro que se van formando,
 * barra del reparto de puntos, comparativa con el rival y ranking de anotadores.
 * Datos en lib/stats/charts.ts. Con "Reducir movimiento" activado aparecen ya completas.
 */

const DURATION = 900;
const AnimatedCircle = Animated.createAnimatedComponent(Circle);

/** Valor animado de 0 a 1 al aparecer (se salta la animación con "Reducir movimiento") */
function useGrow(delay = 0) {
  const [progress] = useState(() => new Animated.Value(0));
  useEffect(() => {
    let cancelled = false;
    let anim: Animated.CompositeAnimation | null = null;
    AccessibilityInfo.isReduceMotionEnabled()
      .catch(() => false)
      .then((reduce) => {
        if (cancelled) return;
        if (reduce) return progress.setValue(1);
        anim = Animated.timing(progress, { toValue: 1, duration: DURATION, delay, easing: Easing.out(Easing.cubic), useNativeDriver: false });
        anim.start();
      });
    return () => {
      cancelled = true;
      anim?.stop();
    };
  }, [progress, delay]);
  return progress;
}

// --- Anillos de % de tiro ----------------------------------------------------------------

const RING = 92;
const STROKE = 9;

function RingMeter({ label, made, attempts, ratio, rival, delay }: { label: string; made: number; attempts: number; ratio: number | null; rival?: string; delay: number }) {
  const progress = useGrow(delay);
  const r = (RING - STROKE) / 2;
  const len = ringLength(r);
  const offset = progress.interpolate({ inputRange: [0, 1], outputRange: [len, ringOffset(r, ratio ?? 0)] });
  return (
    <View style={styles.ring} accessible accessibilityLabel={`${label}: ${ratioText(ratio)}, ${made} de ${attempts}`}>
      <View style={{ width: RING, height: RING }}>
        <Svg width={RING} height={RING}>
          <Circle cx={RING / 2} cy={RING / 2} r={r} stroke={CHART_COLORS.track} strokeWidth={STROKE} fill="none" />
          {ratio != null && ratio > 0 && (
            <AnimatedCircle
              cx={RING / 2}
              cy={RING / 2}
              r={r}
              stroke={CHART_COLORS.us}
              strokeWidth={STROKE}
              fill="none"
              strokeLinecap="round"
              strokeDasharray={`${len} ${len}`}
              strokeDashoffset={offset}
              rotation={-90}
              origin={`${RING / 2}, ${RING / 2}`}
            />
          )}
        </Svg>
        <View style={styles.ringCenter} pointerEvents="none">
          <Text style={styles.ringValue}>{ratioText(ratio)}</Text>
        </View>
      </View>
      <Text style={styles.ringLabel}>{label}</Text>
      <Text style={styles.ringSub}>
        {made}/{attempts}
      </Text>
      {rival && <Text style={styles.ringSub}>Rival {rival}</Text>}
    </View>
  );
}

/** Tres anillos: % de tiros de 2, triples y tiros libres (con el % del rival debajo si se registró) */
export function ShootingRings({ box, rival }: { box: Box; rival?: Box | null }) {
  const ours = shootingMeters(box);
  const theirs = rival ? shootingMeters(rival) : null;
  return (
    <View style={styles.rings}>
      {ours.map((m, i) => (
        <RingMeter key={m.key} label={m.label} made={m.made} attempts={m.attempts} ratio={m.ratio} rival={theirs ? ratioText(theirs[i].ratio) : undefined} delay={i * 120} />
      ))}
    </View>
  );
}

// --- Reparto de puntos -------------------------------------------------------------------

/** Barra segmentada: cuántos puntos llegan de 2, de 3 y de tiros libres */
export function PointsSplitBar({ box }: { box: Box }) {
  const progress = useGrow();
  const parts = pointsSplit(box);
  const total = parts.reduce((s, p) => s + p.points, 0);
  if (total === 0) return <Text style={styles.muted}>Todavía no hay puntos.</Text>;
  const width = progress.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] });
  return (
    <View style={styles.splitBox}>
      <Animated.View style={[styles.splitTrack, { width }]}>
        {parts
          .filter((p) => p.points > 0)
          .map((p) => (
            <View key={p.key} style={[styles.segment, { flex: p.share, backgroundColor: p.color }]}>
              {p.share >= 0.12 && <Text style={styles.segmentText}>{Math.round(p.share * 100)}%</Text>}
            </View>
          ))}
      </Animated.View>
      <View style={styles.legend}>
        {parts.map((p) => (
          <View key={p.key} style={styles.legendItem}>
            <View style={[styles.swatch, { backgroundColor: p.color }]} />
            <Text style={styles.legendText}>
              {p.label} <Text style={styles.legendValue}>{p.points} pts</Text>
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
}

// --- Comparativa con el rival ------------------------------------------------------------

/**
 * Cada estadística en una fila: nuestra barra crece hacia la izquierda y la del rival hacia la
 * derecha, en la misma escala dentro de la fila. Los números van siempre escritos.
 */
export function CompareBars({ rows, usName, themName }: { rows: readonly CompareRow[]; usName: string; themName: string }) {
  const progress = useGrow();
  if (rows.length === 0) return null;
  return (
    <View style={styles.compare}>
      <View style={styles.legend}>
        <View style={styles.legendItem}>
          <View style={[styles.swatch, { backgroundColor: CHART_COLORS.us }]} />
          <Text style={styles.legendText} numberOfLines={1}>
            {usName}
          </Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.swatch, { backgroundColor: CHART_COLORS.them }]} />
          <Text style={styles.legendText} numberOfLines={1}>
            {themName}
          </Text>
        </View>
      </View>
      {rows.map((r) => {
        const max = Math.max(r.us, r.them, 1);
        const grow = (v: number) => progress.interpolate({ inputRange: [0, 1], outputRange: ['0%', `${(v / max) * 100}%`] });
        return (
          <View key={r.key} style={styles.compareRow} accessible accessibilityLabel={`${r.label}: ${r.us} a ${r.them}`}>
            <Text style={styles.compareLabel}>{r.label}</Text>
            <View style={styles.compareBars}>
              <Text style={[styles.compareValue, r.us > r.them && styles.bold]}>{r.us}</Text>
              <View style={[styles.half, styles.halfLeft]}>
                <Animated.View style={[styles.bar, { width: grow(r.us), backgroundColor: CHART_COLORS.us }]} />
              </View>
              <View style={styles.half}>
                <Animated.View style={[styles.bar, { width: grow(r.them), backgroundColor: CHART_COLORS.them }]} />
              </View>
              <Text style={[styles.compareValue, r.them > r.us && styles.bold]}>{r.them}</Text>
            </View>
          </View>
        );
      })}
    </View>
  );
}

// --- Ranking ------------------------------------------------------------------------------

/** Barras horizontales ordenadas (p. ej. puntos por jugador), un solo color */
export function RankedBars({ items, unit = 'pts' }: { items: readonly RankItem[]; unit?: string }) {
  const progress = useGrow();
  if (items.length === 0) return <Text style={styles.muted}>Sin datos todavía.</Text>;
  const max = Math.max(...items.map((i) => i.value), 1);
  return (
    <View style={styles.compare}>
      {items.map((it) => (
        <View key={it.key} style={styles.rankRow} accessible accessibilityLabel={`${it.label}: ${it.value} ${unit}`}>
          <Text style={styles.rankLabel} numberOfLines={1}>
            {it.label}
          </Text>
          <View style={styles.rankTrack}>
            <Animated.View
              style={[styles.bar, { backgroundColor: CHART_COLORS.us, width: progress.interpolate({ inputRange: [0, 1], outputRange: ['0%', `${(it.value / max) * 100}%`] }) }]}
            />
          </View>
          <Text style={styles.rankValue}>{it.value}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = createStyles({
  muted: {
    color: COLORS.textMuted,
    fontSize: 15,
  },
  rings: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    gap: SPACING.sm,
    padding: SPACING.md,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.surface,
  },
  ring: {
    alignItems: 'center',
    flex: 1,
    gap: 2,
  },
  ringCenter: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ringValue: {
    color: COLORS.text,
    fontSize: 20,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  ringLabel: {
    color: COLORS.text,
    fontSize: 13,
    fontWeight: '600',
    marginTop: SPACING.xs,
  },
  ringSub: {
    color: COLORS.textMuted,
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
  splitBox: {
    gap: SPACING.sm,
    padding: SPACING.md,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.surface,
  },
  splitTrack: {
    flexDirection: 'row',
    height: 28,
    gap: 2,
    overflow: 'hidden',
  },
  segment: {
    borderRadius: 4,
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 4,
  },
  segmentText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  legend: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.md,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexShrink: 1,
  },
  swatch: {
    width: 10,
    height: 10,
    borderRadius: 3,
  },
  legendText: {
    color: COLORS.textMuted,
    fontSize: 13,
    flexShrink: 1,
  },
  legendValue: {
    color: COLORS.text,
    fontWeight: '600',
  },
  compare: {
    gap: SPACING.md,
    padding: SPACING.md,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.surface,
  },
  compareRow: {
    gap: 4,
  },
  compareLabel: {
    color: COLORS.textMuted,
    fontSize: 13,
    textAlign: 'center',
  },
  compareBars: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  compareValue: {
    width: 32,
    textAlign: 'center',
    color: COLORS.text,
    fontSize: 15,
    fontVariant: ['tabular-nums'],
  },
  bold: {
    fontWeight: '700',
  },
  half: {
    flex: 1,
    height: 8,
    flexDirection: 'row',
  },
  halfLeft: {
    justifyContent: 'flex-end',
  },
  bar: {
    height: 8,
    borderRadius: 4,
  },
  rankRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  rankLabel: {
    width: 110,
    color: COLORS.text,
    fontSize: 13,
  },
  rankTrack: {
    flex: 1,
    height: 8,
    flexDirection: 'row',
  },
  rankValue: {
    width: 28,
    textAlign: 'right',
    color: COLORS.text,
    fontSize: 13,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
});
