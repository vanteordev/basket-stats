import { useRef, useState } from 'react';
import {
  NativeScrollEvent,
  NativeSyntheticEvent,
  Pressable,
  ScrollView,
  Text,
  View,
  useWindowDimensions,
  type ScrollViewInstance,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import PrimaryButton from '@/components/PrimaryButton';
import { COLORS, createStyles, MAX_CONTENT_WIDTH, RADIUS, SPACING } from '@/theme';

/**
 * Pantalla 2 — Bienvenida.
 * Diapositivas que se pasan deslizando o con "Siguiente". Se pueden saltar.
 * TEXTOS PROVISIONALES: los definitivos se escribirán al final, cuando la app esté completa.
 */
const SLIDES = [
  {
    icon: 'basketball-outline' as const,
    title: 'Tu estadística desde el banquillo',
    text: 'Apunta cada acción del partido en directo: tiros, rebotes, faltas, cambios… con mapa de tiro, +/- y quintetos.',
  },
  {
    icon: 'stats-chart-outline' as const,
    title: 'Análisis que se entiende',
    text: 'Estadística avanzada, resumen después de cada partido y la evolución de cada jugador a lo largo de la temporada.',
  },
  {
    icon: 'lock-closed-outline' as const,
    title: 'Todo en tu móvil',
    text: 'Sin cuentas ni registros: tus datos se guardan solo en tu dispositivo. Haz copias de seguridad cuando quieras.',
  },
];

export default function Bienvenida() {
  const { width } = useWindowDimensions();
  const scrollRef = useRef<ScrollViewInstance>(null);
  const [index, setIndex] = useState(0);
  const isLast = index === SLIDES.length - 1;

  // ?repaso=1 → abierta desde Ajustes: al terminar se vuelve atrás en vez de ir al primer uso
  const { repaso } = useLocalSearchParams<{ repaso?: string }>();
  const goToStart = () => (repaso === '1' ? router.back() : router.replace('/empezar'));

  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const newIndex = Math.round(e.nativeEvent.contentOffset.x / width);
    if (newIndex !== index) setIndex(newIndex);
  };

  const next = () => {
    if (isLast) {
      goToStart();
      return;
    }
    scrollRef.current?.scrollTo({ x: (index + 1) * width, animated: true });
  };

  return (
    <SafeAreaView style={styles.safe}>
      {/* Botón "Saltar" arriba a la derecha (se oculta en la última diapositiva) */}
      <View style={styles.topBar}>
        {!isLast && (
          <Pressable onPress={goToStart} hitSlop={12} accessibilityRole="button">
            <Text style={styles.skip}>Saltar</Text>
          </Pressable>
        )}
      </View>

      <ScrollView
        ref={scrollRef}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onScroll={onScroll}
        scrollEventThrottle={16}
        style={styles.scroll}
      >
        {SLIDES.map((slide) => (
          <View key={slide.title} style={[styles.slide, { width }]}>
            <View style={styles.slideContent}>
              <View style={styles.iconCircle}>
                <Ionicons name={slide.icon} size={56} color={COLORS.primary} />
              </View>
              <Text style={styles.title}>{slide.title}</Text>
              <Text style={styles.text}>{slide.text}</Text>
            </View>
          </View>
        ))}
      </ScrollView>

      <View style={styles.bottom}>
        {/* Puntos indicadores de la diapositiva actual */}
        <View style={styles.dots}>
          {SLIDES.map((slide, i) => (
            <View key={slide.title} style={[styles.dot, i === index && styles.dotActive]} />
          ))}
        </View>
        <View style={styles.buttonWrap}>
          <PrimaryButton label={isLast ? 'Empezar' : 'Siguiente'} onPress={next} />
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = createStyles({
  safe: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  topBar: {
    height: 48,
    paddingHorizontal: SPACING.lg,
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  skip: {
    color: COLORS.textMuted,
    fontSize: 16,
    fontWeight: '600',
  },
  scroll: {
    flex: 1,
  },
  slide: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: SPACING.lg,
  },
  slideContent: {
    width: '100%',
    maxWidth: MAX_CONTENT_WIDTH,
    alignItems: 'center',
    gap: SPACING.lg,
  },
  iconCircle: {
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: COLORS.surface,
    borderWidth: 2,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    color: COLORS.text,
    fontSize: 26,
    fontWeight: '800',
    textAlign: 'center',
  },
  text: {
    color: COLORS.textMuted,
    fontSize: 17,
    lineHeight: 25,
    textAlign: 'center',
  },
  bottom: {
    paddingHorizontal: SPACING.lg,
    paddingBottom: SPACING.lg,
    gap: SPACING.lg,
    alignItems: 'center',
  },
  dots: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.border,
  },
  dotActive: {
    width: 24,
    backgroundColor: COLORS.primary,
  },
  buttonWrap: {
    width: '100%',
    maxWidth: MAX_CONTENT_WIDTH,
  },
});
