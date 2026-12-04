# Contexto del proyecto para retomar sesiones

## Objetivo

Desarrollar un producto piloto pequeño para digitalizar y automatizar la carga de **un solo rubro** que actualmente se transcribe a Excel. Si funciona, se adaptará a los demás rubros; no se espera que compartan campos o formularios.

## Proceso actual y problema

Los agentes son las personas que van al lugar, recolectan los datos que deben agregarse o actualizarse y se los entregan a una persona en la oficina. Esa persona, desde una computadora, los transcribe al Excel y los revisa. El sistema busca reemplazar esa transcripción manual y conservar los elementos de trabajo actuales.

No es necesario modelar para qué se utiliza posteriormente la información. El alcance es capturar lo recolectado, conservarlo de forma segura y ordenada, facilitar su revisión y llevarlo correctamente a la planilla.

## Flujo esperado

1. El agente abre la PWA desde su celular e inicia sesión con una cuenta Firebase Authentication cuando tiene conexión.
2. Antes de salir al campo, el dispositivo recibe una copia local del padrón activo aprobado. La búsqueda de productores usa esa copia; no consulta Sheets en cada búsqueda.
3. La sesión se mantiene iniciada durante el uso normal. El agente busca el productor en el padrón local y carga una solicitud de alta o actualización; no modifica directamente el padrón oficial.
4. Sin internet, la solicitud queda guardada en el dispositivo. Al recuperar conexión, se sincroniza con la cola de revisión de Firestore.
5. La persona de la oficina revisa la solicitud. Si la copia usada por el agente puede estar desactualizada, compara con el registro oficial y reconcilia antes de aceptar.
6. Al aceptar, la PWA actualiza Sheets, que sigue siendo el registro oficial. Solo tras confirmar la escritura se actualiza la copia maestra de Firestore.
7. Las modificaciones manuales que continúen realizándose en Sheets también deben reconciliarse hacia Firestore para que futuras descargas al campo estén actualizadas.

## Decisiones tomadas

- Comenzar con **un rubro** como piloto.
- El agente recolecta y carga datos desde un celular; la persona de oficina revisa y administra registros desde una computadora.
- El agente solo carga/envía datos. La revisión, aceptación, administración, edición, eliminación lógica y restauración corresponden al administrador autorizado.
- La sesión del agente permanece iniciada durante el uso normal para que pueda acceder a los formularios sin volver a iniciar sesión cada vez.
- Debe permitirse la carga sin conexión y sincronizar al recuperar internet.
- Google Sheets sigue siendo la fuente oficial del padrón. Firestore mantiene una copia consultable de productores aprobados y una cola separada de solicitudes pendientes.
- Cada dispositivo autorizado debe descargar y guardar el padrón activo completo antes del trabajo offline; la caché automática de Firestore por sí sola no garantiza que todos los productores estén disponibles en el dispositivo.
- La búsqueda del productor se realiza en la copia local, sin una petición a Sheets por cada consulta.
- Una actualización offline es una solicitud pendiente; no reemplaza el registro oficial hasta la revisión del administrador y la escritura aceptada en Sheets.
- Si Sheets cambia mientras el dispositivo conserva una copia anterior, Oficina debe comparar/reconciliar antes de aceptar y no sobrescribir silenciosamente.
- Las ediciones manuales en Sheets continuarán; el mecanismo y la frecuencia para reflejarlas en Firestore siguen pendientes de definición.
- La persona de oficina podrá revisar, corregir, actualizar y eliminar registros antes de confirmarlos.
- Un dato que el agente no tenga puede quedar en blanco. La falta de datos no debe bloquear el registro ni interrumpir la carga.
- La ausencia de un campo no debe afectar a los otros datos cargados. Al actualizar, un campo vacío conserva el valor existente; borrar un dato requiere una acción explícita.
- La persona de oficina podrá modificar o eliminar desde la PWA registros incluso después de que se hayan enviado a la planilla; esos cambios deben reflejarse también en la planilla.
- Eliminar un registro significa hacer una **baja lógica**: marcarlo como eliminado/inactivo en la PWA y en la planilla, conservando la fila y el historial en lugar de borrar físicamente los datos.
- El usuario que maneja la computadora será el único usuario con permisos administrativos completos para consultar/restaurar registros inactivos y gestionar registros.
- Las opciones disponibles en la interfaz dependerán del usuario autenticado y sus permisos.
- La autenticación del piloto usa Email/Password; no hay auto-registro en la PWA. El perfil `usuarios/{uid}` define rol y estado activo, y las reglas de Firestore deben aplicar esos permisos en el servidor.
- Los perfiles se provisionan manualmente por una persona administradora en Firebase Console. No guardar credenciales ni contraseñas en el repositorio o bitácora.
- Firestore usa caché local persistente para sostener sesión/perfil y datos consultados offline. La caché puede incluir información del padrón en el dispositivo; proteger los equipos y no usar dispositivos compartidos sin controles adecuados.
- Para el MVP, el historial mínimo registra quién realizó el cambio, cuándo, la acción y los campos afectados; no se guardan copias de valores anteriores/nuevos.
- Se prioriza usar servicios y planes gratuitos. No se puede garantizar costo cero bajo cualquier uso ni ausencia absoluta de errores; se revisarán límites gratuitos y se diseñarán controles y pruebas para reducir y detectar errores.
- Se usará una cuenta de correo dedicada al proyecto. No guardar contraseñas, códigos de recuperación ni secretos en el repositorio o la bitácora.
- No desplegar hasta que la web del piloto esté implementada y probada.
- No agregar funciones fuera del flujo mínimo acordado para el piloto.
- La estructura concreta de la base de datos se definirá después de conocer los campos y reglas reales.
- Base tecnológica prevista: React, TypeScript, Vite y Tailwind CSS, sujeta a validar el estado del repositorio al comenzar el código.

