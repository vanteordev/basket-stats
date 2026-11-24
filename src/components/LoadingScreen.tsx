import { useEffect, useRef } from 'react';
import {
  Animated,
  Easing,
  Image,
  Platform,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import Svg, {
  Circle,
  Defs,
  Ellipse,
  Path,
  RadialGradient,
  Stop,
  Text as SvgText,
} from 'react-native-svg';

type Props = {
  /** Ruta de la imagen del escudo del equipo. Si no hay, se muestra uno genérico. */
  teamLogoUri?: string | null;
};

const COLORS = {
  background: '#0F1B2D',
  ball: '#E8772E',
  seam: '#2A1608',
  text: '#F4F6FA',
  textMuted: '#9AA8BC',
  shieldFill: '#1E3A5F',
  shieldStroke: '#F2A65A',
};

export default function LoadingScreen({ teamLogoUri }: Props) {
  const { width, height } = useWindowDimensions();
  const shortSide = Math.min(width, height);
  const ballSize = Math.min(shortSide * 0.32, 180);
  const logoSize = Math.min(shortSide * 0.3, 160);

  const spin = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.timing(spin, {
        toValue: 1,
        duration: 1400,
        easing: Easing.linear,
        useNativeDriver: Platform.OS !== 'web',
      }),
    );
    loop.start();
    return () => loop.stop();
  }, [spin]);

  const rotate = spin.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  return (
    <View style={styles.container}>
      <View style={[styles.logoWrap, { width: logoSize, height: logoSize * 1.2 }]}>
        {teamLogoUri ? (
          <Image
            source={{ uri: teamLogoUri }}
            style={{ width: logoSize, height: logoSize }}
            resizeMode="contain"
            accessibilityLabel="Escudo del equipo"
          />
        ) : (
          <GenericShield size={logoSize} />
        )}
      </View>

      <View style={{ width: ballSize, height: ballSize * 1.15, alignItems: 'center' }}>
        {/* Sombra fija en el suelo: el balón gira sobre ella sin desplazarse */}
        <Svg
          width={ballSize}
          height={ballSize * 0.2}
          style={{ position: 'absolute', bottom: 0 }}
        >
          <Ellipse
            cx={ballSize / 2}
            cy={ballSize * 0.1}
            rx={ballSize * 0.38}
            ry={ballSize * 0.06}
            fill="#000"
            opacity={0.35}
          />
        </Svg>

        <View style={{ width: ballSize, height: ballSize }}>
          <Animated.View style={{ transform: [{ rotate }] }}>
            <BallSeams size={ballSize} />
          </Animated.View>
          {/* Brillo fijo encima: la luz no gira con el balón, así parece que rueda */}
          <Svg width={ballSize} height={ballSize} style={StyleSheet.absoluteFill}>
            <Defs>
              <RadialGradient id="shine" cx="35%" cy="30%" r="70%">
                <Stop offset="0" stopColor="#FFFFFF" stopOpacity={0.35} />
                <Stop offset="0.5" stopColor="#FFFFFF" stopOpacity={0} />
                <Stop offset="1" stopColor="#000000" stopOpacity={0.3} />
              </RadialGradient>
            </Defs>
            <Circle cx="50%" cy="50%" r={ballSize * 0.46} fill="url(#shine)" />
          </Svg>
        </View>
      </View>

      <Text style={styles.loadingText}>Cargando...</Text>
    </View>
  );
}

function BallSeams({ size }: { size: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Circle cx="50" cy="50" r="46" fill={COLORS.ball} />
      <Path
        d="M50 4 L50 96 M4 50 L96 50 M20 12 Q42 50 20 88 M80 12 Q58 50 80 88"
        stroke={COLORS.seam}
        strokeWidth={2.6}
        strokeLinecap="round"
        fill="none"
      />
      <Circle cx="50" cy="50" r="46" stroke={COLORS.seam} strokeWidth={2.6} fill="none" />
    </Svg>
  );
}

function GenericShield({ size }: { size: number }) {
  return (
    <Svg width={size} height={size * 1.2} viewBox="0 0 100 120">
      <Path
        d="M50 4 L94 18 L94 58 Q94 98 50 116 Q6 98 6 58 L6 18 Z"
        fill={COLORS.shieldFill}
        stroke={COLORS.shieldStroke}
        strokeWidth={4}
        strokeLinejoin="round"
      />
      <SvgText
        x="50"
        y="56"
        fontSize="15"
        fontWeight="bold"
        fill={COLORS.text}
        textAnchor="middle"
      >
        TU
      </SvgText>
      <SvgText
        x="50"
        y="76"
        fontSize="15"
        fontWeight="bold"
        fill={COLORS.text}
        textAnchor="middle"
      >
        EQUIPO
      </SvgText>
    </Svg>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 40,
    paddingHorizontal: 16,
  },
  logoWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    color: COLORS.text,
    fontSize: 20,
    fontWeight: '600',
    letterSpacing: 1,
  },
});
