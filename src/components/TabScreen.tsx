import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import TeamHeader from '@/components/TeamHeader';
import { COLORS, MAX_CONTENT_WIDTH, SPACING } from '@/theme';

type Props = {
  children: React.ReactNode;
  /** false si el contenido gestiona su propio scroll o debe ocupar todo el alto */
  scroll?: boolean;
};

/** Contenedor común de las pestañas: zona segura + cabecera del equipo + contenido centrado. */
export default function TabScreen({ children, scroll = true }: Props) {
  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
      <View style={styles.header}>
        <View style={styles.inner}>
          <TeamHeader />
        </View>
      </View>
      {scroll ? (
        <ScrollView contentContainerStyle={styles.scrollContent}>
          <View style={styles.inner}>{children}</View>
        </ScrollView>
      ) : (
        <View style={styles.flex}>{children}</View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.md,
    paddingBottom: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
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