## Pendiente de confirmar

- Rubro y campos, formatos, opciones y reglas derivados del Excel.
- Cómo se implementarán técnicamente los permisos, manteniendo al agente limitado a cargar/enviar y reservando revisión/aceptación y gestión al administrador; los roles funcionales ya están acordados.
- Mejoras posteriores a la pasantía, como guardar valores anteriores/nuevos en el historial o implementar una auditoría más detallada.
- Cómo identificar registros y duplicados, tratar correcciones, conflictos y reintentos.
- La clave estable de cada productor para vincular Sheets, Firestore y las solicitudes; validar contra la planilla definitiva.
- El mecanismo y la frecuencia para reconciliar en Firestore las modificaciones hechas directamente en Sheets, y cómo marcar la antigüedad de cada copia local.
- Archivo/hoja de destino, columnas y mecanismo seguro para escribir en la planilla.
- Cómo se comporta el inicio de sesión si una persona abre la aplicación sin conexión. Como mínimo, comprobar una primera apertura y autenticación con internet antes del trabajo de campo.
- Cómo se coordina la réplica del padrón entre Sheets y Firestore: fuente oficial, colección/clave estable, importación inicial y tratamiento de reintentos o fallos parciales. La igualdad instantánea no puede garantizarse entre dos servicios independientes; definir consistencia y reconciliación antes de migrar datos reales.
- Cómo se protege en el servidor el Webhook público de Apps Script para búsquedas y escrituras. La autenticación en la PWA y las reglas de Firestore no autorizan automáticamente llamadas directas al Webhook.

## Actualización de avance — 2026-12-03

- Implementados en la app versionada login, persistencia local de sesión, perfiles activos y vistas por rol; `creadoPorUid` identifica al agente en solicitudes.
- Las reglas por rol están escritas en el repositorio, pero todavía deben publicarse y probarse en Firebase Console.
- No se provisionaron cuentas operativas ni perfiles para usuarios del proyecto, y no se migró el padrón a Firestore.
- La demo del padrón usa datos ficticios en IndexedDB y, si se configura Firebase durante desarrollo, una colección separada `demo_padron_productores`. No se importó ni se conectó el padrón real.
- Sin Firebase configurado, la demo permite recorrer localmente el ciclo offline → cola de revisión → aprobación ficticia y actualización del padrón local. La interfaz indica que no hubo conexión con Firebase ni escritura en Sheets; esta prueba no sustituye la validación remota.
- La configuración local verificada no contiene variables `VITE_FIREBASE_*`; la lectura/escritura remota del padrón y su sincronización en tiempo real no se han probado.
- La puesta en marcha de la planilla definitiva se planifica para el 2026-12-04; ver `PLAN_PUESTA_EN_MARCHA_2026-12-04.md`.
- Las etapas de Seminario permanecen en progreso y se retomarán después, por decisión del usuario.

