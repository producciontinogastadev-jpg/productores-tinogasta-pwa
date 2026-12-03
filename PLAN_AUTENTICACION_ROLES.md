# Plan: Autenticación con Firebase y gestión de roles

- **Estado:** código implementado y perfiles temporales provisionados; publicación de reglas y pruebas remotas pendientes.
- **Actualizado:** 2026-12-03
- **Objetivo:** reemplazar el cambio libre de rol Agente/Oficina por un inicio de sesión real con Firebase Authentication y permisos por rol en Firestore.
- **Alcance:** piloto Propuesta 1. No incluye auto-registro ni ABM completo de usuarios; los usuarios se crean desde la consola de Firebase.
- **Documento de continuidad:** si se cortan los tokens, retomar desde la primera casilla sin marcar de la sección "Checklist".

---

## Estado comprobado al 2026-12-03

- Implementados login Email/Password sin registro desde la PWA, persistencia local de sesión y lectura en tiempo real de `usuarios/{uid}`.
- Configurada caché persistente Firestore en IndexedDB, con soporte multi-pestaña y fallback explícito a caché en memoria si el navegador no la admite.
- Implementadas vistas protegidas por `AGENTE` / `ADMINISTRADOR`; en producción no se permite el selector de rol ni el modo demo.
- Añadido `creadoPorUid` a los registros enviados desde una sesión autenticada.
- Reemplazadas las reglas abiertas de Firestore por reglas que requieren perfil activo. El agente puede crear solicitudes propias pendientes; el administrador puede gestionarlas.
- `npm.cmd run build`: correcto (TypeScript + Vite, 1607 módulos).
- Se crearon y verificaron los documentos de perfil temporales `AGENTE` y `ADMINISTRADOR` en `usuarios`, ambos con `activo: true`. No se guardaron UID ni contraseñas.
- La revisión de nombres en `.env.local` encontró solo `VITE_SHEETS_WEBHOOK_URL`; no están configuradas variables `VITE_FIREBASE_*`.
- No se publicaron ni probaron las reglas contra el proyecto remoto.
- Inspección inicial del 2026-12-03: el proyecto remoto tiene Cloud Firestore y la colección `registros_productores`; no se revisaron los valores de sus documentos. Email/Password aparece habilitado. En esa inspección aún no se habían creado cuentas ni perfiles.
- Actualización posterior del 2026-12-03: se crearon y verificaron los dos perfiles temporales autorizados. No se modificaron documentos de productores ni se publicaron reglas. El login desde la PWA y la sincronización remota siguen sin probarse.
- **Bloqueo de seguridad relacionado:** el Webhook actual de Apps Script es público. La autenticación de la PWA y las reglas de Firestore no impiden invocar directamente ese endpoint; antes de cargar datos reales hay que decidir y verificar su protección del lado servidor.
- **Fuentes del código:** la app versionada está en la raíz Git. Existe otra copia no trackeada en `Propuestas/Propuesta 1 - Alta y Actualizacion Controlada/`; no desplegar ni mezclar esa copia sin compararla.

---

## 1. Decisiones de diseño

| Tema | Decisión recomendada | Por qué |
|---|---|---|
| Método de login | Email + contraseña (Firebase Auth) | Simple, sin costo, no requiere backend propio |
| Dónde vive el rol | Documento `usuarios/{uid}` en Firestore con campo `rol` | Se puede cambiar sin redeploy y el cliente lo escucha en tiempo real |
| Claims personalizados | No por ahora | Requiere Admin SDK/Cloud Functions o script con service account; más complejo para el piloto |
| Alta de usuarios | Manual desde Firebase Console | Evita implementar ABM y validaciones extra |
| Roles válidos | `AGENTE` y `ADMINISTRADOR` | Ya existen en `src/types/index.ts` |
| Sesión | Persistencia local (`browserLocalPersistence`) | Mantiene la sesión en el celular de campo |
| Modo sin Firebase | Solo en desarrollo local | En producción sin Firebase no se permite operar |

### Flujo de permisos

