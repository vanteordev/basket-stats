import { useMemo } from 'react';
import { Pressable, Text, View, type GestureResponderEvent } from 'react-native';
import Svg, { Circle, G, Line, Path, Rect } from 'react-native-svg';
import Ionicons from '@expo/vector-icons/Ionicons';
import { readableTextColor } from '@/lib/colors';
import { CORNER_TOP, COURT } from '@/lib/stats/court';
import {
  aspectOf,
  courtToScreen,
  DRAW,
  FULL,
  MARGIN,
  otherEnd,
  screenToCourt,
  WIDEN,
  type CourtOrientation,
  type End,
  type ShotSpot,
} from '@/lib/stats/fullCourt';
import { COLORS, createStyles, RADIUS, SPACING } from '@/theme';

/** Unidades del dibujo por metro */
const S = 10;
const VW = DRAW.w * S;
const VH = DRAW.h * S;

/** Parqué: tablas de 30 cm a lo largo del campo, en tres tonos, con juntas escalonadas */
const WOOD_TONES = ['#C8955A', '#BF8A50', '#CD9C62'];
const APRON = '#6B4424';
const LINE = '#FFFFFF';
const LINE_SHADOW = 'rgba(40,20,0,0.35)';
const RIM = '#FF6A00';
const RIVAL_KEY = '#5B6B7F';

/** Punto del campo (metros) → unidades del dibujo horizontal */
const P = (l: number, a: number) => [(l + MARGIN) * S, (a * WIDEN + MARGIN) * S] as const;

type Props = {
  /** Espacio disponible (incluye la fila de nombres) */
  maxWidth: number;
  maxHeight: number;
  orientation: CourtOrientation;
  /** Canasta que atacamos ahora */
  ourEnd: End;
  ourName: string;
  ourColor: string;
  rivalName: string;
  /** Punto tocado pendiente de confirmar */
  spot?: ShotSpot | null;
  onTap: (l: number, a: number) => void;
  /** Cambiar de lado (si empezasteis atacando la otra canasta) */
  onSwap?: () => void;
};

const LABEL_ROW = 30;

/**
 * Campo completo FIBA para apuntar los tiros en el partido en directo: suelo de parqué, líneas
 * reglamentarias blancas y la zona de cada canasta pintada (la nuestra con el color del equipo).
 * Encima (y debajo en vertical) se indica qué equipo ataca cada canasta.
 */
export default function FullCourt({ maxWidth, maxHeight, orientation, ourEnd, ourName, ourColor, rivalName, spot, onTap, onSwap }: Props) {
  const horizontal = orientation === 'horizontal';
  const aspect = aspectOf(orientation);
  const labelSpace = horizontal ? LABEL_ROW : LABEL_ROW * 2;
  const availH = Math.max(0, maxHeight - labelSpace);
  let w = maxWidth;
  let h = w / aspect;
  if (h > availH) {
    h = availH;
    w = h * aspect;
  }

  const floor = useMemo(() => <CourtDrawing ourEnd={ourEnd} ourColor={ourColor} />, [ourEnd, ourColor]);

  const handlePress = (e: GestureResponderEvent) => {
    const { locationX, locationY } = e.nativeEvent;
    const { l, a } = screenToCourt(locationX, locationY, w, h, orientation);
    onTap(l, a);
  };

  const marker = spot ? courtToScreen(spot.l, spot.a, w, h, orientation) : null;
  // La etiqueta "2"/"3" va hacia el centro del campo para no tapar la línea de fondo
  const centerPx = courtToScreen(FULL.half, FULL.width / 2, w, h, orientation);
  const labelDx = marker ? (marker.px <= centerPx.px ? 14 : -48) : 0;
  const labelDy = marker ? (marker.py <= centerPx.py ? 10 : -34) : 0;

  // Quién ataca cada canasta (A = izquierda/abajo, B = derecha/arriba)
  const teamAt = (end: End) => (end === ourEnd ? { name: ourName, color: ourColor, us: true } : { name: rivalName, color: RIVAL_KEY, us: false });
  const label = (end: End) => {
    const t = teamAt(end);
    const arrow = horizontal ? (end === 'B' ? 'arrow-forward' : 'arrow-back') : end === 'B' ? 'arrow-up' : 'arrow-down';
    const before = horizontal && end === 'A';
    return (
      <View style={[styles.label, { borderColor: t.color }, t.us && { backgroundColor: t.color }]}>
        {before && <Ionicons name={arrow} size={16} color={t.us ? readableTextColor(t.color) : COLORS.text} />}
        <Text style={[styles.labelText, t.us && { color: readableTextColor(t.color) }]} numberOfLines={1}>
          {t.name}
        </Text>
        {!before && <Ionicons name={arrow} size={16} color={t.us ? readableTextColor(t.color) : COLORS.text} />}
      </View>
    );
  };
  const swap = onSwap ? (
    <Pressable onPress={onSwap} accessibilityRole="button" accessibilityLabel="Cambiar de lado" hitSlop={8} style={styles.swap}>
      <Ionicons name={horizontal ? 'swap-horizontal' : 'swap-vertical'} size={18} color={COLORS.primary} />
    </Pressable>
  ) : null;

  return (
    <View style={{ width: w, alignSelf: 'center' }}>
      <View style={[styles.labelRow, { height: LABEL_ROW }]}>
        {horizontal ? (
          <>
            {label('A')}
            {swap}
            {label(otherEnd('A'))}
          </>
        ) : (
          <>
            {label('B')}
            {swap}
          </>
        )}
      </View>

      <Pressable
        onPress={handlePress}
        accessibilityRole="button"
        accessibilityLabel="Campo: toca desde dónde fue el tiro"
        style={{ width: w, height: h }}
      >
        {/* pointerEvents none: el toque lo recibe el Pressable y locationX/Y son relativas a todo el campo */}
        <View pointerEvents="none" style={{ width: w, height: h }}>
          <Svg width={w} height={h} viewBox={horizontal ? `0 0 ${VW} ${VH}` : `0 0 ${VH} ${VW}`}>
            {/* En vertical se gira el dibujo 90° a la izquierda (la canasta B queda arriba) */}
            <G transform={horizontal ? undefined : `translate(0 ${VW}) rotate(-90)`}>{floor}</G>
          </Svg>
          {marker && spot && (
            <>
              <View style={[styles.dot, { left: marker.px - 9, top: marker.py - 9 }]} />
              <View
                style={[styles.points, { left: marker.px + labelDx, top: marker.py + labelDy }, spot.points === 3 && styles.points3]}
                accessibilityLabel={`Tiro de ${spot.points}`}
              >
                <Text style={styles.pointsText}>{spot.points}</Text>
              </View>
            </>
          )}
        </View>
      </Pressable>

      {!horizontal && <View style={[styles.labelRow, { height: LABEL_ROW }]}>{label('A')}</View>}
    </View>
  );
}

