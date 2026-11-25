import { Image, StyleSheet, Text, View } from 'react-native';
import { readableTextColor } from '@/lib/colors';
import { COLORS } from '@/theme';
import { imageUri } from '@/lib/imageUri';

type Props = {
  size: number;
  photoUri?: string | null;
  /** Dorsal: se muestra si no hay foto */
  number?: string | null;
  /** Color del equipo para el fondo del círculo */
  color?: string | null;
};

/** Foto redonda del jugador o, si no tiene, un círculo con su dorsal en el color del equipo. */
export default function PlayerAvatar({ size, photoUri, number, color }: Props) {
  const round = { width: size, height: size, borderRadius: size / 2 };

  if (photoUri) {
    return (
      <Image
        source={{ uri: imageUri(photoUri)! }}
        style={[round, styles.photo]}
        resizeMode="cover"
        accessibilityLabel="Foto del jugador"
      />
    );
  }

  const bg = color ?? COLORS.badgeFill;
  return (
    <View style={[round, styles.placeholder, { backgroundColor: bg }]}>
      <Text style={{ color: readableTextColor(bg), fontSize: size * 0.4, fontWeight: '800' }}>
        {number ?? '?'}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  photo: {
    borderWidth: 2,
    borderColor: COLORS.border,
  },
  placeholder: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: COLORS.border,
  },
});
