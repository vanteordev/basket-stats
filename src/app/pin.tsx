import { useState } from 'react';
import { Alert } from 'react-native';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import PinPad from '@/components/lock/PinPad';
import { useLock } from '@/context/Lock';
import { checkPin, disableLock, savePin } from '@/lib/lock/store';

type Modo = 'crear' | 'cambiar' | 'desactivar';
type Step = 'current' | 'new' | 'repeat';

/**
 * Pantalla 9 (teclado) — PIN. Se llega desde Ajustes → Bloqueo.
 * - modo=crear: PIN nuevo y repetirlo → activa el bloqueo.
 * - modo=cambiar: PIN actual → nuevo → repetir.
 * - modo=desactivar: PIN actual → quita el bloqueo.
 * (El desbloqueo al abrir la app es components/lock/LockScreen.tsx.)
 */
export default function Pin() {
  const db = useSQLiteContext();
  const { reload } = useLock();
  const { modo = 'crear' } = useLocalSearchParams<{ modo?: Modo }>();
  const [step, setStep] = useState<Step>(modo === 'crear' ? 'new' : 'current');
  const [first, setFirst] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const title =
    step === 'current'
      ? 'Introduce tu PIN actual'
      : step === 'repeat'
        ? 'Repite el PIN'
        : modo === 'cambiar'
          ? 'Escribe el PIN nuevo'
          : 'Crea un PIN de 4 cifras';

  const onPin = async (pin: string) => {
    setError(null);
    if (step === 'current') {
      if (!(await checkPin(pin))) {
        setError('PIN incorrecto.');
        return;
      }
      if (modo === 'desactivar') {
        await disableLock(db);
        await reload();
        Alert.alert('Bloqueo desactivado', 'La app ya no pedirá el PIN.', [{ text: 'Vale', onPress: () => router.back() }]);
        return;
      }
      setStep('new');
      return;
    }
    if (step === 'new') {
      setFirst(pin);
      setStep('repeat');
      return;
    }
    if (pin !== first) {
      setError('Los PIN no coinciden. Vuelve a empezar.');
      setFirst(null);
      setStep('new');
      return;
    }
    await savePin(db, pin);
    await reload();
    Alert.alert(
      modo === 'cambiar' ? 'PIN cambiado' : 'Bloqueo activado',
      modo === 'cambiar' ? 'A partir de ahora usa el PIN nuevo.' : 'La app pedirá el PIN al abrirla. Apúntalo en un lugar seguro.',
      [{ text: 'Vale', onPress: () => router.back() }],
    );
  };

  return (
    <>
      <Stack.Screen
        options={{ title: modo === 'desactivar' ? 'Quitar el bloqueo' : modo === 'cambiar' ? 'Cambiar PIN' : 'Crear PIN' }}
      />
      <PinPad
        title={title}
        error={error}
        message={step === 'new' && modo === 'crear' ? 'Lo pedirá la app al abrirla' : null}
        onComplete={onPin}
      />
    </>
  );
}
