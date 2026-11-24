import { useEffect } from 'react';
import { router } from 'expo-router';
import LoadingScreen from '@/components/LoadingScreen';

/** Tiempo mínimo que se ve la pantalla de carga (para que la animación no sea un parpadeo) */
const MIN_LOADING_MS = 2000;

/**
 * Pantalla 1 — Carga.
 * De momento solo espera y pasa a la bienvenida.
 * Más adelante aquí se abrirá la base de datos y se decidirá el destino:
 *  - si ya hay algún equipo creado → pantalla de inicio
 *  - si no → bienvenida
 */
export default function Index() {
  useEffect(() => {
    const timer = setTimeout(() => {
      router.replace('/bienvenida');
    }, MIN_LOADING_MS);
    return () => clearTimeout(timer);
  }, []);

  // Sin escudo de momento: se muestra el genérico hasta que el usuario suba el suyo
  return <LoadingScreen teamLogoUri={null} />;
}
