import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import Ionicons from '@expo/vector-icons/Ionicons';
import PlayerAvatar from '@/components/PlayerAvatar';
import PrimaryButton from '@/components/PrimaryButton';
import Screen from '@/components/Screen';
import SmallButton from '@/components/SmallButton';
import { Field, TextField } from '@/components/form';
import { useCurrentTeam } from '@/context/CurrentTeam';
import { listRoster, type RosterPlayer } from '@/db/players';
import { createSeason, listSeasons, type SeasonListItem } from '@/db/teams';
import { nextSeason, parseSeason } from '@/lib/seasons';
import { playerFullName } from '@/lib/text';
import { COLORS, createStyles, RADIUS, SPACING } from '@/theme';

/**
 * Pantalla 6 (nueva) — Crear temporada. Propone la siguiente a la más reciente y ofrece copiar
 * su plantilla: se marca quién sigue (todos marcados por defecto) y se conserva el dorsal.
 */
export default function NuevaTemporada() {
  const db = useSQLiteContext();
  const { team, selectSeason } = useCurrentTeam();
  const [seasons, setSeasons] = useState<SeasonListItem[] | null>(null);
  const [roster, setRoster] = useState<RosterPlayer[]>([]);
  const [name, setName] = useState('');
  const [keep, setKeep] = useState<Set<string>>(new Set());
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!team) return;
    (async () => {
      const list = await listSeasons(db, team.id);
      const latest = list[0] ?? null;
      const r = latest ? await listRoster(db, latest.id) : [];
      setSeasons(list);
      setRoster(r);
      setKeep(new Set(r.map((p) => p.id)));
      setName(nextSeason(latest?.start_year).name);
    })();
  }, [db, team]);

  if (!team || !seasons) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator color={COLORS.primary} size="large" />
      </View>
    );
  }

  const latest = seasons[0] ?? null;

  const toggle = (id: string) =>
    setKeep((k) => {
      const n = new Set(k);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });

  const save = async () => {
    const parsed = parseSeason(name);
    if (!parsed) return setError('Formato: 2027/28 (dos años seguidos).');
    if (seasons.some((s) => s.name === parsed.name)) return setError(`La temporada ${parsed.name} ya existe.`);
    setError(null);
    setSaving(true);
    try {
      const carry = roster.filter((p) => keep.has(p.id)).map((p) => ({ playerId: p.id, number: p.number }));
      const id = await createSeason(db, team.id, parsed, carry);
      await selectSeason(id);
      router.back();
    } catch (e) {
      console.error('[NuevaTemporada] Error', e);
      setError('No se ha podido crear la temporada.');
      setSaving(false);
    }
  };

  return (
    <Screen footer={<PrimaryButton label="Crear temporada" onPress={save} loading={saving} />}>
      <Field label="Temporada" required error={error} hint="Formato: 2027/28">
        <TextField
          value={name}
          onChangeText={setName}
          placeholder="2027/28"
          keyboardType="numbers-and-punctuation"
          maxLength={7}
          hasError={!!error}
        />
      </Field>

      {latest && roster.length > 0 ? (
        <>
          <View style={styles.countRow}>
            <Text style={styles.title}>
              ¿Quién sigue de {latest.name}? <Text style={styles.muted}>({keep.size}/{roster.length})</Text>
            </Text>
          </View>
          <View style={styles.buttons}>
            <SmallButton label="Todos" onPress={() => setKeep(new Set(roster.map((p) => p.id)))} />
            <SmallButton label="Ninguno" onPress={() => setKeep(new Set())} />
          </View>
          <View style={styles.list}>
            {roster.map((p) => {
              const selected = keep.has(p.id);
              return (
                <Pressable
                  key={p.id}
                  onPress={() => toggle(p.id)}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: selected }}
                  style={({ pressed }) => [styles.row, pressed && { backgroundColor: COLORS.surfacePressed }]}
                >
                  <PlayerAvatar size={40} photoUri={p.photo_path} number={p.number} color={team.color} />
                  <Text style={styles.number}>{p.number}</Text>
                  <Text style={styles.name} numberOfLines={1}>
                    {playerFullName(p)}
                  </Text>
                  <Ionicons
                    name={selected ? 'checkbox' : 'square-outline'}
                    size={26}
                    color={selected ? COLORS.primary : COLORS.textMuted}
                  />
                </Pressable>
              );
            })}
          </View>
          <Text style={styles.muted}>
            Los que siguen mantienen su dorsal (podrás cambiarlo en su ficha). Los que no, quedan en
            «Otros jugadores del equipo» por si vuelven.
          </Text>
        </>
      ) : (
        <Text style={styles.muted}>La temporada empezará con la plantilla vacía.</Text>
      )}
    </Screen>
  );
}

const styles = createStyles({
  loading: {
    flex: 1,
    backgroundColor: COLORS.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  countRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  title: {
    color: COLORS.text,
    fontSize: 18,
    fontWeight: '800',
  },
  muted: {
    color: COLORS.textMuted,
    fontSize: 14,
    fontWeight: '500',
    lineHeight: 20,
  },
  buttons: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  list: {
    borderRadius: RADIUS.lg,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    minHeight: 60,
    paddingHorizontal: SPACING.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.border,
  },
  number: {
    width: 28,
    color: COLORS.primary,
    fontSize: 18,
    fontWeight: '900',
    textAlign: 'center',
  },
  name: {
    flex: 1,
    color: COLORS.text,
    fontSize: 16,
    fontWeight: '600',
  },
});
