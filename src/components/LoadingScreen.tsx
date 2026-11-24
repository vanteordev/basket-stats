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

/** Una vuelta completa del balón (más alto = gira más lento) */
const SPIN_DURATION_MS = 2400;
/** Media del bote: subida o bajada (el bote completo dura el doble) */
const BOUNCE_HALF_MS = 450;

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

  // Altura del bote y tamaño de la sombra, proporcionales al balón
  const bounceHeight = ballSize * 0.5;
  const shadowHeight = ballSize * 0.2;

  const spin = useRef(new Animated.Value(0)).current;
  // 0 = balón en el suelo, 1 = punto más alto del bote
  const bounce = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const useNativeDriver = Platform.OS !== 'web';

    const spinLoop = Animated.loop(
      Animated.timing(spin, {
        toValue: 1,
        duration: SPIN_DURATION_MS,
        easing: Easing.linear,
        useNativeDriver,
      }),
    );

    // Gravedad: sube frenando (ease-out) y baja acelerando (ease-in)
    const bounceLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(bounce, {
          toValue: 1,
          duration: BOUNCE_HALF_MS,
          easing: Easing.out(Easing.quad),
          useNativeDriver,
        }),
        Animated.timing(bounce, {
          toValue: 0,
          duration: BOUNCE_HALF_MS,
          easing: Easing.in(Easing.quad),
          useNativeDriver,
        }),
      ]),
    );

    spinLoop.start();
    bounceLoop.start();
    return () => {
      spinLoop.stop();
      bounceLoop.stop();
    };
  }, [spin, bounce]);

  const rotate = spin.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  // Aplastamiento al tocar el suelo (solo en el primer 8 % del recorrido)
  const SQUASH = 0.12;
  const scaleY = bounce.interpolate({
    inputRange: [0, 0.08, 1],
    outputRange: [1 - SQUASH, 1, 1],
  });
  const scaleX = bounce.interpolate({
    inputRange: [0, 0.08, 1],
    outputRange: [1 + SQUASH * 0.8, 1, 1],
  });
  // Al aplastarse desde el centro, la base del balón subiría: se compensa bajándolo
  const translateY = Animated.add(
    bounce.interpolate({ inputRange: [0, 1], outputRange: [0, -bounceHeight] }),
    bounce.interpolate({
      inputRange: [0, 0.08, 1],
      outputRange: [ballSize * 0.46 * SQUASH, 0, 0],
    }),
  );

  // La sombra se encoge y se aclara cuando el balón está arriba
  const shadowScale = bounce.interpolate({ inputRange: [0, 1], outputRange: [1, 0.55] });
  const shadowOpacity = bounce.interpolate({ inputRange: [0, 1], outputRange: [0.4, 0.15] });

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

      {/* "Escenario" del bote: deja hueco arriba para que el balón suba */}
      <View
        style={{
          width: ballSize,
          height: bounceHeight + ballSize + shadowHeight / 2,
          alignItems: 'center',
        }}
      >
        {/* Sombra en el suelo: no sube con el balón, solo cambia de tamaño y opacidad */}
        <Animated.View
          style={{
            position: 'absolute',
            bottom: 0,
            opacity: shadowOpacity,
            transform: [{ scale: shadowScale }],
          }}
        >
          <Svg width={ballSize} height={shadowHeight}>
            <Ellipse
              cx={ballSize / 2}
              cy={shadowHeight / 2}
              rx={ballSize * 0.38}
              ry={ballSize * 0.06}
              fill="#000"
            />
          </Svg>
        </Animated.View>

        {/* Balón: bota (translateY + aplastamiento) y gira por dentro */}
        <Animated.View
          style={{
            position: 'absolute',
            // El círculo del SVG deja un 4 % de margen: así la base toca el centro de la sombra
            bottom: shadowHeight / 2 - ballSize * 0.04,
            width: ballSize,
            height: ballSize,
            transform: [{ translateY }, { scaleX }, { scaleY }],
          }}
        >
          <Animated.View style={{ transform: [{ rotate }] }}>
            <BallSeams size={ballSize} />
          </Animated.View>
          {/* Brillo encima: bota con el balón pero no gira (la luz viene siempre del mismo sitio) */}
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
        </Animated.View>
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
