# Revisión de entrega - Pendientes y hallazgos

Fecha de revisión: 2026-11-25
Propósito: dejar registrado todo lo detectado en la revisión previa a la entrega de la Pasantía, para retomarlo cuando haya más tokens/tiempo.
No contiene credenciales ni datos personales.

---

## 0. Contexto de la entrega

- Se entrega únicamente la **Propuesta 1** (piloto del rubro VID) como muestra funcional.
- Al momento de la entrega se va a **cambiar la planilla de Google Sheets** y **crear un nuevo Apps Script** asociado a esa planilla nueva, porque la actual está desactualizada.
- Lo anterior cambia el checklist: el Webhook y las variables de entorno deben reconfigurarse contra la planilla nueva.

---

## 1. Estado verificado en esta revisión

- [x] `pnpm run build` compila sin errores (TypeScript 5.6 + Vite 5, 1600 módulos).
- [x] Netlify responde 200 y sirve el bundle de producción.
- [x] El bundle desplegado contiene la URL del Webhook y la configuración de Firebase.
- [x] Webhook online al momento de revisar: `{"status":"online","hoja":"REGISTRO","totalFilas":10325}`.
- [x] Firestore configurado (`productores-tinogasta`), con reglas de lectura/escritura abiertas.
- [x] La selección de productor existente en el formulario del agente y el modal de detalle en Oficina están implementados.
- [x] El historial de Git fue limpiado de archivos sensibles y se hizo force-push (ver sección 8).

---

## 2. Bloqueante funcional: la función nueva no busca en el padrón real

**Problema**
- El buscador del agente usa sólo `productoresRegistrados` (estado de la app):
  - `src/components/AgentForm.tsx:73` (filtro de `productoresRegistrados`)
  - La lista proviene de Firestore/IndexedDB en `src/App.tsx:60-77` y `src/App.tsx:34-57`.
- La vista de Oficina también lista sólo `registros`:
  - `src/components/AdminReview.tsx:50` (filtro de `registros`)
- El `doGet` del Webhook devuelve sólo el conteo, no las filas:
  - `google-apps-script/Webhook.js:26-40`
- Al revisar, Firestore tenía **un solo registro** (`rec-002`, originado en datos mock).

**Consecuencia**
- El agente no puede seleccionar a los ~10.325 productores reales de la planilla si antes no fueron cargados por la app.
- Oficina no puede "ver el registro de cualquier productor, tenga o no registro en la app".
- La prevención de duplicados sólo funciona para productores ya cargados por la PWA.

**Qué falta implementar**
- [ ] Agregar lectura del padrón desde Apps Script (por ejemplo `doGet?action=buscar&q=...` o `action=detalle&dni=...`), devolviendo sólo los campos necesarios.
- [ ] Crear el cliente de lectura en `src/services/sheets.ts`.
- [ ] Integrar en el formulario del agente (búsqueda por nombre/DNI/rubro) y en Oficina (ver cualquier productor).
- [ ] Evitar volcar las 10.000 filas completas al cliente: búsqueda bajo demanda con debounce y límite de resultados.
- [ ] No incluir datos personales reales en el repositorio; leerlos siempre desde la planilla autorizada.

**Nota de alcance**
- Si para mañana la demo se limita a productores creados desde la app, se puede mostrar el flujo, pero **no afirmar** que busca en todo el padrón.

---

## 3. Migración a la planilla nueva + Apps Script nuevo

- [ ] Elegir/convertir la planilla nueva en Google Sheets.
- [ ] Confirmar que la pestaña de datos se llama `REGISTRO` o ajustar `NOMBRE_HOJA` en `google-apps-script/Webhook.js:20`.
- [ ] Confirmar la fila donde inician los datos (hoy `FILA_INICIO_DATOS = 6` en `Webhook.js:21`) y ajustarla si cambia.
- [ ] Verificar el mapeo de columnas A a AX y la fórmula de AH (`=AG{fila}/10000`) contra la planilla nueva (`Webhook.js:164-314`).
- [ ] Pegar la versión del repo `google-apps-script/Webhook.js` en el Apps Script de la planilla nueva.
- [ ] Implementar como Aplicación Web (ejecutar como dueño, acceso "cualquier usuario").
- [ ] Copiar la nueva URL `/exec`.
- [ ] Actualizar `VITE_SHEETS_WEBHOOK_URL` en `.env.local` y en las variables de entorno de Netlify.
- [ ] Volver a desplegar el sitio en Netlify.
- [ ] Probar `GET` al nuevo Webhook y confirmar `totalFilas`.
- [ ] Hacer un ALTA ficticia en la planilla nueva, verificar fila y fórmula, y luego borrar la fila de prueba.
- [ ] Hacer una ACTUALIZACIÓN de un productor conocido y verificar que **no cree una fila nueva**.
- [ ] Desactivar/archivar la implementación del Apps Script viejo para que la URL anterior deje de aceptar escrituras.

