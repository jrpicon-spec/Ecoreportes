import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';

import { Colores } from '@/constants/colores';

type Props = {
  etiqueta: string;
  valor: string;
  onChangeText: (valor: string) => void;
  placeholder: string;
  secure?: boolean;
} & Pick<TextInputProps, 'keyboardType' | 'autoCapitalize' | 'autoComplete'>;

export default function Campo({ etiqueta, valor, onChangeText, placeholder, secure = false, ...inputProps }: Props) {
  const [visible, setVisible] = useState(false);
  return (
    <View style={styles.grupo}>
      <Text style={styles.etiqueta}>{etiqueta}</Text>
      <View style={styles.fila}>
        <TextInput
          accessibilityLabel={etiqueta}
          autoCapitalize="none"
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={Colores.textoSuave}
          secureTextEntry={secure && !visible}
          style={styles.entrada}
          value={valor}
          {...inputProps}
        />
        {secure ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'}
            onPress={() => setVisible((actual) => !actual)}
            style={styles.botonVisibilidad}
          >
            <Text style={styles.textoVisibilidad}>{visible ? 'Ocultar' : 'Mostrar'}</Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  grupo: { gap: 6 },
  etiqueta: { color: Colores.texto, fontSize: 14, fontWeight: '700' },
  fila: { flexDirection: 'row', alignItems: 'center' },
  entrada: {
    backgroundColor: Colores.fondo,
    borderColor: Colores.borde,
    borderRadius: 11,
    borderWidth: 1,
    color: Colores.texto,
    flex: 1,
    fontSize: 15,
    minHeight: 48,
    paddingHorizontal: 12,
  },
  botonVisibilidad: { marginLeft: -72, paddingHorizontal: 8, paddingVertical: 10 },
  textoVisibilidad: { color: Colores.primario, fontSize: 12, fontWeight: '700' },
});