## Alcance vigente de la entrega inmediata — demostración ficticia

- Para la fecha inmediata se mostrará el recorrido con datos ficticios. No se migrará el padrón de Excel/Sheets a Firestore ni se presentará la PWA como sistema operativo para productores reales.
- El usuario autorizó una prueba puntual de escritura a la hoja actualmente configurada en el Webhook, usando únicamente datos ficticios. La PWA informó que la solicitud se guardó en la fila 3710; no se repitió el POST. Esto no valida la planilla definitiva.
- La verificación de lectura posterior quedó inconclusa: una petición `action=buscar` devolvió la respuesta general de estado del Webhook y no la estructura de resultados esperada. Confirmar la versión desplegada y localizar la fila de prueba antes de considerar PA-04 aprobado o limpiar el registro.
- La configuración temporal de escritura en desarrollo se aplicó al proceso del servidor, no a `.env.local`; el servidor se detuvo al terminar la prueba. Mantener las escrituras deshabilitadas por defecto.
- El código de Firebase Auth existe y Email/Password está habilitado. Hay dos cuentas temporales de prueba, pero todavía no tienen perfiles `usuarios/{uid}`; las reglas no están publicadas ni probadas. No afirmar que los perfiles ya pueden iniciar sesión.
- Si Oficina no acepta una solicitud, esta permanece pendiente; no se agrega una acción ni estado de rechazo y no se envía a Sheets.

### Inspección remota no destructiva — 2026-12-03

- En Firebase Console se comprobó que el proyecto `productores-tinogasta` tiene una base de Cloud Firestore y la colección `registros_productores`. No se inspeccionaron los valores de sus documentos, ni se crearon, editaron o borraron datos.
- Authentication inicialmente apareció en su pantalla de configuración. Luego el usuario habilitó Email/Password y la consola mostró el proveedor como habilitado. No se crearon cuentas ni perfiles.
- No se verificó que las reglas locales estén publicadas en el proyecto remoto. Tampoco se validaron credenciales de la app web ni una conexión desde la PWA.
- Por lo tanto, el flujo remoto Firestore → aprobación → Sheets continúa sin probarse. Para usar las reglas actuales se requiere una cuenta autenticada con perfil activo; tras aquella inspección inicial se crearon dos cuentas temporales, pero siguen pendientes sus perfiles, la configuración de app, las reglas publicadas y la prueba remota.

### Actualización de perfiles de prueba — 2026-12-03

- Se verificó que las dos cuentas temporales de prueba existen en Firebase Authentication y que sus UID están disponibles.
- La colección `usuarios` existe, pero estaba vacía. Se intentó abrir el formulario para agregar un documento; la consola no mostró el formulario y no se guardó ningún perfil.
- No se inspeccionaron documentos ni se modificaron datos de otras colecciones; tampoco se publicaron reglas ni se probó el inicio de sesión desde la PWA.
- Próximo paso: crear únicamente los dos perfiles autorizados en `usuarios/{uid}` cuando la consola permita completar el formulario; después verificar los campos y continuar con la publicación y prueba de reglas.

### Actualización posterior — perfiles temporales creados y verificados (2026-12-03)

- Se crearon y verificaron los perfiles temporales `AGENTE` y `ADMINISTRADOR` en `usuarios`, ambos con `activo: true`.
- No se modificaron documentos de productores ni se guardaron UID o contraseñas en la documentación.
- La revisión de nombres de `.env.local` encontró solo `VITE_SHEETS_WEBHOOK_URL`; no están definidas variables `VITE_FIREBASE_*`.
- Se ajustaron las reglas locales y la consulta de la PWA: el agente solo puede leer sus propias solicitudes por `creadoPorUid`; el administrador mantiene la lectura completa de la cola.
- El login desde la PWA, la configuración remota de la app, las reglas publicadas y la sincronización con Firebase/Sheets siguen sin probarse.
- El siguiente paso es comprobar la configuración de la app y el acceso de ambos roles; publicar reglas solo después de validar el perfil administrativo y revisar los permisos.

No anticipar estas respuestas en el código ni inventar campos. Completar [DECISIONES_PENDIENTES.md](./DECISIONES_PENDIENTES.md) durante el relevamiento.

## Restricciones prácticas

