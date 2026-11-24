import { Image } from 'react-native';
import Svg, { Circle, Text as SvgText } from 'react-native-svg';
import { readableTextColor } from '@/lib/colors';
import { COLORS } from '@/theme';

type Props = {
  size: number;
  /** Ruta de la imagen del escudo. Si no hay, se dibuja uno genérico. */
  logoUri?: string | null;
  /** Color principal del equipo (aro y relleno del genérico). */
  color?: string | null;
  /** Texto del escudo genérico (p. ej. iniciales del equipo). Por defecto "TU EQUIPO". */
  initials?: string | null;
};

/** Escudo del equipo, siempre en formato redondo. */
export default function TeamBadge({ size, logoUri, color, initials }: Props) {
  const ring = color ?? COLORS.primary;

  if (logoUri) {
    return (
      <Image
        source={{ uri: logoUri }}
        style={{
          width: size,
          height: size,
          borderRadius: size / 2,
          borderWidth: Math.max(2, size * 0.03),
          borderColor: ring,
        }}
        resizeMode="cover"
        accessibilityLabel="Escudo del equipo"
      />
    );
  }

  const fill = color ?? COLORS.badgeFill;
  const textColor = color ? readableTextColor(color) : COLORS.text;
  const ringColor = color ? textColor : COLORS.primary;

  return (
    <Svg width={size} height={size} viewBox="0 0 100 100" accessibilityLabel="Escudo genérico">
      <Circle cx="50" cy="50" r="46" fill={fill} stroke={ringColor} strokeWidth={4} />
      <Circle cx="50" cy="50" r="38" fill="none" stroke={ringColor} strokeWidth={1.5} opacity={0.5} />
      {initials ? (
        <SvgText x="50" y="60" fontSize="28" fontWeight="bold" fill={textColor} textAnchor="middle">
          {initials}
        </SvgText>
      ) : (
        <>
          <SvgText x="50" y="47" fontSize="13" fontWeight="bold" fill={textColor} textAnchor="middle">
            TU
          </SvgText>
          <SvgText x="50" y="64" fontSize="13" fontWeight="bold" fill={textColor} textAnchor="middle">
            EQUIPO
          </SvgText>
        </>
      )}
    </Svg>
  );
}

/** Iniciales para el escudo genérico: "Club Baloncesto Alcalá" → "CBA" (máx. 3). */
export function teamInitials(name: string): string | null {
  const words = name
    .trim()
    .split(/\s+/)
    .filter((w) => w.length > 0);
  if (words.length === 0) return null;
  if (words.length === 1) return words[0].slice(0, 3).toUpperCase();
  return words
    .slice(0, 3)
    .map((w) => w[0])
    .join('')
    .toUpperCase();
}
