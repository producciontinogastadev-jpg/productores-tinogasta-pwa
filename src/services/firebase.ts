import { initializeApp, getApps, getApp, FirebaseApp } from 'firebase/app';
import { getAuth, Auth } from 'firebase/auth';
import {
  getFirestore,
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
  collection,
  doc,
  query,
  setDoc,
  updateDoc,
  where,
  onSnapshot,
  writeBatch,
  Firestore,
  Unsubscribe,
} from 'firebase/firestore';
import { MOCK_PADRON } from '../data/mockData';
import { ProductorPadron, RegistroProductorVid, EstadoRegistro, RolUsuario } from '../types';

// Configuración leída de variables de entorno seguras (Vite)
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || '',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || '',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || '',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || '',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '',
};

// Verifica si la configuración real de Firebase fue provista
export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey &&
  firebaseConfig.authDomain &&
  firebaseConfig.projectId &&
  firebaseConfig.appId
);

export let app: FirebaseApp | null = null;
export let db: Firestore | null = null;
export let auth: Auth | null = null;

if (isFirebaseConfigured) {
  try {
    app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
    auth = getAuth(app);
    try {
      db = initializeFirestore(app, {
        localCache: persistentLocalCache({
          tabManager: persistentMultipleTabManager(),
        }),
      });
    } catch (cacheError) {
      console.warn('No se pudo habilitar la caché persistente de Firestore; se usará caché en memoria.', cacheError);
      db = getFirestore(app);
    }
    console.log('✓ Firebase inicializado correctamente para el proyecto:', firebaseConfig.projectId);
  } catch (err) {
    console.error('Error al inicializar Firebase:', err);
  }
} else {
  console.info(
    'ℹ️ Firebase no configurado aún en .env.local. La aplicación operará con almacenamiento local persistente (IndexedDB).'
  );
}

const COLECCION_REGISTROS = 'registros_productores';
const COLECCION_PADRON = import.meta.env.DEV ? 'demo_padron_productores' : 'padron_productores';

function datosRegistroFirestore(registro: RegistroProductorVid) {
  const { productorExistenteId, ...datosRegistro } = registro;
  return productorExistenteId === undefined
    ? datosRegistro
    : { ...datosRegistro, productorExistenteId };
}

/**
 * Guarda o actualiza un registro en Cloud Firestore.
 */
export async function fsGuardarRegistro(registro: RegistroProductorVid): Promise<void> {
  if (!db) throw new Error('Cloud Firestore no está configurado.');
  const docRef = doc(db, COLECCION_REGISTROS, registro.id);
  await setDoc(docRef, datosRegistroFirestore(registro), { merge: true });
}

/**
 * Escucha cambios en tiempo real en la colección de Firestore.
 */
export function fsEscucharRegistros(
  uid: string,
  rol: RolUsuario,
  onUpdate: (registros: RegistroProductorVid[]) => void,
  onError?: (error: Error) => void,
  onServerSyncChange?: (sincronizado: boolean) => void
): Unsubscribe | null {
  if (!db) return null;

  const colRef = collection(db, COLECCION_REGISTROS);
  const registrosQuery = rol === 'ADMINISTRADOR'
    ? colRef
    : query(colRef, where('creadoPorUid', '==', uid));
  return onSnapshot(
    registrosQuery,
    { includeMetadataChanges: true },
    (snapshot) => {
      const lista: RegistroProductorVid[] = [];
      snapshot.forEach((d) => {
        lista.push(d.data() as RegistroProductorVid);
      });
      onUpdate(lista);
      onServerSyncChange?.(
        !snapshot.metadata.fromCache && !snapshot.metadata.hasPendingWrites
      );
    },
    (err) => {
      console.error('Error al escuchar Firestore:', err);
      if (onError) onError(err);
    }
  );
}

export function fsEscucharPadron(
  onUpdate: (productores: ProductorPadron[]) => void,
  onError?: (error: Error) => void
): Unsubscribe | null {
  if (!db) return null;

  return onSnapshot(
    collection(db, COLECCION_PADRON),
    (snapshot) => {
      onUpdate(snapshot.docs.map((productorDoc) => ({
        ...productorDoc.data(),
        id: productorDoc.id,
      } as ProductorPadron)));
    },
    (err) => {
      console.error('Error al escuchar el padrón de Firestore:', err);
      if (onError) onError(err);
    }
  );
}

export async function fsGuardarProductorPadron(productor: ProductorPadron): Promise<void> {
  if (!db) throw new Error('Cloud Firestore no está configurado.');
  await setDoc(doc(db, COLECCION_PADRON, productor.id), productor, { merge: true });
}

export async function fsGuardarRegistroYPadron(
  registro: RegistroProductorVid,
  productor: ProductorPadron
): Promise<void> {
  const firestore = db;
  if (!firestore) throw new Error('Cloud Firestore no está configurado.');

  const batch = writeBatch(firestore);
  batch.set(doc(firestore, COLECCION_REGISTROS, registro.id), datosRegistroFirestore(registro), {
    merge: true,
  });
  batch.set(doc(firestore, COLECCION_PADRON, productor.id), productor, { merge: true });
  await batch.commit();
}

export async function fsCargarPadronDemo(): Promise<void> {
  if (!import.meta.env.DEV) {
    throw new Error('La carga de datos ficticios solo está habilitada en desarrollo.');
  }
  const firestore = db;
  if (!firestore) throw new Error('Cloud Firestore no está configurado.');

  const batch = writeBatch(firestore);
  MOCK_PADRON.forEach((productor) => {
    batch.set(doc(firestore, 'demo_padron_productores', productor.id), productor, { merge: true });
  });
  await batch.commit();
}

/**
 * Actualiza el estado de un registro en Firestore (ej. confirmación, baja lógica o restauración).
 */
export async function fsActualizarEstado(
  id: string,
  nuevoEstado: EstadoRegistro,
  extras: Partial<RegistroProductorVid> = {}
): Promise<void> {
  if (!db) return;
  const docRef = doc(db, COLECCION_REGISTROS, id);
  await updateDoc(docRef, {
    estado: nuevoEstado,
    ...extras,
  });
}

