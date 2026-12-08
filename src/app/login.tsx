import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { Link, router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';

import Campo from '@/components/Campo';
import { Colores } from '@/constants/colores';
import { autenticarUsuario } from '@/db/usuarios';
import { useSesion } from '@/context/SesionContext';
import { validarLogin } from '@/seguridad/validacion';

export default function LoginScreen() {
  const db = useSQLiteContext();
  const { iniciarSesion } = useSesion();
  const [correo, setCorreo] = useState('');
  const [contrasena, setContrasena] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [bloqueadoHasta, setBloqueadoHasta] = useState<number | null>(null);
  const [segundos, setSegundos] = useState(0);
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    if (!bloqueadoHasta) return;
    const actualizar = () => {
      const restante = Math.max(0, Math.ceil((bloqueadoHasta - Date.now()) / 1000));
      setSegundos(restante);
      if (restante === 0) setBloqueadoHasta(null);
    };
    actualizar();
    const temporizador = setInterval(actualizar, 1000);
    return () => clearInterval(temporizador);
  }, [bloqueadoHasta]);

  const ingresar = async () => {
    const errorFormulario = validarLogin(correo, contrasena);
    if (errorFormulario) {
      setError(errorFormulario);
      return;
    }
    setEnviando(true);
    setError(null);
    try {
      const resultado = await autenticarUsuario(db, correo, contrasena);
      if (resultado.tipo === 'bloqueado') {
        setBloqueadoHasta(Date.now() + resultado.segundos * 1000);
        setError('Demasiados intentos. Intenta de nuevo cuando termine la cuenta regresiva.');
      } else if (resultado.tipo === 'credenciales_invalidas') {
        setError('Correo o contraseña incorrectos.');
      } else {
        await iniciarSesion(resultado.usuario);
        router.replace('/(tabs)');
      }
    } catch {
      setError('No se pudo iniciar sesión. Intenta de nuevo.');
    } finally {
      setEnviando(false);
    }
  };

  const actualizarCorreo = (valor: string) => {
    setCorreo(valor);
    setBloqueadoHasta(null);
    setError(null);
  };

  return (
    <View style={styles.pantalla}>
      <View style={styles.marca}>
        <Text style={styles.icono}>🌱</Text>
        <Text style={styles.titulo}>EcoReporte Cuenca</Text>
        <Text style={styles.subtitulo}>Inicia sesión para ver tus reportes</Text>
      </View>

      <View style={styles.tarjeta}>
        <Campo
          etiqueta="Correo"
          valor={correo}
          onChangeText={actualizarCorreo}
          placeholder="nombre@correo.com"
          keyboardType="email-address"
          autoComplete="email"
        />
        <Campo
          etiqueta="Contraseña"
          valor={contrasena}
          onChangeText={setContrasena}
          placeholder="Tu contraseña"
          secure
          autoComplete="current-password"
        />
        {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
        {bloqueadoHasta && segundos > 0 ? (
          <Text style={styles.cuentaRegresiva}>Vuelve a intentarlo en {segundos} s</Text>
        ) : null}
        <Pressable
          accessibilityRole="button"
          disabled={enviando || segundos > 0}
          onPress={() => void ingresar()}
          style={({ pressed }) => [styles.boton, (pressed || enviando || segundos > 0) && styles.botonDeshabilitado]}
        >
          {enviando ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.textoBoton}>{segundos > 0 ? `Espera ${segundos} s` : 'Ingresar'}</Text>}
        </Pressable>
        <Link href="/registro" asChild>
          <Pressable accessibilityRole="button" style={styles.enlaceRegistro}>
            <Text style={styles.textoEnlace}>¿No tienes cuenta? <Text style={styles.negrita}>Regístrate</Text></Text>
          </Pressable>
        </Link>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  pantalla: { backgroundColor: Colores.primario, flex: 1, justifyContent: 'center', padding: 24 },
  marca: { alignItems: 'center', marginBottom: 24 },
  icono: { fontSize: 44 },
  titulo: { color: '#FFFFFF', fontSize: 25, fontWeight: '800', marginTop: 8 },
  subtitulo: { color: '#D9D2E8', fontSize: 14, marginTop: 5 },
  tarjeta: { backgroundColor: '#FFFFFF', borderRadius: 18, gap: 16, padding: 20 },
  error: { color: Colores.error, fontSize: 14, textAlign: 'center' },
  cuentaRegresiva: { color: Colores.error, fontSize: 14, fontWeight: '700', textAlign: 'center' },
  boton: { alignItems: 'center', backgroundColor: Colores.acento, borderRadius: 11, justifyContent: 'center', minHeight: 48 },
  botonDeshabilitado: { opacity: 0.55 },
  textoBoton: { color: Colores.primario, fontSize: 16, fontWeight: '800' },
  enlaceRegistro: { alignItems: 'center', paddingVertical: 4 },
  textoEnlace: { color: Colores.textoSuave, fontSize: 13 },
  negrita: { color: Colores.primario, fontWeight: '800' },
});