- **AGENTE:** inicia sesión, carga/actualiza productores, guarda local/offline y envía a revisión. No ve Oficina ni puede confirmar, dar de baja, restaurar ni editar registros confirmados.
- **ADMINISTRADOR:** inicia sesión, revisa, confirma, corrige, da de baja y restaura. Es el único que puede escribir en la planilla desde la app.
- **Cambio de rol:** se edita el campo `rol` del documento `usuarios/{uid}` en Firestore Console. El cliente escucha ese documento y actualiza la interfaz sin reinstalar nada.

---

## 2. Arquitectura de archivos

### Nuevos

- `src/services/auth.ts`: login, logout y observación de sesión.
- `src/context/AuthContext.tsx`: estado global de sesión y perfil.
- `src/components/Login.tsx`: pantalla de inicio de sesión.
- `src/components/AuthGate.tsx`: protección de vistas y aviso cuando falta un perfil o está inactivo.
- `firebase.json` y `.firebaserc` (si se usa Firebase CLI para desplegar reglas).

### Modificados

- `src/main.tsx`: envolver `<App />` con `AuthProvider`.
- `src/App.tsx`: usar sesión/perfil en lugar del estado `rol` y de los emails fijos.
- `src/components/Navbar.tsx`: quitar el selector de rol; mostrar usuario, rol y botón "Salir".
- `src/types/index.ts`: agregar `PerfilUsuario` y `creadoPorUid` al registro.
- `firestore.rules`: reglas por rol.
- `src/components/AgentForm.tsx` y `src/App.tsx`: guardar `creadoPor`/`creadoPorUid` reales.
- `PENDIENTES.md`, `05_plan_piloto/PRUEBAS_ACEPTACION.md`, bitácora y `avances.md`.

---

## 3. Fase 0 — Respaldo antes de tocar nada

- [x] Conservar en el historial Git las reglas previas abiertas; no se crea un backup desplegable con acceso público.
- [x] Verificar que el build actual compila: `npm.cmd run build` (2026-12-03).
- [x] Verificar las dos cuentas temporales de prueba en Authentication; no registrar emails ni UID en este documento.
- [x] Confirmar que se tiene acceso de administrador a Firebase Console del proyecto `productores-tinogasta`.
- [ ] No guardar contraseñas en el repositorio ni en este documento.

---

## 4. Fase 1 — Configurar Firebase Authentication

- [x] Abrir Firebase Console → proyecto `productores-tinogasta` → **Authentication**.
- [x] Pestaña **Sign-in method** → habilitar **Email/Password** (solo ese proveedor; verificado el 2026-12-03).
- [x] Pestaña **Users** → **Add user** para cada persona de prueba:
  - Agente de campo: email institucional + contraseña temporal.
  - Administrador de oficina: email institucional + contraseña temporal.
- [x] Verificar los **UID** de ambas cuentas de prueba (no guardar contraseñas).
- [ ] Pedir a cada usuario que cambie la contraseña en el primer ingreso (o definir contraseña definitiva).
- [ ] Opcional: en **Settings → User actions**, deshabilitar auto-registro si la consola lo permite para el proyecto.

> Nota: el `apiKey` de Firebase no es un secreto; la seguridad real está en las reglas y en Auth.

---

## 5. Fase 2 — Modelo de usuarios y roles en Firestore

Crear la colección `usuarios` con un documento por UID:

```
usuarios/{uid}
  email: "agente.campo@tinogasta.gob.ar"
  nombre: "Nombre y Apellido"
  rol: "AGENTE" | "ADMINISTRADOR"
  activo: true
  creadoEn: <timestamp>
```

- [x] Crear `usuarios/{uid_del_admin}` con `rol: "ADMINISTRADOR"` y `activo: true`.
- [x] Crear `usuarios/{uid_del_agente}` con `rol: "AGENTE"` y `activo: true`.
- [x] Verificar que ambos documentos existan y tengan el rol y estado activo esperados.
- [ ] Probar el inicio de sesión del administrador antes de desplegar reglas restrictivas.
- [ ] Definir que `activo: false` equivale a usuario bloqueado.

> Estado remoto actualizado el 2026-12-03: ambos perfiles temporales están creados y verificados. No publicar reglas restrictivas hasta probar el login administrativo y validar las reglas.

