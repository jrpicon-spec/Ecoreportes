import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { useSQLiteContext } from 'expo-sqlite';

import { generarToken } from '@/seguridad/cifrado';
import { borrarToken, guardarToken, leerToken } from '@/storage/sesion';
import { obtenerUsuarioDeSesion, type Usuario } from '@/db/usuarios';

type SesionContexto = {
  usuario: Usuario | null;
  cargando: boolean;
  iniciarSesion: (usuario: Usuario) => Promise<void>;
  cerrarSesion: () => Promise<void>;
};

const Contexto = createContext<SesionContexto | null>(null);

export function SesionProvider({ children }: { children: ReactNode }) {
  const db = useSQLiteContext();
  const [usuario, setUsuario] = useState<Usuario | null>(null);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    let activo = true;
    const restaurar = async () => {
      try {
        const token = await leerToken();
        if (!token) return;
        const usuarioGuardado = await obtenerUsuarioDeSesion(db, token);
        if (usuarioGuardado && activo) {
          setUsuario(usuarioGuardado);
        } else {
          await borrarToken();
        }
      } catch {
        if (activo) setUsuario(null);
      } finally {
        if (activo) setCargando(false);
      }
    };
    void restaurar();
    return () => {
      activo = false;
    };
  }, [db]);

  const iniciarSesion = useCallback(async (cuenta: Usuario) => {
    const token = generarToken();
    const expira = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
    await db.runAsync(
      'INSERT INTO sesiones (token, usuario_id, expira_en) VALUES (?, ?, ?)',
      token,
      cuenta.id,
      expira
    );
    try {
      await guardarToken(token);
      setUsuario(cuenta);
    } catch (error) {
      await db.runAsync('DELETE FROM sesiones WHERE token = ?', token);
      throw error;
    }
  }, [db]);

  const cerrarSesion = useCallback(async () => {
    const token = await leerToken();
    try {
      if (token) await db.runAsync('DELETE FROM sesiones WHERE token = ?', token);
    } finally {
      await borrarToken();
      setUsuario(null);
    }
  }, [db]);

  const valor = useMemo(
    () => ({ usuario, cargando, iniciarSesion, cerrarSesion }),
    [usuario, cargando, iniciarSesion, cerrarSesion]
  );

  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}

export function useSesion(): SesionContexto {
  const contexto = useContext(Contexto);
  if (!contexto) throw new Error('useSesion debe usarse dentro de SesionProvider.');
  return contexto;
}