---

## 4. Correcciones de código importantes

### 4.1 Variable de entorno local incorrecta
- `src/services/sheets.ts:7` lee `VITE_SHEETS_WEBHOOK_URL`.
- `.env.local` tenía `VITE_SHEETS_URL`, por lo que en local corre en modo simulación.
- En Netlify funciona porque la variable está configurada en el panel del sitio.
- [x] Corregir `.env.local` a `VITE_SHEETS_WEBHOOK_URL=".../exec"` (o mantener ambas).
- [ ] Confirmar en Netlify que exista `VITE_SHEETS_WEBHOOK_URL` y las `VITE_FIREBASE_*`.

### 4.2 Confirmación marcada como exitosa aunque Sheets falle
- `src/App.tsx:174-237` (`handleConfirmarRegistro`):
  - Si el Webhook falla, igual marca `CONFIRMADO`, `enviadoSheets: true` y una fila por defecto (`filaGenerada = 10325`).
- [ ] Sólo marcar `CONFIRMADO` cuando `resultadoSheets.success === true`.
- [ ] Si falla, dejar el registro `PENDIENTE`, mostrar el error y permitir reintento.
- [ ] No inventar número de fila por defecto.

### 4.3 Posible duplicado en actualizaciones
- `google-apps-script/Webhook.js:68-78`: si es ACTUALIZACIÓN y no encuentra fila, **crea una nueva**.
- `google-apps-script/Webhook.js:100-125`: sólo busca por DNI (col C) o Nº de registro (col A).
- [ ] Si es ACTUALIZACIÓN y no hay coincidencia, devolver error en vez de crear fila (o definir una regla explícita).
- [ ] Agregar búsqueda de respaldo por nombre normalizado (col B) y, si aplica, por DNI numérico.
- [ ] Validar que DNI/Nº no vengan vacíos antes de decidir alta vs actualización.

### 4.4 Historial de auditoría no persiste
- `src/App.tsx:223`, `:263`, `:296`: sólo se actualiza el estado con `dbActualizarEstado` / `fsActualizarEstado`.
- Ese historial agregado en memoria se pierde al recargar.
- [ ] Guardar el registro completo (con `historial`) en IndexedDB y Firestore al confirmar, dar de baja y restaurar.
- [ ] O extender `fsActualizarEstado` y `dbActualizarEstado` para aceptar `historial`/extras.

### 4.5 Cambios posteriores a la confirmación no se reflejan en Sheets
- `handleActualizarRegistro`, `handleBajaLogica` y `handleRestaurar` (`src/App.tsx:240-314`) sólo escriben local/Firestore.
- [x] Propagar a Sheets ediciones de registros ya confirmados (fila exacta vía `filaSheets`).
- [x] Propagar bajas lógicas y restauraciones usando el prefijo `[BAJA LOGICA]` / `[RESTAURADO]` en la columna de Observaciones (Col AD).
- [ ] Verificar en vivo las acciones BAJA y RESTAURACION contra la planilla definitiva.

### 4.6 Datos mock y de prueba
- `src/App.tsx:40-44` siembra `MOCK_REGISTROS` cuando IndexedDB está vacío.
- `src/components/AgentForm.tsx:125-154` tiene el botón "Cargar ejemplo nuevo".
- En producción quedó `rec-002` (productor ficticio CARRIZO) en Firestore.
- [x] No sembrar mocks cuando Firebase está configurado, o controlarlo con un flag `DEMO`.
- [x] Deshabilitar/ocultar "Cargar ejemplo nuevo" para la entrega.
- [ ] Limpiar de Firestore los registros ficticios antes de la demo.
- [ ] Limpiar IndexedDB de los navegadores usados en la demo.
- [ ] Verificar que la fila 10.325 agregada en la planilla vieja sea de prueba (en la nueva planilla no debería existir).

---

## 5. Problemas menores / mejoras

