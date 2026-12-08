import * as Crypto from 'expo-crypto';

// Cuántas veces se repite el hash. Más vueltas = más lento para un atacante.
export const ITERACIONES = 1000;

const aHex = (bytes: Uint8Array) => Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');

/** Sal: 16 bytes aleatorios, distinta para cada usuario. */
export function generarSal(): string {
  return aHex(Crypto.getRandomBytes(16));
}

/** Token de sesión: 32 bytes aleatorios (imposible de adivinar). */
export function generarToken(): string {
  return aHex(Crypto.getRandomBytes(32));
}

/**
 * Hash de la contraseña con sal y estiramiento (SHA-256 repetido).
 * La contraseña NUNCA se guarda: solo este resultado.
 * Nota: en un servidor real se usa bcrypt o Argon2.
 */
export async function hashContrasena(contrasena: string, sal: string, iteraciones = ITERACIONES): Promise<string> {
  let hash = sal + contrasena;
  for (let i = 0; i < iteraciones; i++) {
    hash = await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, sal + hash);
  }
  return hash;
}

/** Compara dos textos tardando lo mismo aunque difieran al inicio (evita ataques de tiempo). */
export function compararSeguro(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diferencia = 0;
  for (let i = 0; i < a.length; i++) diferencia |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diferencia === 0;
}
export type DatosRegistro = {
  nombre: string;
  correo: string;
  contrasena: string;
  confirmacion: string;
};

export const REGEX_CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Reglas de una contraseña aceptable. Se muestran en vivo en el registro. */
export const REGLAS_CONTRASENA: { texto: string; cumple: (c: string) => boolean }[] = [
  { texto: 'Al menos 8 caracteres', cumple: (c) => c.length >= 8 },
  { texto: 'Una letra', cumple: (c) => /[A-Za-zÁÉÍÓÚáéíóúÑñ]/.test(c) },
  { texto: 'Un número', cumple: (c) => /\d/.test(c) },
];

export const normalizarCorreo = (correo: string) => correo.trim().toLowerCase();

/** Devuelve el primer error encontrado o null si todo es válido. */
export function validarRegistro(d: DatosRegistro): string | null {
  if (d.nombre.trim().length < 3) return 'El nombre debe tener al menos 3 caracteres.';
  if (!REGEX_CORREO.test(normalizarCorreo(d.correo))) return 'El correo no tiene un formato válido.';
  const falla = REGLAS_CONTRASENA.find((r) => !r.cumple(d.contrasena));
  if (falla) return `La contraseña necesita: ${falla.texto.toLowerCase()}.`;
  if (d.contrasena !== d.confirmacion) return 'Las contraseñas no coinciden.';
  return null;
}

export function validarLogin(correo: string, contrasena: string): string | null {
  if (!REGEX_CORREO.test(normalizarCorreo(correo))) return 'Escribe un correo válido.';
  if (contrasena.length === 0) return 'Escribe tu contraseña.';
  return null;
}
