import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';

import ReporteItem from '@/components/ReporteItem';
import { Colores } from '@/constants/colores';
import { useSesion } from '@/context/SesionContext';
import { obtenerPerfil } from '@/storage/perfil';
import {
  cambiarEstadoReporte,
  crearReporte,
  eliminarReporte,
  listarReportes,
  listarReportesPorCategoria,
  validarReporte,
  type Reporte,
} from '@/db/reportes';

const categorias = ['Basura', 'Agua', 'Aire', 'Ruido', 'Otro'];

export default function ReportesScreen() {
  const db = useSQLiteContext();
  const { usuario } = useSesion();
  const [reportes, setReportes] = useState<Reporte[]>([]);
  const [titulo, setTitulo] = useState('');
  const [categoria, setCategoria] = useState(categorias[0]);
  const [filtroCategoria, setFiltroCategoria] = useState<string | null>(null);
  const [barrio, setBarrio] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    let activo = true;
    const cargarBarrio = async () => {
      if (!usuario) return;
      try {
        const perfil = await obtenerPerfil(usuario.id);
        if (activo) setBarrio(perfil.barrio);
      } catch {
        if (activo) setBarrio('');
      }
    };
    void cargarBarrio();
    return () => { activo = false; };
  }, [usuario]);

  const cargar = useCallback(async () => {
    if (!usuario) {
      setReportes([]);
      setCargando(false);
      return;
    }
    setCargando(true);
    try {
      const lista = filtroCategoria
        ? await listarReportesPorCategoria(db, usuario.id, filtroCategoria)
        : await listarReportes(db, usuario.id);
      setReportes(lista);
      setError(null);
    } catch (e) {
      setError(`No se pudieron cargar los reportes. ${String(e)}`);
    } finally {
      setCargando(false);
    }
  }, [db, filtroCategoria, usuario]);

  useFocusEffect(
    useCallback(() => {
      void cargar();
    }, [cargar])
  );

  const guardar = async () => {
    if (!usuario) return;
    const datos = { titulo, categoria, barrio };
    const errorValidacion = validarReporte(datos);
    if (errorValidacion) {
      setError(errorValidacion);
      return;
    }

    setGuardando(true);
    setError(null);
    try {
      await crearReporte(db, usuario.id, datos);
      setTitulo('');
      await cargar();
    } catch (e) {
      setError(`No se pudo guardar el reporte. ${String(e)}`);
    } finally {
      setGuardando(false);
    }
  };

  const actualizarEstado = async (reporte: Reporte) => {
    if (!usuario) return;
    setError(null);
    try {
      await cambiarEstadoReporte(db, reporte.id, usuario.id, !reporte.resuelto);
      await cargar();
    } catch (e) {
      setError(`No se pudo actualizar el reporte. ${String(e)}`);
    }
  };

  const borrar = async (reporte: Reporte) => {
    if (!usuario) return;
    setError(null);
    try {
      await eliminarReporte(db, reporte.id, usuario.id);
      await cargar();
    } catch (e) {
      setError(`No se pudo eliminar el reporte. ${String(e)}`);
    }
  };

  return (
    <FlatList
      style={styles.lista}
      contentContainerStyle={styles.contenidoLista}
      data={reportes}
      keyExtractor={(item) => String(item.id)}
      keyboardShouldPersistTaps="handled"
      ListHeaderComponent={
        <View>
          <Text style={styles.encabezado}>Hola, {usuario?.nombre ?? 'comunidad'}</Text>
          <Text style={styles.subtitulo}>Registra un problema ambiental de tu barrio.</Text>

          <View style={styles.formulario}>
            <Text style={styles.tituloFormulario}>Nuevo reporte</Text>
            <Text style={styles.etiqueta}>¿Qué sucede?</Text>
            <TextInput
              accessibilityLabel="Título del reporte"
              onChangeText={setTitulo}
              placeholder="Ej. Basura acumulada en el parque"
              placeholderTextColor={Colores.textoSuave}
              returnKeyType="done"
              style={styles.entrada}
              value={titulo}
            />

            <Text style={styles.etiqueta}>Categoría</Text>
            <View style={styles.categorias}>
              {categorias.map((opcion) => {
                const seleccionada = categoria === opcion;
                return (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityState={{ selected: seleccionada }}
                    key={opcion}
                    onPress={() => setCategoria(opcion)}
                    style={[styles.chip, seleccionada && styles.chipSeleccionado]}
                  >
                    <Text style={[styles.textoChip, seleccionada && styles.textoChipSeleccionado]}>
                      {opcion}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Text style={styles.etiqueta}>Barrio</Text>
            <TextInput
              accessibilityLabel="Barrio donde ocurre el problema"
              onChangeText={setBarrio}
              placeholder="Nombre del barrio"
              placeholderTextColor={Colores.textoSuave}
              returnKeyType="done"
              style={styles.entrada}
              value={barrio}
            />

            {error ? <Text style={styles.error}>{error}</Text> : null}
            <Pressable
              accessibilityRole="button"
              disabled={guardando}
              onPress={() => void guardar()}
              style={({ pressed }) => [
                styles.botonGuardar,
                (pressed || guardando) && styles.botonPresionado,
              ]}
            >
              {guardando ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.textoBotonGuardar}>Guardar reporte</Text>
              )}
            </Pressable>
          </View>
          <Text style={styles.tituloLista}>Reportes de la comunidad</Text>
          <View style={styles.filtros} accessibilityLabel="Filtrar reportes por categoría">
            {[{ etiqueta: 'Todas', valor: null }, ...categorias.map((opcion) => ({ etiqueta: opcion, valor: opcion }))].map((opcion) => {
              const seleccionada = filtroCategoria === opcion.valor;
              return (
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ selected: seleccionada }}
                  key={opcion.etiqueta}
                  onPress={() => setFiltroCategoria(opcion.valor)}
                  style={[styles.chip, seleccionada && styles.chipSeleccionado]}
                >
                  <Text style={[styles.textoChip, seleccionada && styles.textoChipSeleccionado]}>
                    {opcion.etiqueta}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      }
      ListEmptyComponent={
        cargando ? (
          <ActivityIndicator color={Colores.primario} style={styles.cargando} />
        ) : (
          <Text style={styles.vacio}>
            {filtroCategoria
              ? `No hay reportes de la categoría ${filtroCategoria}.`
              : 'Todavía no hay reportes. ¡Crea el primero!'}
          </Text>
        )
      }
      renderItem={({ item }) => (
        <ReporteItem
          reporte={item}
          onCambiarEstado={() => void actualizarEstado(item)}
          onEliminar={() => void borrar(item)}
        />
      )}
    />
  );
}

const styles = StyleSheet.create({
  lista: {
    backgroundColor: Colores.fondo,
    flex: 1,
  },
  contenidoLista: {
    padding: 18,
    paddingBottom: 32,
  },
  encabezado: {
    color: Colores.texto,
    fontSize: 26,
    fontWeight: '800',
  },
  subtitulo: {
    color: Colores.textoSuave,
    fontSize: 15,
    marginBottom: 18,
    marginTop: 4,
  },
  formulario: {
    backgroundColor: Colores.tarjeta,
    borderColor: Colores.borde,
    borderRadius: 18,
    borderWidth: 1,
    gap: 10,
    marginBottom: 22,
    padding: 16,
  },
  tituloFormulario: {
    color: Colores.texto,
    fontSize: 19,
    fontWeight: '700',
    marginBottom: 2,
  },
  etiqueta: {
    color: Colores.texto,
    fontSize: 14,
    fontWeight: '600',
  },
  entrada: {
    backgroundColor: Colores.fondo,
    borderColor: Colores.borde,
    borderRadius: 10,
    borderWidth: 1,
    color: Colores.texto,
    fontSize: 15,
    minHeight: 46,
    paddingHorizontal: 12,
  },
  categorias: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  filtros: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 14,
  },
  chip: {
    borderColor: Colores.borde,
    borderRadius: 20,
    borderWidth: 1,
    paddingHorizontal: 13,
    paddingVertical: 8,
  },
  chipSeleccionado: {
    backgroundColor: Colores.primario,
    borderColor: Colores.primario,
  },
  textoChip: {
    color: Colores.textoSuave,
    fontSize: 13,
    fontWeight: '600',
  },
  textoChipSeleccionado: {
    color: '#FFFFFF',
  },
  error: {
    color: Colores.error,
    fontSize: 14,
  },
  botonGuardar: {
    alignItems: 'center',
    backgroundColor: Colores.primario,
    borderRadius: 12,
    justifyContent: 'center',
    minHeight: 48,
    marginTop: 2,
  },
  textoBotonGuardar: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  botonPresionado: {
    opacity: 0.7,
  },
  tituloLista: {
    color: Colores.texto,
    fontSize: 19,
    fontWeight: '700',
    marginBottom: 12,
  },
  cargando: {
    marginTop: 20,
  },
  vacio: {
    color: Colores.textoSuave,
    fontSize: 14,
    paddingVertical: 16,
    textAlign: 'center',
  },
});
