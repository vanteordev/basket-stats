import { StatusBar } from 'expo-status-bar';
import LoadingScreen from './src/components/LoadingScreen';

export default function App() {
  return (
    <>
      {/* De momento sin escudo: se muestra el genérico hasta que el usuario suba el suyo */}
      <LoadingScreen teamLogoUri={null} />
      <StatusBar style="light" />
    </>
  );
}
