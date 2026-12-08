import type { SQLiteDatabase } from 'expo-sqlite';

import { compararSeguro, generarSal, hashContrasena } from '@/seguridad/cifrado';
import { normalizarCorreo } from '@/seguridad/validacion';

export type Usuario = {
  id: number;
  nombre: string;
  correo: string;
};

type UsuarioConCredenciales = Usuario & { hash: string; sal: string };

export type ResultadoLogin =
  | { tipo: 'correcto'; usuario: Usuario }
  | { tipo: 'credenciales_invalidas' }
  | { tipo: 'bloqueado'; segundos: number };

export async function registrarUsuario(
  db: SQLiteDatabase,
  datos: { nombre: string; correo: string; contrasena: string }
): Promise<Usuario> {
  const correo = normalizarCorreo(datos.correo);
  const existente = await db.getFirstAsync<{ id: number }>(
    'SELECT id FROM usuarios WHERE correo = ?',
    correo
  );
  if (existente) throw new Error('Ese correo ya está registrado.');

  const sal = generarSal();
  const hash = await hashContrasena(datos.contrasena, sal);
  try {
    const resultado = await db.runAsync(
      'INSERT INTO usuarios (nombre, correo, hash, sal, creado_en) VALUES (?, ?, ?, ?, ?)',
      datos.nombre.trim(),
      correo,
      hash,
      sal,
      new Date().toISOString()
    );
    return { id: resultado.lastInsertRowId, nombre: datos.nombre.trim(), correo };
  } catch (error) {
    const repetido = await db.getFirstAsync<{ id: number }>(
      'SELECT id FROM usuarios WHERE correo = ?',
      correo
    );
    if (repetido) throw new Error('Ese correo ya está registrado.');
    throw error;
  }
}

export async function autenticarUsuario(
  db: SQLiteDatabase,
  correoIngresado: string,
  contrasena: string
): Promise<ResultadoLogin> {
  const correo = normalizarCorreo(correoIngresado);
  const ahora = Date.now();
  const intento = await db.getFirstAsync<{ fallidos: number; bloqueado_hasta: string | null }>(
    'SELECT fallidos, bloqueado_hasta FROM intentos_login WHERE correo = ?',
    correo
  );

  if (intento?.bloqueado_hasta) {
    const restante = Math.ceil((Date.parse(intento.bloqueado_hasta) - ahora) / 1000);
    if (restante > 0) return { tipo: 'bloqueado', segundos: restante };
  }

  const usuario = await db.getFirstAsync<UsuarioConCredenciales>(
    'SELECT id, nombre, correo, hash, sal FROM usuarios WHERE correo = ?',
    correo
  );
  const hashIngresado = usuario
    ? await hashContrasena(contrasena, usuario.sal)
    : await hashContrasena(contrasena, 'sal-inexistente-ecoreporte');
  const credencialesValidas = usuario !== null && compararSeguro(hashIngresado, usuario.hash);

  if (!credencialesValidas) {
    const fallidos = intento?.bloqueado_hasta ? 1 : (intento?.fallidos ?? 0) + 1;
    const bloqueadoHasta = fallidos >= 3 ? new Date(ahora + 30_000).toISOString() : null;
    await db.runAsync(
      `INSERT INTO intentos_login (correo, fallidos, bloqueado_hasta) VALUES (?, ?, ?)
       ON CONFLICT(correo) DO UPDATE SET fallidos = excluded.fallidos, bloqueado_hasta = excluded.bloqueado_hasta`,
      correo,
      fallidos,
      bloqueadoHasta
    );
    if (bloqueadoHasta) return { tipo: 'bloqueado', segundos: 30 };
    return { tipo: 'credenciales_invalidas' };
  }

  await db.runAsync('DELETE FROM intentos_login WHERE correo = ?', correo);
  return {
    tipo: 'correcto',
    usuario: { id: usuario.id, nombre: usuario.nombre, correo: usuario.correo },
  };
}

export async function obtenerUsuarioDeSesion(
  db: SQLiteDatabase,
  token: string
): Promise<Usuario | null> {
  const sesion = await db.getFirstAsync<Usuario & { expira_en: string }>(
    `SELECT u.id, u.nombre, u.correo, s.expira_en
     FROM sesiones s JOIN usuarios u ON u.id = s.usuario_id
     WHERE s.token = ?`,
    token
  );
  if (!sesion) return null;
  if (Date.parse(sesion.expira_en) <= Date.now()) {
    await db.runAsync('DELETE FROM sesiones WHERE token = ?', token);
    return null;
  }
  return { id: sesion.id, nombre: sesion.nombre, correo: sesion.correo };
}
