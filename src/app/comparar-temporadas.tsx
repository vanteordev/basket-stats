import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useSQLiteContext } from 'expo-sqlite';
import Notice from '@/components/Notice';
import Screen from '@/components/Screen';
import { ChipGroup, Field } from '@/components/form';
import { useCurrentTeam } from '@/context/CurrentTeam';
import { loadPlayedMatches } from '@/db/stats';
import { listSeasons, type SeasonListItem } from '@/db/teams';
import { compareSeasons, type ComparisonRow } from '@/lib/stats/compare';
import { COLORS, createStyles, RADIUS, SPACING } from '@/theme';

/** Comparar dos temporadas del equipo: balance y promedios por partido, lado a lado. */
export default function CompararTemporadas() {
  const db = useSQLiteContext();
  const { team, season } = useCurrentTeam();
  const [seasons, setSeasons] = useState<SeasonListItem[]>([]);
  const [a, setA] = useState<string | null>(null);
  const [b, setB] = useState<string | null>(null);
  const [rows, setRows] = useState<ComparisonRow[]>([]);

  useEffect(() => {
    if (!team) return;
    listSeasons(db, team.id).then((list) => {
      setSeasons(list);
      setA(season?.id ?? list[0]?.id ?? null);
      setB(list.find((s) => s.id !== season?.id)?.id ?? null);
    });
  }, [db, team, season]);

  useEffect(() => {
    if (!a || !b) return;
    Promise.all([loadPlayedMatches(db, a), loadPlayedMatches(db, b)]).then(([ma, mb]) => setRows(compareSeasons(ma, mb)));
  }, [db, a, b]);

  const nameOf = (id: string | null) => seasons.find((s) => s.id === id)?.name ?? '—';
  const options = seasons.map((s) => ({ value: s.id, label: s.name }));

  if (seasons.length < 2) {
    return (
      <Screen>
        <Notice variant="info">Necesitas al menos dos temporadas para compararlas. Puedes crearlas en Ajustes, Temporadas.</Notice>
      </Screen>
    );
  }

  return (
    <Screen>
      <Field label="Temporada A">
        <ChipGroup options={options} value={a} onChange={setA} />
      </Field>
      <Field label="Temporada B">
        <ChipGroup options={options} value={b} onChange={setB} />
      </Field>
      <View style={styles.table}>
        <View style={[styles.row, styles.head]}>
          <Text style={[styles.label, styles.th]}> </Text>
          <Text style={[styles.cell, styles.th]}>{nameOf(a)}</Text>
          <Text style={[styles.cell, styles.th]}>{nameOf(b)}</Text>
        </View>
        {rows.map((r) => (
          <View key={r.label} style={styles.row}>
            <Text style={styles.label}>{r.label}</Text>
            <Text style={[styles.cell, r.better === 'a' && styles.better]}>{r.a}</Text>
            <Text style={[styles.cell, r.better === 'b' && styles.better]}>{r.b}</Text>
          </View>
        ))}
      </View>
      <Text style={styles.hint}>En verde, la temporada que sale mejor en cada dato.</Text>
    </Screen>
  );
}

const styles = createStyles({
  table: {
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 40,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.border,
    paddingHorizontal: SPACING.sm,
  },
  head: {
    minHeight: 34,
  },
  th: {
    color: COLORS.textMuted,
    fontSize: 12,
    fontWeight: '800',
  },
  label: {
    flex: 2,
    color: COLORS.text,
    fontSize: 14,
  },
  cell: {
    flex: 1,
    color: COLORS.text,
    fontSize: 14,
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
  },
  better: {
    color: COLORS.success,
    fontWeight: '800',
  },
  hint: {
    color: COLORS.textMuted,
    fontSize: 13,
  },
});
