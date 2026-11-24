import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { COLORS } from '@/theme';

/** Navegación raíz: una pila de pantallas sin cabecera por defecto. */
export default function RootLayout() {
  return (
    <>
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: COLORS.background },
          animation: 'fade',
        }}
      >
        {/* Las pantallas provisionales sí muestran cabecera con botón "atrás" */}
        <Stack.Screen
          name="proximamente"
          options={{
            headerShown: true,
            title: '',
            headerStyle: { backgroundColor: COLORS.background },
            headerTintColor: COLORS.text,
            animation: 'default',
          }}
        />
      </Stack>
      <StatusBar style="light" />
    </>
  );
}