/** El dibujo fijo del campo (horizontal: fondo A a la izquierda) */
function CourtDrawing({ ourEnd, ourColor }: { ourEnd: End; ourColor: string }) {
  const L = FULL.length * S;
  const x0 = MARGIN * S;
  const y0 = MARGIN * S;
  const courtH = FULL.width * WIDEN * S;

  // Parqué con 3 caminos (uno por tono) + 1 de juntas: pocas piezas, dibujo rápido
  const planks = useMemo(() => {
    const strip = 0.3;
    const n = Math.round(FULL.width / strip);
    const t = strip * WIDEN * S;
    const tones = WOOD_TONES.map(() => '');
    let seams = '';
    for (let i = 0; i < n; i++) {
      const y = y0 + i * t;
      tones[(i * 7 + 3) % 3] += `M${x0} ${y}h${L}v${t}h${-L}Z`;
      const offset = ((i * 37) % 10) / 10 * 3.2;
      for (let l = offset; l < FULL.length; l += 3.2) seams += `M${x0 + l * S} ${y}v${t}`;
      seams += `M${x0} ${y}h${L}`;
    }
    return { tones, seams };
  }, [L, x0, y0]);

  const ends: End[] = ['A', 'B'];

  return (
    <>
      <Rect x={0} y={0} width={VW} height={VH} fill={APRON} />
      {planks.tones.map((d, i) => (
        <Path key={i} d={d} fill={WOOD_TONES[i]} />
      ))}
      <Path d={planks.seams} stroke="rgba(90,55,20,0.28)" strokeWidth={0.35} fill="none" />
      <Rect x={x0} y={y0} width={L} height={courtH} fill="none" />

      {/* Zonas pintadas: la nuestra con el color del equipo */}
      {ends.map((end) => {
        const fromBase = end === 'A' ? 0 : FULL.length - COURT.paintLength;
        const [px, py] = P(fromBase, (FULL.width - COURT.paintWidth) / 2);
        return (
          <Rect
            key={end}
            x={px}
            y={py}
            width={COURT.paintLength * S}
            height={COURT.paintWidth * WIDEN * S}
            fill={end === ourEnd ? ourColor : RIVAL_KEY}
            opacity={end === ourEnd ? 0.6 : 0.45}
          />
        );
      })}

      {/* Líneas: primero una sombra suave y encima en blanco, para que contrasten sobre la madera */}
      <CourtLines stroke={LINE_SHADOW} width={1.9} />
      <CourtLines stroke={LINE} width={1} />

      {/* Tableros y aros */}
      {ends.map((end) => {
        const sign = end === 'A' ? 1 : -1;
        const base = end === 'A' ? 0 : FULL.length;
        const [bx1, by1] = P(base + sign * 1.2, FULL.width / 2 - 0.9);
        const [bx2, by2] = P(base + sign * 1.2, FULL.width / 2 + 0.9);
        const [rx, ry] = P(base + sign * COURT.basket.y, FULL.width / 2);
        return (
          <G key={end}>
            <Line x1={bx1} y1={by1} x2={bx2} y2={by2} stroke={LINE} strokeWidth={2} />
            <Line x1={bx1} y1={(by1 + by2) / 2} x2={rx - sign * 0.225 * S} y2={ry} stroke={LINE} strokeWidth={0.8} />
            <Circle cx={rx} cy={ry} r={0.225 * S * 1.05} stroke={RIM} strokeWidth={0.9} fill="none" />
          </G>
        );
      })}
    </>
  );
}

