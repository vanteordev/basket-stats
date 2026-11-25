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
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import PrimaryButton from '@/components/PrimaryButton';
import SmallButton from '@/components/SmallButton';
import TeamBadge, { teamInitials } from '@/components/TeamBadge';
import { ChipGroup, Field, SectionTitle, TextField } from '@/components/form';
import { CATEGORIES, GENDERS, type Category, type Gender } from '@/db/teams';
import { TEAM_COLORS } from '@/lib/colors';
import { parseSeason } from '@/lib/seasons';
import { openAppSettings, pickSquareImage, type PickSource } from '@/lib/images';
import { COLORS, createStyles, MAX_CONTENT_WIDTH, RADIUS, SPACING } from '@/theme';

export type TeamFormValues = {
  /** Escudo: ruta guardada (al editar) o imagen temporal recién elegida. null = sin escudo */
  logoUri: string | null;
  name: string;
  category: Category | null;
  categoryOther: string;
  color: string;
  season: string;
  gender: Gender | null;
  club: string;
  competition: string;
  coach: string;
  assistants: string;
};

type Props = {
  initialValues: TeamFormValues;
  /** Mostrar el campo temporada (solo al crear; al editar se gestiona aparte) */
  showSeason: boolean;
  submitLabel: string;
  /** Guarda los datos. Si lanza un error, el formulario muestra un aviso. */
  onSubmit: (values: TeamFormValues & { category: Category }) => Promise<void>;
  /** Contenido extra al final (p. ej. botón de borrar equipo) */
  footer?: React.ReactNode;
};

type Errors = Partial<Record<'name' | 'category' | 'categoryOther' | 'season' | 'save', string>>;

/** Formulario de equipo, compartido por "Nuevo equipo" y "Editar equipo". */
export default function TeamForm({ initialValues, showSeason, submitLabel, onSubmit, footer }: Props) {
  const insets = useSafeAreaInsets();
  const [values, setValues] = useState<TeamFormValues>(initialValues);
  const [pickingImage, setPickingImage] = useState(false);
  const [permissionDenied, setPermissionDenied] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [saving, setSaving] = useState(false);

  const set = <K extends keyof TeamFormValues>(key: K, value: TeamFormValues[K]) =>
    setValues((v) => ({ ...v, [key]: value }));

  const chooseImage = async (source: PickSource) => {
    setPermissionDenied(false);
    setPickingImage(true);
    try {
      const result = await pickSquareImage(source);
      if (result.status === 'ok') set('logoUri', result.uri);
      if (result.status === 'denied') setPermissionDenied(true);
    } finally {
      setPickingImage(false);
    }
  };

  const validate = (): Errors => {
    const e: Errors = {};
    if (!values.name.trim()) e.name = 'Escribe el nombre del equipo.';
    if (!values.category) e.category = 'Elige una categoría.';
    if (values.category === 'otra' && !values.categoryOther.trim())
      e.categoryOther = 'Escribe el nombre de la categoría.';
    if (showSeason && !parseSeason(values.season)) e.season = 'Formato: 2026/27 (dos años seguidos)';
    return e;
  };

  const submit = async () => {
    const e = validate();
    setErrors(e);
    if (Object.keys(e).length > 0 || !values.category) return;

    setSaving(true);
    try {
      await onSubmit({ ...values, category: values.category });
    } catch (err) {
      console.error('[TeamForm] Error al guardar', err);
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
                logoUri={values.logoUri}
                color={values.color}
                initials={teamInitials(values.name)}
              />
              {pickingImage && (
                <View style={styles.logoLoading}>
                  <ActivityIndicator color={COLORS.text} />
                </View>
              )}
            </View>
            <View style={styles.logoButtons}>
              <SmallButton label="Cámara" icon="camera-outline" onPress={() => chooseImage('camera')} />
              <SmallButton label="Galería" icon="images-outline" onPress={() => chooseImage('library')} />
              {values.logoUri && <SmallButton label="Quitar" onPress={() => set('logoUri', null)} />}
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
              value={values.name}
              onChangeText={(t) => set('name', t)}
              placeholder="Ej.: CB Alcalá Junior"
              autoCapitalize="words"
              returnKeyType="done"
              hasError={!!errors.name}
              maxLength={60}
            />
          </Field>

          <Field label="Categoría" required error={errors.category}>
            <ChipGroup options={CATEGORIES} value={values.category} onChange={(c) => set('category', c)} />
          </Field>

          {values.category === 'otra' && (
            <Field label="Nombre de la categoría" required error={errors.categoryOther}>
              <TextField
                value={values.categoryOther}
                onChangeText={(t) => set('categoryOther', t)}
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
                const selected = c.hex === values.color;
                return (
                  <Pressable
                    key={c.hex}
                    onPress={() => set('color', c.hex)}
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

          {showSeason && (
            <Field label="Temporada" required error={errors.season} hint="Se rellena sola. Formato: 2026/27">
              <TextField
                value={values.season}
                onChangeText={(t) => set('season', t)}
                placeholder="2026/27"
                keyboardType="numbers-and-punctuation"
                hasError={!!errors.season}
                maxLength={7}
              />
            </Field>
          )}

          {/* --- Datos opcionales --- */}
          <SectionTitle>Más datos (opcional)</SectionTitle>

          <Field label="Género">
            <ChipGroup options={GENDERS} value={values.gender} onChange={(g) => set('gender', g)} allowDeselect />
          </Field>

          <Field label="Club">
            <TextField value={values.club} onChangeText={(t) => set('club', t)} placeholder="Ej.: Club Baloncesto Alcalá" autoCapitalize="words" maxLength={80} />
          </Field>

          <Field label="Competición / liga">
            <TextField value={values.competition} onChangeText={(t) => set('competition', t)} placeholder="Ej.: Junior Preferente Grupo B" autoCapitalize="sentences" maxLength={80} />
          </Field>

          <Field label="Entrenador/a">
            <TextField value={values.coach} onChangeText={(t) => set('coach', t)} placeholder="Nombre y apellidos" autoCapitalize="words" maxLength={80} />
          </Field>

          <Field label="Ayudantes" hint="Separados por comas">
            <TextField value={values.assistants} onChangeText={(t) => set('assistants', t)} placeholder="Ej.: Ana López, Luis Pérez" autoCapitalize="words" maxLength={160} />
          </Field>

          {errors.save && <Text style={styles.saveError}>{errors.save}</Text>}

          <View style={styles.saveButton}>
            {saving ? (
              <ActivityIndicator color={COLORS.primary} size="large" />
            ) : (
              <PrimaryButton label={submitLabel} onPress={submit} />
            )}
          </View>

          {footer}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = createStyles({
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
    borderColor: 'rgba(0,0,0,0.15)',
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