- Priorizar el recorrido mínimo funcional por encima de funcionalidades accesorias.
- Implementar solo lo indispensable para demostrar el flujo del MVP. Postergar mejoras que no sean necesarias para que funcione.
- No desarrollar por ahora todos los rubros ni funciones ajenas al proceso acordado.
- Usar datos ficticios o anonimizados en pruebas y documentación; no registrar datos personales en la bitácora.
- No exponer claves de Firebase con privilegios ni credenciales de Google en la PWA.
- Evitar que reintentar una sincronización duplique un registro.
- No prometer "cero errores": verificar los datos contra el Excel, preservar los campos no modificados, registrar fallos y probar reintentos y casos de actualización.
- Revisar cuotas y condiciones de cada nivel gratuito; no activar servicios con costo sin aprobación.

## Cómo retomar

1. Leer este archivo y [ROADMAP.md](./ROADMAP.md).
2. Revisar [DECISIONES_PENDIENTES.md](./DECISIONES_PENDIENTES.md) y el [registro maestro de sesiones](../03_pasantia/bitacora/REGISTRO_SESIONES.md).
3. Confirmar con el usuario qué información nueva obtuvo y revisar el Excel cuando esté disponible.
4. Actualizar los documentos antes de implementar cambios que dependan de esos datos.
5. Registrar cada sesión en `03_pasantia/bitacora/`.

## Actualización de integración — CORS y proxy Netlify (2026-12-03)

- El usuario confirmó que el login administrativo funciona en el despliegue de Netlify.
- Al confirmar un registro, el navegador bloqueó la respuesta de Apps Script por CORS. No se puede concluir desde ese error si el POST fue procesado; verificar la hoja antes de reintentar.
- Se agregó al código versionado una Netlify Function que valida el token de Firebase y consulta el perfil propio en Firestore; solo un perfil activo `ADMINISTRADOR` puede escribir.
- La función aún debe configurarse y desplegarse. La URL directa de Apps Script sigue pública, por lo que la integración no está autorizada para datos reales.

## Actualización de despliegue — migración a Vercel (2026-12-03)

- El usuario cambió el hosting conectado a GitHub de Netlify a Vercel.
- El proxy se adaptó a la ruta `/api/sheets-proxy` mediante `api/sheets-proxy.mjs`; el cliente de producción usa esa ruta y la URL de Apps Script queda como variable server-side.
- La adaptación local aún debe validarse, publicarse y probarse en Vercel con las variables de entorno configuradas. No se considera operativo el flujo remoto.
- Mantener la advertencia anterior: comprobar en Sheets el POST ambiguo antes de reintentar; el endpoint directo de Apps Script continúa público.

## Actualización de configuración Vercel (2026-12-03)

- El usuario informó que cargó en Vercel las variables de entorno indicadas para Firebase y la función del proxy.
- No se guardaron valores en la documentación. La configuración aún no se verificó desde el despliegue; falta confirmar que el nuevo build tomó las variables y probar la ruta con datos ficticios.

## Evidencia de escritura ficticia en Sheets (2026-12-03)

- El usuario encontró la fila física 3710, cuyo campo Nº de Registro es 3705 y cuyo contenido está identificado como ficticio/de demostración. Esto confirma que una escritura de prueba llegó a la planilla.
- No se determinó si esa fila corresponde al intento más reciente ni si se escribió mediante el proxy Vercel. No volver a enviar ese registro hasta aclarar la correspondencia y descartar duplicados.
- El último deployment reportado por GitHub figura exitoso, pero la URL de deployment abierta redirigió el manifiesto a Vercel SSO. Probar desde el dominio Production autorizado y revisar `/api/sheets-proxy` antes de declarar validada la integración.

## Error de confirmación Sheets → Firestore (2026-12-03)

- En una prueba reportada por el usuario, Sheets confirmó la escritura en la fila 3854, pero `setDoc()` rechazó el guardado del padrón porque el objeto incluía `productorExistenteId: undefined`.
- Se corrigió localmente la construcción del documento para omitir el campo opcional. El Service Worker también se ajustó para no interceptar ni cachear peticiones cross-origin o rutas `/api/`; se incrementó la versión de caché para retirar entradas anteriores.
- Build y seis pruebas automatizadas pasaron. Falta desplegar y comprobar que el reintento complete Firestore sin repetir la escritura a Sheets. El error `Listen/channel 400` se debe volver a evaluar después del cambio; aún no está diagnosticado.

