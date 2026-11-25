import { useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import PlayerAvatar from '@/components/PlayerAvatar';
import PrimaryButton from '@/components/PrimaryButton';
import Screen from '@/components/Screen';
import SmallButton from '@/components/SmallButton';
import { ChipGroup, Field, SectionTitle, TextField } from '@/components/form';
import { HANDS, POSITIONS, type Hand, type PlayerInput, type Position } from '@/db/players';
import { maskDateInput, parseDisplayDate } from '@/lib/dates';
import { openAppSettings, pickSquareImage, type PickSource } from '@/lib/images';
import { isValidJerseyNumber, parseMeasure } from '@/lib/validation';
import { COLORS, createStyles, RADIUS, SPACING } from '@/theme';

/** Valores tal y como se escriben en el formulario (todo texto) */
export type PlayerFormValues = {
  photoUri: string | null;
  firstName: string;
  lastName: string;
  number: string;
  nickname: string;
  position: Position | null;
  birthDate: string; // 'dd/mm/aaaa'
  height: string;
  weight: string;
  hand: Hand | null;
  notes: string;
};

export const EMPTY_PLAYER: PlayerFormValues = {
  photoUri: null,
  firstName: '',
  lastName: '',
  number: '',
  nickname: '',
  position: null,
  birthDate: '',
  height: '',
  weight: '',
  hand: null,
  notes: '',
};

/** Qué hacer tras guardar: cerrar o dejar el formulario listo para otro jugador */
export type SaveMode = 'close' | 'another';

type Props = {
  initialValues: PlayerFormValues;
  teamColor: string;
  submitLabel: string;
  /** Si se pasa, aparece "Guardar y añadir otro" (alta rápida de toda la plantilla) */
  allowAddAnother?: boolean;
  /** Comprueba si otro jugador ya lleva ese dorsal esta temporada */
  isNumberTaken: (number: string) => Promise<boolean>;
  /** Guarda. `photoUri` es la imagen elegida (temporal o ya guardada); el resto, ya validado. */
  onSubmit: (input: PlayerInput & { photoUri: string | null }, mode: SaveMode) => Promise<void>;
  /** Contenido extra arriba (avisos) */
  header?: React.ReactNode;
  /** Contenido extra al final (p. ej. dar de baja / borrar) */
  footer?: React.ReactNode;
};

type ErrorKey = 'firstName' | 'number' | 'birthDate' | 'height' | 'weight' | 'save';
type Errors = Partial<Record<ErrorKey, string>>;

/**
 * Pantalla 2 — Formulario de jugador, compartido por "Nuevo jugador" y "Editar jugador".
 * Obligatorios: nombre y dorsal. El resto, opcional.
 */
export default function PlayerForm({
  initialValues,
  teamColor,
  submitLabel,
  allowAddAnother,
  isNumberTaken,
  onSubmit,
  header,
  footer,
}: Props) {
  const [values, setValues] = useState<PlayerFormValues>(initialValues);
  const [errors, setErrors] = useState<Errors>({});
  const [saving, setSaving] = useState<SaveMode | null>(null);
  const [pickingImage, setPickingImage] = useState(false);
  const [permissionDenied, setPermissionDenied] = useState(false);

  const set = <K extends keyof PlayerFormValues>(key: K, value: PlayerFormValues[K]) =>
    setValues((v) => ({ ...v, [key]: value }));

  const chooseImage = async (source: PickSource) => {
    setPermissionDenied(false);
    setPickingImage(true);
    try {
      const result = await pickSquareImage(source);
      if (result.status === 'ok') set('photoUri', result.uri);
      if (result.status === 'denied') setPermissionDenied(true);
    } finally {
      setPickingImage(false);
    }
  };

  const submit = async (mode: SaveMode) => {
    if (saving) return;
    const e: Errors = {};
    if (!values.firstName.trim()) e.firstName = 'Escribe el nombre.';
    if (!isValidJerseyNumber(values.number)) e.number = 'Dorsal de 0 a 99 (también vale 00).';
    const birthDate = values.birthDate.trim() ? parseDisplayDate(values.birthDate) : null;
    if (values.birthDate.trim() && !birthDate) e.birthDate = 'Fecha no válida. Formato: dd/mm/aaaa';
    const height = parseMeasure(values.height, 100, 250);
    if (!height.ok) e.height = 'Altura en centímetros (entre 100 y 250).';
    const weight = parseMeasure(values.weight, 25, 200);
    if (!weight.ok) e.weight = 'Peso en kilos (entre 25 y 200).';

    if (!e.number && (await isNumberTaken(values.number.trim()))) {
      e.number = `El dorsal ${values.number.trim()} ya lo lleva otro jugador esta temporada.`;
    }
    setErrors(e);
    if (Object.keys(e).length > 0 || !height.ok || !weight.ok) return;

    setSaving(mode);
    try {
      await onSubmit(
        {
          photoUri: values.photoUri,
          photoPath: null, // lo decide quien guarda (copia la imagen a su carpeta)
          firstName: values.firstName,
          lastName: values.lastName,
          nickname: values.nickname,
          number: values.number.trim(),
          position: values.position,
          birthDate,
          heightCm: height.value,
          weightKg: weight.value,
          hand: values.hand,
          notes: values.notes,
        },
        mode,
      );
      setSaving(null);
    } catch (err) {
      console.error('[PlayerForm] Error al guardar', err);
      setErrors({ save: 'No se ha podido guardar el jugador. Inténtalo de nuevo.' });
      setSaving(null);
    }
  };

  return (
    <Screen>
      {header}

      {/* --- Foto --- */}
      <View style={styles.photoSection}>
        <View>
          <PlayerAvatar size={120} photoUri={values.photoUri} number={values.number || null} color={teamColor} />
          {pickingImage && (
            <View style={styles.photoLoading}>
              <ActivityIndicator color={COLORS.text} />
            </View>
          )}
        </View>
        <View style={styles.photoButtons}>
          <SmallButton label="Cámara" icon="camera-outline" onPress={() => chooseImage('camera')} />
          <SmallButton label="Galería" icon="images-outline" onPress={() => chooseImage('library')} />
          {values.photoUri && <SmallButton label="Quitar" onPress={() => set('photoUri', null)} />}
        </View>
        {permissionDenied && (
          <View style={styles.notice}>
            <Text style={styles.noticeText}>
              No hay permiso para usar la cámara. Puedes activarlo en los ajustes del móvil o elegir
              una foto de la galería.
            </Text>
            <SmallButton label="Abrir ajustes" onPress={openAppSettings} />
          </View>
        )}
      </View>

      {/* --- Datos principales --- */}
      <View style={styles.row}>
        <View style={styles.numberCol}>
          <Field label="Dorsal" required error={errors.number}>
            <TextField
              value={values.number}
              onChangeText={(t) => set('number', t.replace(/\D/g, '').slice(0, 2))}
              placeholder="7"
              keyboardType="number-pad"
              hasError={!!errors.number}
              maxLength={2}
            />
          </Field>
        </View>
        <View style={styles.flex}>
          <Field label="Nombre" required error={errors.firstName}>
            <TextField
              value={values.firstName}
              onChangeText={(t) => set('firstName', t)}
              placeholder="Ej.: Juan"
              autoCapitalize="words"
              hasError={!!errors.firstName}
              maxLength={40}
            />
          </Field>
        </View>
      </View>

      <Field label="Apellidos">
        <TextField
          value={values.lastName}
          onChangeText={(t) => set('lastName', t)}
          placeholder="Ej.: García López"
          autoCapitalize="words"
          maxLength={60}
        />
      </Field>

      <Field label="Apodo" hint="Nombre corto que verás en el partido. Si lo dejas vacío: «Juan G.»">
        <TextField
          value={values.nickname}
          onChangeText={(t) => set('nickname', t)}
          placeholder="Ej.: Juanito"
          maxLength={20}
        />
      </Field>

      <Field label="Posición">
        <ChipGroup options={POSITIONS} value={values.position} onChange={(p) => set('position', p)} allowDeselect />
      </Field>

      {/* --- Datos físicos --- */}
      <SectionTitle>Datos físicos (opcional)</SectionTitle>

      <Field label="Fecha de nacimiento" error={errors.birthDate} hint="dd/mm/aaaa">
        <TextField
          value={values.birthDate}
          onChangeText={(t) => set('birthDate', maskDateInput(t))}
          placeholder="15/03/2010"
          keyboardType="number-pad"
          hasError={!!errors.birthDate}
          maxLength={10}
        />
      </Field>

      <View style={styles.row}>
        <View style={styles.flex}>
          <Field label="Altura (cm)" error={errors.height}>
            <TextField
              value={values.height}
              onChangeText={(t) => set('height', t.replace(/\D/g, ''))}
              placeholder="185"
              keyboardType="number-pad"
              hasError={!!errors.height}
              maxLength={3}
            />
          </Field>
        </View>
        <View style={styles.flex}>
          <Field label="Peso (kg)" error={errors.weight}>
            <TextField
              value={values.weight}
              onChangeText={(t) => set('weight', t.replace(/\D/g, ''))}
              placeholder="78"
              keyboardType="number-pad"
              hasError={!!errors.weight}
              maxLength={3}
            />
          </Field>
        </View>
      </View>

      <Field label="Mano dominante">
        <ChipGroup options={HANDS} value={values.hand} onChange={(h) => set('hand', h)} allowDeselect />
      </Field>

      <Field label="Notas" hint="Lesiones, puntos fuertes, cosas a trabajar…">
        <TextField
          value={values.notes}
          onChangeText={(t) => set('notes', t)}
          placeholder="Notas del entrenador"
          multiline
          style={styles.notes}
          maxLength={500}
        />
      </Field>

      {errors.save && <Text style={styles.saveError}>{errors.save}</Text>}

      <View style={styles.buttons}>
        <PrimaryButton label={submitLabel} onPress={() => submit('close')} loading={saving === 'close'} />
        {allowAddAnother && (
          <PrimaryButton
            label="Guardar y añadir otro"
            variant="secondary"
            onPress={() => submit('another')}
            loading={saving === 'another'}
          />
        )}
      </View>

      {footer}
    </Screen>
  );
}

const styles = createStyles({
  flex: {
    flex: 1,
  },
  photoSection: {
    alignItems: 'center',
    gap: SPACING.md,
  },
  photoLoading: {
    ...StyleSheet.absoluteFill,
    borderRadius: 60,
    backgroundColor: 'rgba(0,0,0,0.5)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  photoButtons: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: SPACING.sm,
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
  row: {
    flexDirection: 'row',
    gap: SPACING.md,
    alignItems: 'flex-start',
  },
  numberCol: {
    width: 96,
  },
  notes: {
    minHeight: 96,
    paddingTop: SPACING.sm,
    textAlignVertical: 'top',
  },
  saveError: {
    color: COLORS.danger,
    fontSize: 15,
    fontWeight: '600',
    textAlign: 'center',
  },
  buttons: {
    gap: SPACING.sm,
    marginTop: SPACING.md,
  },
});
