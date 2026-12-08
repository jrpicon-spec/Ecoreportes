import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';

import { Colores } from '@/constants/colores';
import { useSesion } from '@/context/SesionContext';
import { guardarPerfil, obtenerPerfil, validarPerfil } from '@/storage/perfil';

export default function PerfilScreen() {
  const { usuario, cerrarSesion } = useSesion();
  const [barrio, setBarrio] = useState('');
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [mensaje, setMensaje] = useState<string | null>(null);

  useEffect(() => {
    let activo = true;
    const cargar = async () => {
      if (!usuario) {
        setCargando(false);
        return;
      }
      try {
        const perfil = await obtenerPerfil(usuario.id);
        if (activo) setBarrio(perfil.barrio);
      } catch {
        if (activo) setMensaje('No se pudo cargar tu barrio.');
      } finally {
        if (activo) setCargando(false);
      }
    };
    void cargar();
    return () => { activo = false; };
  }, [usuario]);

  const guardar = async () => {
    if (!usuario) return;
    const error = validarPerfil({ barrio });
    if (error) {
      setMensaje(error);
      return;
    }
    setGuardando(true);
    setMensaje(null);
    try {
      await guardarPerfil(usuario.id, { barrio });
      setMensaje('Preferencias guardadas.');
    } catch {
      setMensaje('No se pudieron guardar las preferencias.');
    } finally {
      setGuardando(false);
    }
  };

  const salir = async () => {
    try {
      await cerrarSesion();
      router.replace('/login');
    } catch {
      setMensaje('No se pudo cerrar la sesión. Intenta de nuevo.');
    }
  };

  if (cargando) {
    return <View style={styles.cargando}><ActivityIndicator color={Colores.primario} /></View>;
  }

  return (
    <ScrollView contentContainerStyle={styles.contenido}>
      <Text style={styles.titulo}>Mi perfil</Text>
      <View style={styles.tarjetaUsuario}>
        <Text style={styles.saludo}>Hola, {usuario?.nombre} 👋</Text>
        <Text style={styles.correo}>{usuario?.correo}</Text>
      </View>
      <View style={styles.tarjeta}>
        <Text style={styles.tituloSeccion}>Preferencias</Text>
        <Text style={styles.etiqueta}>Barrio (se usará en tus reportes)</Text>
        <TextInput
          accessibilityLabel="Barrio"
          autoCapitalize="words"
          onChangeText={setBarrio}
          placeholder="Tu barrio"
          placeholderTextColor={Colores.textoSuave}
          style={styles.entrada}
          value={barrio}
        />
        {mensaje ? <Text accessibilityRole="alert" style={mensaje.includes('guardadas') ? styles.exito : styles.error}>{mensaje}</Text> : null}
        <Pressable accessibilityRole="button" disabled={guardando} onPress={() => void guardar()} style={({ pressed }) => [styles.boton, (pressed || guardando) && styles.deshabilitado]}>
          {guardando ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.textoBoton}>Guardar preferencias</Text>}
        </Pressable>
      </View>
      <Pressable accessibilityRole="button" onPress={() => void salir()} style={styles.botonSalir}>
        <Text style={styles.textoSalir}>Cerrar sesión</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  contenido: { backgroundColor: Colores.fondo, flexGrow: 1, gap: 16, padding: 20 },
  titulo: { color: Colores.texto, fontSize: 26, fontWeight: '800' },
  tarjetaUsuario: { backgroundColor: Colores.primario, borderRadius: 16, gap: 4, padding: 18 },
  saludo: { color: '#FFFFFF', fontSize: 19, fontWeight: '800' },
  correo: { color: '#D9D2E8', fontSize: 13 },
  tarjeta: { backgroundColor: Colores.tarjeta, borderColor: Colores.borde, borderRadius: 16, borderWidth: 1, gap: 12, padding: 18 },
  tituloSeccion: { color: Colores.texto, fontSize: 18, fontWeight: '700' },
  etiqueta: { color: Colores.texto, fontSize: 14, fontWeight: '600' },
  entrada: { backgroundColor: Colores.fondo, borderColor: Colores.borde, borderRadius: 10, borderWidth: 1, color: Colores.texto, fontSize: 15, minHeight: 48, paddingHorizontal: 12 },
  boton: { alignItems: 'center', backgroundColor: Colores.acento, borderRadius: 11, justifyContent: 'center', minHeight: 48 },
  textoBoton: { color: Colores.primario, fontSize: 15, fontWeight: '800' },
  botonSalir: { alignItems: 'center', borderColor: '#FCA5A5', borderRadius: 11, borderWidth: 1, justifyContent: 'center', minHeight: 46 },
  textoSalir: { color: Colores.error, fontSize: 14, fontWeight: '700' },
  deshabilitado: { opacity: 0.55 },
  error: { color: Colores.error, fontSize: 14 },
  exito: { color: Colores.exito, fontSize: 14, fontWeight: '700' },
  cargando: { alignItems: 'center', backgroundColor: Colores.fondo, flex: 1, justifyContent: 'center' },
});
