import { Image } from 'react-native';
import Svg, { Circle, Text as SvgText } from 'react-native-svg';
import { COLORS } from '@/theme';

type Props = {
  size: number;
  /** Ruta de la imagen del escudo. Si no hay, se dibuja uno genérico. */
  logoUri?: string | null;
};

/** Escudo del equipo, siempre en formato redondo. */
export default function TeamBadge({ size, logoUri }: Props) {
  if (logoUri) {
    return (
      <Image
        source={{ uri: logoUri }}
        style={{
          width: size,
          height: size,
          borderRadius: size / 2,
          borderWidth: 3,
          borderColor: COLORS.primary,
        }}
        resizeMode="cover"
        accessibilityLabel="Escudo del equipo"
      />
    );
  }

  return (
    <Svg width={size} height={size} viewBox="0 0 100 100" accessibilityLabel="Escudo genérico">
      <Circle cx="50" cy="50" r="46" fill={COLORS.badgeFill} stroke={COLORS.primary} strokeWidth={4} />
      <Circle cx="50" cy="50" r="38" fill="none" stroke={COLORS.primary} strokeWidth={1.5} opacity={0.5} />
      <SvgText x="50" y="47" fontSize="13" fontWeight="bold" fill={COLORS.text} textAnchor="middle">
        TU
      </SvgText>
      <SvgText x="50" y="64" fontSize="13" fontWeight="bold" fill={COLORS.text} textAnchor="middle">
        EQUIPO
      </SvgText>
    </Svg>
  );
}