### Cambio de rol

- [ ] Para promover/degradar: editar `rol` del documento `usuarios/{uid}`.
- [ ] El cliente escucha el documento con `onSnapshot`, por lo que la interfaz cambia sin redeploy.
- [ ] Si el usuario está desconectado, el cambio se aplica al recuperar conexión o al recargar.
- [ ] El ABM de usuarios/roles desde la app queda fuera del alcance del piloto.

---

## 6. Fase 3 — Código

### 6.1 `src/services/auth.ts`

El siguiente bloque es un boceto inicial del plan y no debe copiarse sobre la implementación actual. La fuente vigente es `src/services/auth.ts`.

```ts
import {
  getAuth,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  setPersistence,
  browserLocalPersistence,
  type User,
} from 'firebase/auth';
import { doc, getDoc, onSnapshot } from 'firebase/firestore';
import { app, db } from './firebase'; // exportar app/db desde firebase.ts
import type { PerfilUsuario } from '../types';

const auth = getAuth(app);

export async function loginConEmail(email: string, password: string): Promise<User> {
  await setPersistence(auth, browserLocalPersistence);
  const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
  return cred.user;
}

export function cerrarSesion(): Promise<void> {
  return signOut(auth);
}

export function observarSesion(callback: (user: User | null) => void) {
  return onAuthStateChanged(auth, callback);
}

export async function obtenerPerfil(uid: string): Promise<PerfilUsuario | null> {
  const snap = await getDoc(doc(db, 'usuarios', uid));
  return snap.exists() ? (snap.data() as PerfilUsuario) : null;
}

export function escucharPerfil(uid: string, callback: (perfil: PerfilUsuario | null) => void) {
  return onSnapshot(doc(db, 'usuarios', uid), (snap) => {
    callback(snap.exists() ? (snap.data() as PerfilUsuario) : null);
  });
}
```

- [x] Exportar `app`, `db` y `auth` desde `src/services/firebase.ts`.
- [x] Manejar `!isFirebaseConfigured`: demo solo en desarrollo y bloqueo en producción.

### 6.2 `src/context/AuthContext.tsx`

Estado:

```ts
{
  usuario: User | null;
  perfil: PerfilUsuario | null;
  cargando: boolean;
  iniciarSesion: (email, password) => Promise<void>;
  salir: () => Promise<void>;
}
```

- [x] Suscribirse con `observarSesion`.
- [x] Cuando hay usuario, suscribirse a `escucharPerfil(uid)`.
- [x] Al desmontar o cambiar de usuario, cancelar el listener del perfil.
- [x] Exponer un hook `useAuth()`.

### 6.3 `src/components/Login.tsx`

- [x] Formulario con email, contraseña, botón "Ingresar", estado de carga y mensaje de error.
- [x] Traducir errores comunes: credenciales inválidas, usuario deshabilitado, demasiados intentos, red.
- [x] No mostrar enlaces de registro.
- [x] Branding institucional similar al Navbar.

### 6.4 `src/main.tsx`

```tsx
<React.StrictMode>
  <AuthProvider>
    <App />
  </AuthProvider>
</React.StrictMode>
```

- [x] Envolver la app con `AuthProvider` y proteger las vistas mediante `AuthGate`.

### 6.5 `src/App.tsx`

- [x] Eliminar el rol libre en producción; se obtiene del perfil autenticado (el selector queda solo en desarrollo).
- [x] Reemplazar la identidad fija por la identidad autenticada y el nombre del perfil.
- [ ] Lógica de render:

```
si no hay Firebase configurado:
  mantener modo demo local (solo desarrollo)
si cargando:
  mostrar loader
si no hay usuario:
  mostrar <Login />
si hay usuario pero no perfil:
  mostrar <AccesoPendiente />
si hay perfil activo:
  rol = perfil.rol
  AGENTE -> AgentForm
  ADMINISTRADOR -> AdminReview
```

