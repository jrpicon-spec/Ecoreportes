import { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Link, router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';

import Campo from '@/components/Campo';
import { Colores } from '@/constants/colores';
import { registrarUsuario } from '@/db/usuarios';
import { useSesion } from '@/context/SesionContext';
import { REGLAS_CONTRASENA, validarRegistro } from '@/seguridad/validacion';
import { guardarPerfil } from '@/storage/perfil';

export default function RegistroScreen() {
  const db = useSQLiteContext();
  const { iniciarSesion } = useSesion();
  const [nombre, setNombre] = useState('');
  const [correo, setCorreo] = useState('');
  const [barrio, setBarrio] = useState('El Vecino');
  const [contrasena, setContrasena] = useState('');
  const [confirmacion, setConfirmacion] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);

  const crearCuenta = async () => {
    const errorValidacion = validarRegistro({ nombre, correo, barrio, contrasena, confirmacion });
    if (errorValidacion) {
      setError(errorValidacion);
      return;
    }
    setGuardando(true);
    setError(null);
    try {
      const usuario = await registrarUsuario(db, { nombre, correo, contrasena });
      await guardarPerfil(usuario.id, { barrio: barrio.trim() });
      await iniciarSesion(usuario);
      router.replace('/(tabs)');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo crear la cuenta. Intenta de nuevo.');
    } finally {
      setGuardando(false);
    }
  };

  const confirmacionDistinta = confirmacion.length > 0 && contrasena !== confirmacion;

  return (
    <ScrollView style={styles.pantalla} contentContainerStyle={styles.contenido} keyboardShouldPersistTaps="handled">
      <Text style={styles.icono}>🌱</Text>
      <Text style={styles.titulo}>Crear cuenta</Text>
      <Text style={styles.subtitulo}>Registra tus reportes de forma personal</Text>
      <View style={styles.tarjeta}>
        <Campo etiqueta="Nombre" valor={nombre} onChangeText={setNombre} placeholder="Tu nombre" autoCapitalize="words" autoComplete="name" />
        <Campo etiqueta="Correo" valor={correo} onChangeText={setCorreo} placeholder="nombre@correo.com" keyboardType="email-address" autoComplete="email" />
        <Campo etiqueta="Barrio" valor={barrio} onChangeText={setBarrio} placeholder="Tu barrio" autoCapitalize="words" />
        <Campo etiqueta="Contraseña" valor={contrasena} onChangeText={setContrasena} placeholder="Crea una contraseña" secure autoComplete="new-password" />
        <View style={styles.reglas}>
          {REGLAS_CONTRASENA.map((regla) => {
            const cumple = regla.cumple(contrasena);
            return <Text key={regla.texto} style={[styles.regla, cumple && styles.reglaCumplida]}>{cumple ? '✓' : '•'} {regla.texto}</Text>;
          })}
        </View>
        <Campo etiqueta="Confirmar contraseña" valor={confirmacion} onChangeText={setConfirmacion} placeholder="Repite tu contraseña" secure autoComplete="new-password" />
        {confirmacionDistinta ? <Text style={styles.error}>Las contraseñas no coinciden.</Text> : null}
        {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
        <Pressable
          accessibilityRole="button"
          disabled={guardando}
          onPress={() => void crearCuenta()}
          style={({ pressed }) => [styles.boton, (pressed || guardando) && styles.deshabilitado]}
        >
          {guardando ? <ActivityIndicator color={Colores.primario} /> : <Text style={styles.textoBoton}>Crear cuenta</Text>}
        </Pressable>
        <Link href="/login" asChild>
          <Pressable accessibilityRole="button" style={styles.enlace}>
            <Text style={styles.textoEnlace}>¿Ya tienes cuenta? Inicia sesión</Text>
          </Pressable>
        </Link>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  pantalla: { backgroundColor: Colores.primario, flex: 1 },
  contenido: { flexGrow: 1, justifyContent: 'center', padding: 20 },
  icono: { fontSize: 36, textAlign: 'center' },
  titulo: { color: '#FFFFFF', fontSize: 25, fontWeight: '800', marginTop: 6, textAlign: 'center' },
  subtitulo: { color: '#D9D2E8', fontSize: 14, marginBottom: 18, marginTop: 4, textAlign: 'center' },
  tarjeta: { backgroundColor: '#FFFFFF', borderRadius: 18, gap: 12, padding: 18 },
  reglas: { gap: 3, marginTop: -7 },
  regla: { color: '#888392', fontSize: 12 },
  reglaCumplida: { color: Colores.exito, fontWeight: '700' },
  error: { color: Colores.error, fontSize: 14 },
  boton: { alignItems: 'center', backgroundColor: Colores.acento, borderRadius: 11, justifyContent: 'center', minHeight: 48 },
  deshabilitado: { opacity: 0.55 },
  textoBoton: { color: Colores.primario, fontSize: 16, fontWeight: '800' },
  enlace: { alignItems: 'center', paddingVertical: 4 },
  textoEnlace: { color: Colores.textoSuave, fontSize: 13, fontWeight: '600' },
});
