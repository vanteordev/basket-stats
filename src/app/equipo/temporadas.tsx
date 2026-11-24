import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import Ionicons from '@expo/vector-icons/Ionicons';
import ConfirmDeleteModal from '@/components/ConfirmDeleteModal';
import Notice from '@/components/Notice';
import PrimaryButton from '@/components/PrimaryButton';
import Screen from '@/components/Screen';
import { useCurrentTeam } from '@/context/CurrentTeam';
import { deleteSeason, listSeasons, type SeasonListItem } from '@/db/teams';
import { COLORS, RADIUS, SPACING } from '@/theme';

/**
 * Pantalla 6 — Temporadas del equipo.
 * - Tocar una temporada → pasa a verse esa (plantilla, partidos y estadísticas).
 * - "Nueva temporada" → copia la plantilla marcando quién sigue.
 * - Borrar una temporada (si hay más de una) con confirmación segura.
 */
export default function Temporadas() {
  const db = useSQLiteContext();
  const { team, season, selectSeason, refresh } = useCurrentTeam();
  const [seasons, setSeasons] = useState<SeasonListItem[]>([]);
  const [toDelete, setToDelete] = useState<SeasonListItem | null>(null);

  const load = useCallback(async () => {
    if (team) setSeasons(await listSeasons(db, team.id));
  }, [db, team]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  if (!team || !season) return null;

  const remove = async () => {
    if (!toDelete) return;
    await deleteSeason(db, toDelete.id);
    setToDelete(null);
    await refresh(); // si era la que se veía, pasa a la más reciente
    await load();
  };

  return (
    <Screen footer={<PrimaryButton label="＋ Nueva temporada" onPress={() => router.push('/equipo/temporada-nueva')} />}>
      <Notice variant="info">
        Las estadísticas van por temporada. Elige cuál quieres ver; al abrir el equipo se muestra
        siempre la más reciente.
      </Notice>

      <View style={styles.list}>
        {seasons.map((s) => {
          const active = s.id === season.id;
          return (
            <Pressable
              key={s.id}
              onPress={() => selectSeason(s.id)}
              accessibilityRole="radio"
              accessibilityState={{ selected: active }}
              style={({ pressed }) => [styles.row, active && styles.rowActive, pressed && { opacity: 0.8 }]}
            >
              <Ionicons
                name={active ? 'radio-button-on' : 'radio-button-off'}
                size={24}
                color={active ? COLORS.primary : COLORS.textMuted}
              />
              <View style={styles.texts}>
                <Text style={styles.name}>Temporada {s.name}</Text>
                <Text style={styles.meta}>
                  {s.players} {s.players === 1 ? 'jugador' : 'jugadores'} · {s.matches}{' '}
                  {s.matches === 1 ? 'partido' : 'partidos'}
                  {active ? ' · Viendo ahora' : ''}
                </Text>
              </View>
              {seasons.length > 1 && (
                <Pressable
                  onPress={() => setToDelete(s)}
                  hitSlop={8}
                  accessibilityRole="button"
                  accessibilityLabel={`Borrar temporada ${s.name}`}
                  style={({ pressed }) => [styles.trash, pressed && { opacity: 0.6 }]}
                >
                  <Ionicons name="trash-outline" size={20} color={COLORS.danger} />
                </Pressable>
              )}
            </Pressable>
          );
        })}
      </View>

      <ConfirmDeleteModal
        visible={!!toDelete}
        confirmText={toDelete?.name ?? ''}
        title="¿Borrar esta temporada?"
        message={`Se borrarán la plantilla y los ${toDelete?.matches ?? 0} partidos de la temporada ${toDelete?.name ?? ''}. Los jugadores siguen en el equipo. No se puede deshacer.`}
        onCancel={() => setToDelete(null)}
        onConfirm={remove}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: {
    gap: SPACING.sm,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    padding: SPACING.md,
    borderRadius: RADIUS.lg,
    backgroundColor: COLORS.surface,
    borderWidth: 1.5,
    borderColor: COLORS.border,
  },
  rowActive: {
    borderColor: COLORS.primary,
  },
  texts: {
    flex: 1,
    gap: 2,
  },
  name: {
    color: COLORS.text,
    fontSize: 18,
    fontWeight: '700',
  },
  meta: {
    color: COLORS.textMuted,
    fontSize: 14,
  },
  trash: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
