import { Pressable, View, type GestureResponderEvent } from 'react-native';
import Svg, { Circle, G, Line, Path, Rect, Text as SvgText } from 'react-native-svg';
import { clamp01, CORNER_TOP, COURT } from '@/lib/stats/court';
import type { ShotPoint } from '@/lib/stats/engine';
import { COLORS } from '@/theme';

/** Escala del dibujo: 10 unidades por metro (viewBox 150 × 140) */
const S = 10;
const W = COURT.width * S;
const H = COURT.length * S;

const LINE = '#F4F6FA';
const WOOD = '#2B3F5C';

type Props = {
  width: number;
  /** Si se pasa, tocar la cancha devuelve la posición normalizada (0–1) */
  onPick?: (x: number, y: number) => void;
  shots?: readonly Pick<ShotPoint, 'x' | 'y' | 'made'>[];
  /** Marca provisional (posición elegida antes de confirmar) */
  marker?: { x: number; y: number } | null;
};

/**
 * Media cancha FIBA dibujada en SVG. La línea de fondo (con la canasta) está arriba.
 * Sirve para marcar tiros (onPick) y para mostrar el mapa de tiro (shots).
 */
export default function Court({ width, onPick, shots, marker }: Props) {
  const height = (width * H) / W;
  const bx = COURT.basket.x * S;
  const by = COURT.basket.y * S;
  const r3 = COURT.threeRadius * S;
  const cornerX1 = COURT.cornerOffset * S;
  const cornerX2 = W - COURT.cornerOffset * S;
  const cornerY = CORNER_TOP * S;
  const paintX = (COURT.width / 2 - COURT.paintWidth / 2) * S;
  const paintW = COURT.paintWidth * S;
  const paintL = COURT.paintLength * S;
  const ftR = COURT.ftCircleRadius * S;
  const dot = 3.2;

  const handlePress = (e: GestureResponderEvent) => {
    if (!onPick) return;
    const { locationX, locationY } = e.nativeEvent;
    onPick(clamp01(locationX / width), clamp01(locationY / height));
  };

  const drawing = (
    <Svg width={width} height={height} viewBox={`0 0 ${W} ${H}`}>
      <Rect x={0} y={0} width={W} height={H} fill={WOOD} />
      <G stroke={LINE} strokeWidth={0.8} fill="none" opacity={0.9}>
        <Rect x={0.4} y={0.4} width={W - 0.8} height={H - 0.8} />
        {/* Zona */}
        <Rect x={paintX} y={0} width={paintW} height={paintL} />
        <Circle cx={W / 2} cy={paintL} r={ftR} />
        {/* Línea de 3 */}
        <Line x1={cornerX1} y1={0} x2={cornerX1} y2={cornerY} />
        <Line x1={cornerX2} y1={0} x2={cornerX2} y2={cornerY} />
        <Path d={`M ${cornerX1} ${cornerY} A ${r3} ${r3} 0 0 0 ${cornerX2} ${cornerY}`} />
        {/* Círculo central (mitad) */}
        <Path d={`M ${W / 2 - ftR} ${H} A ${ftR} ${ftR} 0 0 1 ${W / 2 + ftR} ${H}`} />
        {/* Tablero y aro */}
        <Line x1={bx - 9} y1={12} x2={bx + 9} y2={12} strokeWidth={1.4} />
        <Circle cx={bx} cy={by} r={2.3} stroke="#F2A65A" strokeWidth={1} />
      </G>
      {shots?.map((s, i) =>
        s.made ? (
          <Circle key={i} cx={s.x * W} cy={s.y * H} r={dot} fill={COLORS.success} stroke="#0F1B2D" strokeWidth={0.6} />
        ) : (
          <SvgText key={i} x={s.x * W} y={s.y * H + 3} fontSize={9} fontWeight="bold" fill="#FF6B6B" textAnchor="middle">
            ✕
          </SvgText>
        ),
      )}
      {marker && <Circle cx={marker.x * W} cy={marker.y * H} r={5} fill="#F2A65A" stroke="#FFFFFF" strokeWidth={1.2} />}
    </Svg>
  );

  if (!onPick) return drawing;
  return (
    <Pressable onPress={handlePress} accessibilityRole="button" accessibilityLabel="Cancha: toca desde dónde fue el tiro">
      {/* pointerEvents none: el toque lo recibe el Pressable y locationX/Y son relativas a toda la cancha */}
      <View pointerEvents="none">{drawing}</View>
    </Pressable>
  );
}
