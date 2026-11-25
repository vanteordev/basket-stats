import { useEffect, useState } from 'react';
import {
  Animated,
  Easing,
  Platform,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import Svg, { Circle, Defs, Ellipse, Path, RadialGradient, Stop } from 'react-native-svg';
import TeamBadge from '@/components/TeamBadge';
import { COLORS, createStyles } from '@/theme';

type Props = {
  /** Ruta de la imagen del escudo del equipo. Si no hay, se muestra uno genérico. */
  teamLogoUri?: string | null;
  /** Color principal del equipo (si ya hay equipo creado) */
  teamColor?: string | null;
  /** Iniciales para el escudo genérico (si el equipo no tiene escudo propio) */
  teamInitials?: string | null;
  /**
   * Continuar la animación como si llevara este tiempo en marcha (ms). Se usa en la transición a
   * "Elige equipo", para que el balón siga girando donde estaba. Debe ser múltiplo de un bote
   * completo (BOUNCE_PERIOD_MS): el bote siempre empieza en el suelo.
   */
  startAtMs?: number;
};

/** Una vuelta completa del balón (más alto = gira más lento) */
const SPIN_DURATION_MS = 2400;
/** Media del bote: subida o bajada (el bote completo dura el doble) */
const BOUNCE_HALF_MS = 450;
/** Bote completo (subida + bajada): el balón está en el suelo en cada múltiplo de este tiempo */
export const BOUNCE_PERIOD_MS = BOUNCE_HALF_MS * 2;

export default function LoadingScreen({ teamLogoUri, teamColor, teamInitials, startAtMs = 0 }: Props) {
  const { width, height } = useWindowDimensions();
  const shortSide = Math.min(width, height);
  const ballSize = Math.min(shortSide * 0.32, 180);
  const logoSize = Math.min(shortSide * 0.3, 160);

  // Altura del bote y tamaño de la sombra, proporcionales al balón
  const bounceHeight = ballSize * 0.5;
  const shadowHeight = ballSize * 0.2;

  // useState con inicializador: el valor animado se crea una sola vez y se puede usar al pintar
  const [spinOffset] = useState(() => (startAtMs % SPIN_DURATION_MS) / SPIN_DURATION_MS);
  const [spin] = useState(() => new Animated.Value(spinOffset));
  // 0 = balón en el suelo, 1 = punto más alto del bote
  const [bounce] = useState(() => new Animated.Value(0));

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

    // Si se continúa una animación, primero se termina la vuelta empezada y luego se repite
    const firstTurn = Animated.timing(spin, {
      toValue: 1,
      duration: (1 - spinOffset) * SPIN_DURATION_MS,
      easing: Easing.linear,
      useNativeDriver,
    });
    firstTurn.start(({ finished }) => {
      if (!finished) return;
      spin.setValue(0);
      spinLoop.start();
    });
    bounceLoop.start();
    return () => {
      firstTurn.stop();
      spinLoop.stop();
      bounceLoop.stop();
    };
  }, [spin, bounce, spinOffset]);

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
      <TeamBadge size={logoSize} logoUri={teamLogoUri} color={teamColor} initials={teamInitials} />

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
        stroke={COLORS.ballSeam}
        strokeWidth={2.6}
        strokeLinecap="round"
        fill="none"
      />
      <Circle cx="50" cy="50" r="46" stroke={COLORS.ballSeam} strokeWidth={2.6} fill="none" />
    </Svg>
  );
}

const styles = createStyles({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 40,
    paddingHorizontal: 16,
  },
  loadingText: {
    color: COLORS.text,
    fontSize: 20,
    fontWeight: '600',
    letterSpacing: 1,
  },
});