## Resultado tras desplegar la corrección (2026-12-03)

- El commit `e107969` quedó desplegado según el estado de Vercel y el usuario confirmó que pudo completar la confirmación del alta.
- La consola posterior solo reportó la redirección del manifiesto a SSO y el aviso obsoleto del meta tag Apple. La redirección de SSO sigue pendiente para el dominio de deployment; es independiente de la confirmación ya completada.
- No volver a confirmar el mismo registro. Si el error del listener Firestore 400 reaparece, revisarlo separadamente; no apareció en el último log compartido.

## Demora al confirmar una actualización (2026-12-03)

- El usuario reportó que la confirmación quedó mostrando “Enviando registro a Google Sheets…”. En la red se observó que `POST /api/sheets-proxy` respondió HTTP 504; luego el cliente reportó un `SyntaxError` al intentar interpretar como JSON la respuesta no JSON del gateway.
- Los errores CORS compartidos corresponden a `/manifest.json` redirigido a SSO y no explican por sí solos el 504 del proxy.
- La lista de ejecuciones de Apps Script mostró cinco `doPost` con duraciones de 132–186 segundos: dos completadas y tres fallidas. El usuario encontró una sola fila con ese nombre y comprobó que sigue sin cambios; la solicitud solo pretendía modificar el distrito. La lista no permite asociar cada ejecución con certeza a una solicitud ni muestra el detalle del error.
- No reintentar. Próximo paso: inspeccionar el detalle/log de la ejecución fallida más reciente y correlacionar las ejecuciones completadas con la fila existente antes de cualquier nuevo envío. La causa de la demora y del fallo permanece sin confirmar.
- En el código `doPost` compartido por el usuario, `productorExistenteId` solo activa la búsqueda; la fila se busca por DNI o Nº de Registro. Si no hay coincidencia, se usa `obtenerSiguienteFilaLibre` y se informa el trámite como `ALTA`, con riesgo de crear una fila nueva en vez de actualizar la existente. También se ignora el booleano de `tryLock(30000)`. Son riesgos observados en el código, pero todavía no se demostró cuál produjo esta incidencia.

### Candidato de corrección preparado (2026-12-03)

- Se creó `apps-script/Code.gs` a partir del código compartido por el usuario. En actualizaciones, verifica el resultado de `tryLock`, exige una coincidencia identificable y no convierte una búsqueda fallida en alta nueva; agrupa los valores de la fila en una escritura por lotes y vuelve a aplicar la fórmula de hectáreas.
- El código original compartido se conservó como copia exacta en `apps-script/backups/Code.gs.original-2026-12-03.txt`; no forma parte del script que se debe pegar en Apps Script.
- Cinco pruebas locales con mocks cubren la actualización, la prevención de alta accidental, la inserción legítima de un alta, los identificadores en conflicto y el lock ocupado.
- El usuario confirmó que pegó y publicó el candidato como versión actual de la Web App hoy, conservando la URL existente. No se ha probado aún contra la planilla; el 504 y la actualización pendiente siguen sin validación.

## Alcance del primer entregable — 2026-12-03

- El primer piloto utiliza Firebase/Firestore para guardar solicitudes, aprobaciones y el padrón de prueba. No se cargará el padrón real ni se habilitará el uso con productores reales.
- La oficina puede aprobar en Firebase; la solicitud y su ficha de padrón se guardan en una operación atómica. Las ediciones, bajas y restauraciones aprobadas también se reflejan en la copia Firebase.
- La opción de exportación genera un archivo `.xlsx` con los registros confirmados y activos disponibles en la aplicación. Las solicitudes pendientes y las bajas lógicas se excluyen.
- La PWA no invoca Apps Script ni Sheets en este alcance. El proxy Vercel queda deshabilitado salvo activación explícita de `ENABLE_SHEETS_PROXY=true`.
- Se conserva el trabajo de Apps Script y la evidencia de pruebas previas como prueba técnica de que la conexión es posible. Su integración operativa se retomará cuando el formulario y la PWA estén completos y se pueda validar que los datos llegan íntegros.
- El build y las pruebas locales del exportador/proxy pasan; todavía falta desplegar esta versión y comprobar autenticación, reglas y escritura en Firebase desde el entorno remoto. No presentar esa validación como realizada.