- [x] Los checkboxes de factores climáticos no pueden destildarse en una actualización: `marcarX` no borra una X existente (`Webhook.js:185-191`). Definir acción explícita de borrado o permitir limpiar.
- [x] El listener de Firestore reemplaza el estado y puede ocultar registros sólo locales (`src/App.tsx:64-69`); ahora fusiona la nube con los registros sólo locales.
- [x] La edición de Oficina sólo permite corregir nombre, DNI, m² y variedad (`AdminReview.tsx:362-412`); ahora cubre todos los campos del formulario.
- [x] No hay borrado explícito de un valor de campo (requisito PA-11); se agregó `camposLimpiar` para borrar celdas explícitamente.
- [x] Los íconos de la PWA son sólo SVG (`public/manifest.json`); se agregaron PNG 192/512.
- [x] El bundle supera los 500 kB (aviso de Vite). Se dividió en `react`, `firebase` e `index`.
- [x] La telemetría muestra "Cloud Firestore: En línea" sólo por estar configurado, no por conectividad real.
- [x] `PENDIENTES.md` está desactualizado: dice pendiente el push/Netlify y en proceso Firebase cuando ya están hechos; no registra la última función.
- [x] La bitácora y `04_seminario/ETAPA-4-DESARROLLO/avances.md` no mencionan la selección de productor existente ni el modal de Oficina.
- [ ] La carpeta `Propuestas/Propuesta 1 - Alta y Actualizacion Controlada/` es un WIP no trackeado, con imports inconsistentes (`sheets.js` vs `sheets.ts`) y no coincide con el código desplegado. **No entregarla como fuente**.

---

## 6. Autenticación y permisos (aceptado para demo, pendiente para producción)

- `firestore.rules` permite `read, write: if true`.
- El cambio de rol Agente/Oficina es libre en la interfaz.
- No hay login real ni sesión persistente.
- Requisitos PA-01, PA-05 y PA-09 de `05_plan_piloto/PRUEBAS_ACEPTACION.md` no se cumplen como control de seguridad.
- [ ] Para la entrega, presentarlo como muestra funcional, no como sistema con permisos implementados.
- [ ] Post-entrega: Firebase Auth, reglas por rol y ocultar acciones según usuario.

---

## 7. Pruebas mínimas recomendadas antes de entregar

- [ ] ALTA online: agente carga, Oficina revisa, confirma y aparece en la planilla nueva con fórmula en AH.
- [ ] ALTA offline: guardar sin conexión, cerrar/reabrir PWA, reconectar y verificar que llega una sola vez.
- [ ] ACTUALIZACIÓN de un productor existente: modificar un dato, confirmar y verificar que **actualiza la fila** y conserva los campos vacíos.
- [ ] ACTUALIZACIÓN sin coincidencia: verificar que no crea un duplicado (según la regla que se defina).
- [ ] Error de red al confirmar: el registro queda pendiente y se puede reintentar.
- [ ] Baja lógica y restauración: verificar estado e historial (hoy el historial no persiste; ver 4.4).
- [ ] Revisar que no haya filas ficticias en la planilla nueva.

---

## 8. Seguridad: estado y pendientes

**Ya realizado**
- [x] Se reescribió el historial de Git y se hizo force-push.
- [x] Se quitaron del historial la captura de contraseña, la del email, los 4 `.xlsx` reales y `.env.local`.
- [x] Se verificó que las URLs raw de los commits viejos devuelven 404.
- [x] Los archivos originales se guardaron fuera del repo en:
  `D:\Escritorio\pasantia 2 - ARCHIVOS PRIVADOS (NO SUBIR)\`

**Pendiente (lo hace el usuario)**
- [ ] Cambiar la contraseña de la cuenta de Google del proyecto y activar 2FA (la captura estuvo pública).
- [ ] Pasar el repositorio a **privado** con la cuenta dueña (`producciontinogastadev-jpg`); la sesión usada tenía sólo push, no admin.
- [ ] Si alguien clonó el repo antes del force-push: borrar y clonar de nuevo.
- [ ] Al crear el Apps Script nuevo, archivar el anterior para invalidar la URL pública vieja.
- [ ] Evaluar agregar un token/secreto compartido al Webhook, porque la URL queda visible en el JS del cliente y hoy cualquiera puede hacer POST.

---

## 9. Orden sugerido cuando haya tokens

1. Seguridad: contraseña + repo privado + Apps Script viejo archivado.
2. Migrar a la planilla nueva y al Apps Script nuevo; actualizar `VITE_SHEETS_WEBHOOK_URL` y Netlify.
3. Arreglar variable de entorno local y confirmación ante fallo de Sheets.
4. Persistir historial y propagar ediciones/bajas/restauraciones a Sheets.
5. Implementar búsqueda/lectura del padrón real desde Apps Script.
6. Limpiar datos mock/ficticios y actualizar documentación (PENDIENTES, bitácora, avances).
7. Ejecutar las pruebas de aceptación aplicables y registrar resultados.