- [ ] Pasar el email real como `usuarioAdmin` a `AdminReview` (para `revisadoPor`) y como `creadoPor` en las altas del agente.
- [x] Agregar `creadoPorUid` a las cargas online y offline desde `usuario.uid`.
- [ ] En `handleConfirmarRegistro`, `handleBajaLogica`, `handleRestaurar` y `handleActualizarRegistro`, usar el email del usuario autenticado.
- [ ] Si `perfil.activo === false`, cerrar sesión y mostrar mensaje de usuario bloqueado.

### 6.6 `src/components/Navbar.tsx`

- [x] Quitar el selector libre de rol en producción.
- [x] Mostrar identidad autenticada, rol y botón "Salir".
- [x] Mantener el simulador de conectividad solo en desarrollo local.
- [x] Actualizar las props que recibe desde `App.tsx`.

### 6.7 `src/types/index.ts`

```ts
export interface PerfilUsuario {
  email: string;
  nombre: string;
  rol: RolUsuario;
  activo: boolean;
  creadoEn?: unknown;
}
```

- [x] Agregar `PerfilUsuario`.
- [x] Agregar `creadoPorUid?: string` a `RegistroProductorVid`.

---

## 7. Fase 4 — Reglas de Firestore

Reglas implementadas en `firestore.rules`:

- Los documentos de perfil no pueden crearse ni modificarse desde el cliente; se provisionan en Firebase Console.
- Solo perfiles activos pueden leer el padrón.
- El agente puede leer solo las solicitudes donde `creadoPorUid` coincide con su UID; la PWA filtra su consulta por ese UID. El administrador puede leer toda la cola.
- Un agente puede crear solicitudes propias con estado `PENDIENTE`, sin marcar que ya fueron enviadas a Sheets.
- Solo el administrador puede modificar registros; no se permite el borrado físico.
- Las reglas están versionadas en Git, pero no se han publicado ni probado contra el proyecto remoto.

Pendiente antes de publicar:

- [x] Crear y verificar los perfiles temporales, incluido el administrador.
- [ ] Publicar y probar reglas en Rules Playground o Emulator con usuario activo, agente, administrador y usuario sin perfil.
- [ ] Confirmar que el agente lee sus solicitudes, no puede leer solicitudes de otro UID y el administrador puede leer la cola completa.
- [ ] Revisar el costo asociado a lecturas del perfil en las reglas.
- [x] El conjunto previo de reglas abiertas se conserva en el historial Git; no se crea un archivo backup que pueda desplegarse accidentalmente.

### Migración opcional de registros existentes

- [ ] Script/consola para completar `creadoPorUid` en registros viejos comparando `creadoPor` (email) con el usuario de Auth.
- [ ] Si no se migra, documentar que el agente no puede editar registros históricos.

---

## 8. Fase 5 — Despliegue de reglas

Opción A (consola, más simple):

- [ ] Firebase Console → Firestore Database → Rules → pegar el contenido → **Publish**.

Opción B (CLI):

- [ ] `firebase login`
- [ ] `firebase init firestore` (elegir proyecto existente y conservar `firestore.rules`)
- [ ] `firebase deploy --only firestore:rules`

Verificación:

- [ ] Reglas publicadas sin errores de sintaxis.
- [ ] El administrador puede leer/escribir.
- [ ] Un usuario sin perfil recibe permiso denegado.

---

## 9. Fase 6 — Pruebas

- Estado: pendientes pruebas en el proyecto remoto; el build local no verifica autenticación ni reglas.
- [ ] Login correcto como agente → solo ve el formulario de campo.
- [ ] Login correcto como administrador → ve la bandeja de Oficina.
- [ ] Contraseña incorrecta → mensaje claro, sin acceso.
- [ ] Usuario sin documento en `usuarios` → pantalla "Acceso pendiente", sin datos.
- [ ] `activo: false` → sesión cerrada o acceso denegado.
- [ ] Agente no ve botones de confirmar, baja, restaurar ni corregir.
- [ ] Agente intenta escribir directo en Firestore un registro confirmado → denegado por reglas.
- [ ] Agente consulta la cola con su UID → solo recibe sus solicitudes; con otro UID la consulta debe ser denegada.
- [ ] Administrador confirma, da de baja y restaura → funciona y persiste.
- [ ] Cambiar `rol` en Firestore → la app del usuario se actualiza (listener) o al recargar.
- [ ] Cerrar sesión → vuelve al Login y no se puede navegar sin autenticarse.
- [ ] Sesión persistente: cerrar y reabrir la PWA → sigue logueado.
- [ ] Offline: usuario ya logueado abre la PWA sin conexión → puede cargar y guardar local.
- [ ] Actualizar PA-01, PA-05 y PA-09 en `05_plan_piloto/PRUEBAS_ACEPTACION.md` con el resultado real.