/** Líneas reglamentarias FIBA (el ancho va estirado por WIDEN, también en los círculos) */
function CourtLines({ stroke, width }: { stroke: string; width: number }) {
  const L = FULL.length * S;
  const x0 = MARGIN * S;
  const y0 = MARGIN * S;
  const courtH = FULL.width * WIDEN * S;
  const [cx, cy] = P(FULL.half, FULL.width / 2);
  const rC = COURT.centerCircleRadius;

  const endLines = (end: End) => {
    const sign = end === 'A' ? 1 : -1;
    const base = end === 'A' ? 0 : FULL.length;
    const at = (d: number, a: number) => P(base + sign * d, a);
    const [p1x, p1y] = at(0, (FULL.width - COURT.paintWidth) / 2);
    const [p2x, p2y] = at(COURT.paintLength, (FULL.width + COURT.paintWidth) / 2);
    const rFt = COURT.ftCircleRadius;
    // Línea de 3: rectas de la esquina + arco
    const [c1x, c1y] = at(0, COURT.cornerOffset);
    const [c1tx, c1ty] = at(CORNER_TOP, COURT.cornerOffset);
    const [c2x, c2y] = at(0, FULL.width - COURT.cornerOffset);
    const [c2tx, c2ty] = at(CORNER_TOP, FULL.width - COURT.cornerOffset);
    const r3x = COURT.threeRadius * S;
    const r3y = COURT.threeRadius * WIDEN * S;
    const sweep = end === 'A' ? 1 : 0;
    // Semicírculo sin carga (1,25 m) alrededor del aro
    const [nx1, ny1] = at(COURT.basket.y, FULL.width / 2 - 1.25);
    const [nx2, ny2] = at(COURT.basket.y, FULL.width / 2 + 1.25);
    // Círculo de tiro libre: mitad de fuera continua, mitad de dentro discontinua
    const [fa1x, fa1y] = at(COURT.paintLength, FULL.width / 2 - rFt);
    const [fa2x, fa2y] = at(COURT.paintLength, FULL.width / 2 + rFt);
    return (
      <G key={end}>
        <Rect x={Math.min(p1x, p2x)} y={Math.min(p1y, p2y)} width={Math.abs(p2x - p1x)} height={Math.abs(p2y - p1y)} />
        <Path d={`M ${fa1x} ${fa1y} A ${rFt * S} ${rFt * WIDEN * S} 0 0 ${sweep} ${fa2x} ${fa2y}`} />
        <Path d={`M ${fa1x} ${fa1y} A ${rFt * S} ${rFt * WIDEN * S} 0 0 ${1 - sweep} ${fa2x} ${fa2y}`} strokeDasharray="3 3" />
        <Line x1={c1x} y1={c1y} x2={c1tx} y2={c1ty} />
        <Line x1={c2x} y1={c2y} x2={c2tx} y2={c2ty} />
        <Path d={`M ${c1tx} ${c1ty} A ${r3x} ${r3y} 0 0 ${sweep} ${c2tx} ${c2ty}`} />
        <Path d={`M ${nx1} ${ny1} A ${1.25 * S} ${1.25 * WIDEN * S} 0 0 ${sweep} ${nx2} ${ny2}`} />
      </G>
    );
  };

  return (
    <G stroke={stroke} strokeWidth={width} fill="none">
      <Rect x={x0} y={y0} width={L} height={courtH} />
      <Line x1={cx} y1={y0} x2={cx} y2={y0 + courtH} />
      <Path d={`M ${cx} ${cy - rC * WIDEN * S} A ${rC * S} ${rC * WIDEN * S} 0 1 1 ${cx} ${cy + rC * WIDEN * S} A ${rC * S} ${rC * WIDEN * S} 0 1 1 ${cx} ${cy - rC * WIDEN * S}`} />
      {endLines('A')}
      {endLines('B')}
    </G>
  );
}

const styles = createStyles({
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.sm,
  },
  label: {
    flexShrink: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: SPACING.sm,
    paddingVertical: 3,
    borderRadius: RADIUS.pill,
    borderWidth: 1.5,
  },
  labelText: {
    color: COLORS.text,
    fontSize: 13,
    fontWeight: '700',
  },
  swap: {
    width: 36,
    height: 26,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.fill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dot: {
    position: 'absolute',
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: COLORS.primary,
    borderWidth: 2.5,
    borderColor: '#FFFFFF',
  },
  points: {
    position: 'absolute',
    minWidth: 30,
    height: 24,
    paddingHorizontal: 6,
    borderRadius: 12,
    backgroundColor: 'rgba(0,0,0,0.78)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  points3: {
    backgroundColor: '#1D4ED8',
  },
  pointsText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
  },
});
