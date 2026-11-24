import { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import PrimaryButton from '@/components/PrimaryButton';
import TeamBadge, { teamInitials } from '@/components/TeamBadge';
import { ChipGroup, Field, SectionTitle, TextField } from '@/components/form';
import { CATEGORIES, GENDERS, createTeam, currentSeason, type Category, type Gender } from '@/db/teams';
import { DEFAULT_TEAM_COLOR, TEAM_COLORS } from '@/lib/colors';
import { openAppSettings, persistImage, pickSquareImage, type PickSource } from '@/lib/images';
import { COLORS, MAX_CONTENT_WIDTH, RADIUS, SPACING } from '@/theme';

/** Formato de temporada: "2026/27" */
const SEASON_PATTERN = /^(\d{4})\/(\d{2})$/;

type Errors = Partial<Record<'name' | 'category' | 'categoryOther' | 'season' | 'save', string>>;

/**
 * Pantalla 4 — Crear equipo.
 * Obligatorios: nombre y categoría. El resto es opcional.
 * El escudo se elige con la cámara o la galería, se recorta en cuadrado y se muestra redondo.
 */
export default function NuevoEquipo() {
  const db = useSQLiteContext();
  const insets = useSafeAreaInsets();

  const [logoTempUri, setLogoTempUri] = useState<string | null>(null);
  const [pickingImage, setPickingImage] = useState(false);
  const [permissionDenied, setPermissionDenied] = useState(false);

  const [name, setName] = useState('');
  const [category, setCategory] = useState<Category | null>(null);
  const [categoryOther, setCategoryOther] = useState('');
  const [color, setColor] = useState<string>(DEFAULT_TEAM_COLOR);
  const [season, setSeason] = useState(currentSeason().name);
  const [gender, setGender] = useState<Gender | null>(null);
  const [club, setClub] = useState('');
  const [competition, setCompetition] = useState('');
  const [coach, setCoach] = useState('');
  const [assistants, setAssistants] = useState('');

  const [errors, setErrors] = useState<Errors>({});
  const [saving, setSaving] = useState(false);

  const chooseImage = async (source: PickSource) => {
    setPermissionDenied(false);
    setPickingImage(true);
    try {
      const result = await pickSquareImage(source);
      if (result.status === 'ok') setLogoTempUri(result.uri);
      if (result.status === 'denied') setPermissionDenied(true);
    } finally {
      setPickingImage(false);
    }
  };

  const validate = (): Errors => {
    const e: Errors = {};
    if (!name.trim()) e.name = 'Escribe el nombre del equipo.';
    if (!category) e.category = 'Elige una categoría.';
    if (category === 'otra' && !categoryOther.trim()) e.categoryOther = 'Escribe el nombre de la categoría.';
    if (!SEASON_PATTERN.test(season.trim())) e.season = 'Formato: 2026/27';
    return e;
  };

  const save = async () => {
    const e = validate();
    setErrors(e);
    if (Object.keys(e).length > 0 || !category) return;

    setSaving(true);
    try {
      const logoPath = logoTempUri ? await persistImage(logoTempUri, 'logos') : null;
      const startYear = Number(SEASON_PATTERN.exec(season.trim())![1]);
      const teamId = await createTeam(db, {
        name,
        category,
        categoryOther,
        gender,
        club,
        competition,
        coach,
        assistants,
        color,
        logoPath,
        seasonName: season,
        seasonStartYear: startYear,
      });
      router.replace({ pathname: '/equipo/creado', params: { id: teamId } });
    } catch (err) {
      console.error('[NuevoEquipo] Error al guardar', err);
      setErrors({ save: 'No se ha podido guardar el equipo. Inténtalo de nuevo.' });
      setSaving(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 100 : 0}
    >
      <ScrollView
        style={styles.flex}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + SPACING.xl }]}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.content}>
          {/* --- Escudo --- */}
          <View style={styles.logoSection}>
            <View style={styles.logoPreview}>
              <TeamBadge
                size={120}
                logoUri={logoTempUri}
                color={color}
                initials={teamInitials(name)}
              />
              {pickingImage && (
                <View style={styles.logoLoading}>
                  <ActivityIndicator color={COLORS.text} />
                </View>
              )}
            </View>
            <View style={styles.logoButtons}>
              <SmallButton label="📷 Cámara" onPress={() => chooseImage('camera')} />
              <SmallButton label="🖼️ Galería" onPress={() => chooseImage('library')} />
              {logoTempUri && <SmallButton label="Quitar" onPress={() => setLogoTempUri(null)} />}
            </View>
            <Text style={styles.hint}>
              Opcional. Si no pones escudo, se usarán las iniciales y el color del equipo.
            </Text>
            {permissionDenied && (
              <View style={styles.notice}>
                <Text style={styles.noticeText}>
                  No hay permiso para usar la cámara. Puedes activarlo en los ajustes del móvil o
                  elegir una foto de la galería.
                </Text>
                <SmallButton label="Abrir ajustes" onPress={openAppSettings} />
              </View>
            )}
          </View>

          {/* --- Datos principales --- */}
          <Field label="Nombre del equipo" required error={errors.name}>
            <TextField
              value={name}
              onChangeText={setName}
              placeholder="Ej.: CB Alcalá Junior"
              autoCapitalize="words"
              returnKeyType="done"
              hasError={!!errors.name}
              maxLength={60}
            />
          </Field>

          <Field label="Categoría" required error={errors.category}>
            <ChipGroup options={CATEGORIES} value={category} onChange={setCategory} />
          </Field>

          {category === 'otra' && (
            <Field label="Nombre de la categoría" required error={errors.categoryOther}>
              <TextField
                value={categoryOther}
                onChangeText={setCategoryOther}
                placeholder="Ej.: Sub-22, Veteranos…"
                autoCapitalize="sentences"
                hasError={!!errors.categoryOther}
                maxLength={40}
              />
            </Field>
          )}

          <Field label="Color del equipo">
            <View style={styles.swatches}>
              {TEAM_COLORS.map((c) => {
                const selected = c.hex === color;
                return (
                  <Pressable
                    key={c.hex}
                    onPress={() => setColor(c.hex)}
                    accessibilityRole="radio"
                    accessibilityLabel={c.name}
                    accessibilityState={{ selected }}
                    style={[styles.swatchRing, selected && { borderColor: COLORS.text }]}
                  >
                    <View style={[styles.swatch, { backgroundColor: c.hex }]} />
                  </Pressable>
                );
              })}
            </View>
          </Field>

          <Field label="Temporada" required error={errors.season} hint="Se rellena sola. Formato: 2026/27">
            <TextField
              value={season}
              onChangeText={setSeason}
              placeholder="2026/27"
              keyboardType="numbers-and-punctuation"
              hasError={!!errors.season}
              maxLength={7}
            />
          </Field>

          {/* --- Datos opcionales --- */}
          <SectionTitle>Más datos (opcional)</SectionTitle>

          <Field label="Género">
            <ChipGroup options={GENDERS} value={gender} onChange={setGender} allowDeselect />
          </Field>

          <Field label="Club">
            <TextField value={club} onChangeText={setClub} placeholder="Ej.: Club Baloncesto Alcalá" autoCapitalize="words" maxLength={80} />
          </Field>

          <Field label="Competición / liga">
            <TextField value={competition} onChangeText={setCompetition} placeholder="Ej.: Junior Preferente Grupo B" autoCapitalize="sentences" maxLength={80} />
          </Field>

          <Field label="Entrenador/a">
            <TextField value={coach} onChangeText={setCoach} placeholder="Nombre y apellidos" autoCapitalize="words" maxLength={80} />
          </Field>

          <Field label="Ayudantes" hint="Separados por comas">
            <TextField value={assistants} onChangeText={setAssistants} placeholder="Ej.: Ana López, Luis Pérez" autoCapitalize="words" maxLength={160} />
          </Field>

          {errors.save && <Text style={styles.saveError}>{errors.save}</Text>}

          <View style={styles.saveButton}>
            {saving ? (
              <ActivityIndicator color={COLORS.primary} size="large" />
            ) : (
              <PrimaryButton label="Guardar equipo" onPress={save} />
            )}
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function SmallButton({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [styles.smallButton, pressed && { opacity: 0.7 }]}
    >
      <Text style={styles.smallButtonText}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scrollContent: {
    padding: SPACING.lg,
  },
  content: {
    width: '100%',
    maxWidth: MAX_CONTENT_WIDTH,
    alignSelf: 'center',
    gap: SPACING.lg,
  },
  logoSection: {
    alignItems: 'center',
    gap: SPACING.md,
  },
  logoPreview: {
    width: 120,
    height: 120,
  },
  logoLoading: {
    ...StyleSheet.absoluteFill,
    borderRadius: 60,
    backgroundColor: 'rgba(0,0,0,0.5)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoButtons: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: SPACING.sm,
  },
  hint: {
    color: COLORS.textMuted,
    fontSize: 13,
    textAlign: 'center',
  },
  notice: {
    width: '100%',
    gap: SPACING.sm,
    padding: SPACING.md,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.danger,
    alignItems: 'center',
  },
  noticeText: {
    color: COLORS.text,
    fontSize: 14,
    textAlign: 'center',
  },
  smallButton: {
    minHeight: 44,
    paddingHorizontal: SPACING.md,
    borderRadius: RADIUS.pill,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  smallButtonText: {
    color: COLORS.text,
    fontSize: 15,
    fontWeight: '600',
  },
  swatches: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
  },
  swatchRing: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 3,
    borderColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  swatch: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.25)',
  },
  saveError: {
    color: COLORS.danger,
    fontSize: 15,
    fontWeight: '600',
    textAlign: 'center',
  },
  saveButton: {
    marginTop: SPACING.md,
    minHeight: 52,
    justifyContent: 'center',
  },
});