---

## 10. Fase 7 — Documentación y entrega

- [x] Actualizar `PENDIENTES.md` con el estado de implementación y las tareas de consola.
- [x] Actualizar `04_seminario/ETAPA-4-DESARROLLO/avances.md` con avance comprobado, sin cerrar la etapa.
- [x] Registrar la sesión en `03_pasantia/bitacora/REGISTRO_SESIONES.md` y crear la bitácora del día.
- [ ] Documentar en el manual de usuario cómo iniciar sesión y cómo se cambia un rol (sin contraseñas).
- [ ] Anotar que el ABM de usuarios queda fuera del piloto.

---

## 11. Checklist resumido

- [x] Reglas anteriores conservadas en el historial Git
- [x] Email/Password habilitado
- [x] Cuentas temporales creadas en Auth (agente y administrador)
- [x] Documentos `usuarios/{uid}` de prueba creados con rol y activo
- [x] `auth.ts` implementado
- [x] `AuthContext.tsx` implementado
- [x] `Login.tsx` implementado
- [x] `main.tsx` envuelto con `AuthProvider`
- [x] `App.tsx` usa sesión/perfil en producción
- [x] `Navbar.tsx` muestra usuario/rol y botón Salir
- [x] `creadoPorUid` agregado a las altas
- [x] Reglas de Firestore actualizadas en el repositorio; falta probarlas remotamente
- [ ] Reglas desplegadas
- [ ] Pruebas de la Fase 6 ejecutadas
- [x] Documentación actualizada: perfiles temporales creados y verificados; reglas y pruebas remotas siguen pendientes.
- [ ] Commit y push

---

## 12. Riesgos y rollback

| Riesgo | Mitigación |
|---|---|
| Quedarse sin administrador y no poder escribir | Crear y comprobar el perfil admin antes de publicar reglas restrictivas |
| Reglas con error de sintaxis | Probar en Rules Playground antes de publicar |
| Usuarios sin perfil no pueden entrar | Pantalla "Acceso pendiente" + crear documentos desde consola |
| Registros viejos sin `creadoPorUid` | Editables por admin; migración opcional |
| Token vencido sin conexión | Firebase Auth mantiene sesión local; al reconectar se refresca |
| Cambio de rol no visible | Listener `onSnapshot` sobre el perfil + recarga manual como respaldo |

Rollback:

- [ ] Si el acceso falla, corregir/perfeccionar las reglas manteniendo la autenticación; no volver a publicar reglas abiertas.
- [ ] Si hace falta revertir código, hacerlo con un commit de reversión revisado; las reglas de Firestore deben permanecer restrictivas.

---

## 13. Notas de seguridad

- No guardar contraseñas, códigos de recuperación ni claves privadas en el repositorio.
- El `apiKey` de Firebase es público por diseño; no confundirlo con una credencial secreta.
- Las reglas de Firestore son la barrera real: ocultar botones no alcanza.
- Activar 2FA en la cuenta de Google del proyecto.
- Mantener el repositorio privado.
- Rotar la contraseña de la cuenta del proyecto si estuvo expuesta.
- Evaluar a futuro claims personalizados o Cloud Functions para endurecer la gestión de roles.

---

## 14. Próximo paso al retomar

1. Abrir la sección "Checklist resumido".
2. Continuar desde la primera casilla sin marcar.
3. Si se cortó durante la Fase 3, revisar qué archivos ya existen y no volver a crearlos.
4. El documento del administrador ya fue verificado; probar su login y validar las reglas antes de publicarlas.
5. Antes de permitir datos reales, resolver el control de acceso del Webhook público de Apps Script.
