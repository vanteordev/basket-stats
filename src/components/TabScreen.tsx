import { ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import TeamHeader from '@/components/TeamHeader';
import { COLORS, createStyles, MAX_CONTENT_WIDTH, SPACING } from '@/theme';

type Props = {
  children: React.ReactNode;
  /** Título grande de la pestaña (sin él, el nombre del equipo: Inicio) */
  title?: string;
  /** false si el contenido gestiona su propio scroll o debe ocupar todo el alto */
  scroll?: boolean;
};

/**
 * Contenedor común de las pestañas: zona segura + título grande con el equipo + contenido centrado.
 * El scroll ajusta solo su margen inferior a la barra de pestañas nativa (de cristal en iOS 26).
 */
export default function TabScreen({ children, title, scroll = true }: Props) {
  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
      <View style={styles.header}>
        <View style={styles.inner}>
          <TeamHeader title={title} />
        </View>
      </View>
      {scroll ? (
        <ScrollView contentContainerStyle={styles.scrollContent} contentInsetAdjustmentBehavior="automatic">
          <View style={styles.inner}>{children}</View>
        </ScrollView>
      ) : (
        <View style={styles.flex}>{children}</View>
      )}
    </SafeAreaView>
  );
}

const styles = createStyles({
  safe: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.sm,
    paddingBottom: SPACING.xs,
  },
  inner: {
    width: '100%',
    maxWidth: MAX_CONTENT_WIDTH,
    alignSelf: 'center',
  },
  scrollContent: {
    padding: SPACING.lg,
  },
  flex: {
    flex: 1,
  },
});
