import {
  browserLocalPersistence,
  onAuthStateChanged,
  setPersistence,
  signInWithEmailAndPassword,
  signOut,
  type User,
} from 'firebase/auth';
import { doc, onSnapshot, type Unsubscribe } from 'firebase/firestore';
import { auth, db } from './firebase';
import type { PerfilUsuario } from '../types';

const COLECCION_USUARIOS = 'usuarios';

export async function iniciarSesion(email: string, password: string): Promise<void> {
  if (!auth) throw new Error('Firebase Authentication no está configurado.');

  await setPersistence(auth, browserLocalPersistence);
  await signInWithEmailAndPassword(auth, email.trim(), password);
}

export function cerrarSesion(): Promise<void> {
  if (!auth) throw new Error('Firebase Authentication no está configurado.');
  return signOut(auth);
}

export function observarSesion(
  callback: (usuario: User | null) => void,
  onError: (error: Error) => void
): Unsubscribe | null {
  if (!auth) return null;
  return onAuthStateChanged(auth, callback, onError);
}

export function escucharPerfil(
  uid: string,
  onPerfil: (perfil: PerfilUsuario | null) => void,
  onError: (error: Error) => void
): Unsubscribe {
  if (!db) throw new Error('Cloud Firestore no está configurado.');

  return onSnapshot(
    doc(db, COLECCION_USUARIOS, uid),
    (snapshot) => {
      if (!snapshot.exists()) {
        onPerfil(null);
        return;
      }

      const datos = snapshot.data();
      const rol = datos.rol;
      if (
        typeof datos.email !== 'string' ||
        typeof datos.nombre !== 'string' ||
        typeof datos.activo !== 'boolean' ||
        (rol !== 'AGENTE' && rol !== 'ADMINISTRADOR')
      ) {
        onPerfil(null);
        return;
      }

      onPerfil({
        email: datos.email,
        nombre: datos.nombre,
        rol,
        activo: datos.activo,
      });
    },
    onError
  );
}
