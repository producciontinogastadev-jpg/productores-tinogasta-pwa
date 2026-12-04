# Registro maestro de sesiones

Este archivo resume el trabajo de cada sesión del proyecto para poder retomar rápidamente el contexto. Se actualiza al cierre de cada sesión de trabajo, junto con la bitácora formal y la etapa de Seminario que corresponda.

## Sesiones

### 2026-11-09 — Sesión 1: Preparación del piloto

- **Objetivo:** dejar preparado el camino de trabajo antes de conocer los campos del formulario.
- **Hecho:** se definió un piloto de un rubro, con captura en PWA, guardado local sin conexión, sincronización a Firebase, revisión y confirmación antes del envío a la planilla.
- **Decisiones:** relevar el Excel antes de definir campos, modelo de datos y destino exacto; construir la interfaz antes de crear Firebase; no desplegar hasta probar la web.
- **Documentación:** se creó el contexto, roadmap y lista de decisiones pendientes del piloto.
- **Siguiente paso:** relevar el rubro y completar la lista de decisiones durante la visita.

### 2026-11-09 — Sesión 2: Alcance y entregas

- **Objetivo:** separar el proyecto activo de los antecedentes y organizar las entregas académicas.
- **Hecho:** se estableció que solo se desarrollará la Propuesta 1; las Propuestas 2 y 3 quedan fuera de alcance. Se definió mantener únicamente la bitácora para Pasantía y trabajar Seminario etapa por etapa en paralelo.
- **Decisiones:** tomar del Excel y del relevamiento los requisitos concretos; no usar diagnósticos ni propuestas anteriores como fuente de campos.
- **Documentación:** se actualizaron instrucciones, pendientes y las etapas 1-3 de Seminario; se creó una skill y una instrucción del workspace para el seguimiento.
- **Siguiente paso:** revisar los criterios de la etapa vigente y completar el relevamiento antes de cerrar el formulario.

### 2026-11-09 — Sesión 3: Registro continuo de sesiones

- **Objetivo:** contar con un único Markdown consultable para recordar lo realizado en cada sesión.
- **Hecho:** se creó este registro maestro y se incorporó su actualización obligatoria al procedimiento del workspace.
- **Decisión:** al cierre de cada sesión de trabajo del proyecto, resumir objetivo, avances, decisiones, archivos, validación y próximos pasos. Mantener también la bitácora formal de Pasantía y actualizar Seminario cuando el trabajo afecte una etapa.
- **Archivos:** `REGISTRO_SESIONES.md`, `03_pasantia/README.md`, `.github/skills/seguimiento-pasantia-seminario/SKILL.md`, `.github/instructions/propuesta1-entregas.instructions.md`, `INSTRUCCIONES_GENERALES.md` y `PENDIENTES.md`.
- **Validación:** se verificó la existencia del registro y se revisaron las instrucciones que lo hacen parte del flujo.
- **Siguiente paso:** continuar con el relevamiento del Excel y registrar automáticamente el resumen de cada sesión futura al terminar el trabajo.

### 2026-11-09 — Sesión 4: Preparación antes del desarrollo

- **Objetivo:** identificar qué información conviene recopilar antes de programar para reducir cambios y bloqueos.
- **Hecho:** se creó una checklist de preparación que cubre el proceso actual, los campos del Excel, revisión y estados, destino, condiciones de uso en campo, criterios de aceptación y recursos.
- **Decisión:** separar lo necesario para validar el prototipo visual de lo que debe definirse antes de Firebase y de la integración con la planilla.
- **Siguiente paso:** usar la checklist durante la visita; completar el formulario y las decisiones con datos observados, no supuestos.

### 2026-11-09 — Sesión 5: Revisión del Excel

- **Objetivo:** aclarar si el archivo se podrá analizar directamente y qué herramientas extra hacen falta.
- **Respuesta:** sí; cuando el archivo esté en el workspace se puede inspeccionar directamente. Para `.xlsx`/`.xlsm` probablemente basten las herramientas disponibles; no instalar nada antes de revisar el formato y las necesidades.
- **Alcance de análisis:** hojas, encabezados, estructura, muestras acotadas, fórmulas, validaciones, ocultos y otros elementos compatibles con el formato. No ejecutar macros.
- **Límite:** el análisis estructural no determina por sí solo el significado de columnas ni reglas del proceso; esos puntos se confirmarán con el usuario o con quien conozca el Excel.
- **Privacidad:** preferir una copia anonimizada; no usar conversores web ni copiar datos personales a documentos.
- **Próximo paso:** agregar el Excel en la próxima sesión y empezar por identificar su formato y estructura.

### 2026-11-09 — Sesión 6: Aclaración del proceso de captura y revisión

- **Objetivo:** precisar el flujo actual y las necesidades de los agentes y de la persona de oficina.
- **Hecho:** los agentes recogen los datos en el lugar y se los entregan a una persona en la oficina, quien los transcribe y revisa desde una computadora.
- **Requisitos confirmados:** el agente cargará desde el celular; la oficina revisará desde una computadora y podrá corregir, actualizar y eliminar registros; los campos sin información pueden quedar vacíos y no deben bloquear ni afectar otros datos; no es necesario conocer el uso posterior de la información.
- **Calidad/costo:** se prioriza costo cero y evitar errores. Se documentó que no puede garantizarse costo cero para cualquier uso ni ausencia absoluta de errores; se revisarán límites gratuitos y se implementarán controles y pruebas.
- **Pendientes críticos:** decidir si un campo vacío al modificar conserva el valor anterior o lo borra; definir si edición/eliminación sigue disponible después de que el registro se incorpora a la planilla.
- **Documentación:** actualizados contexto del proyecto, checklist, decisiones pendientes, roadmap, etapa 1 del Seminario e instrucciones del workspace.
- **Siguiente paso:** confirmar la semántica de campos vacíos y el alcance de edición/eliminación posterior al envío; luego revisar el Excel cuando esté disponible.

### 2026-11-09 — Sesión 7: Confirmación de reglas de actualización

- **Objetivo:** cerrar cómo se comportan las actualizaciones parciales y el mantenimiento de registros enviados.
- **Decisiones confirmadas:** un campo vacío al actualizar conserva el valor existente; borrar un dato requiere una acción explícita. La persona de oficina podrá modificar y eliminar desde la PWA registros incluso después de que se hayan enviado a la planilla, y esos cambios deberán reflejarse allí.
- **Pendiente:** definir si eliminar un registro ya enviado lo borra físicamente o lo marca como baja/archivado, y qué historial se conserva.
- **Documentación:** actualizados contexto, checklist, decisiones pendientes, roadmap, etapa 1 del Seminario e índice de pendientes.
- **Siguiente paso:** acordar el tipo de eliminación y luego revisar el Excel y el mapeo del rubro piloto.

### 2026-11-09 — Sesión 8: Regla de baja lógica

- **Objetivo:** definir qué significa eliminar un registro ya sincronizado.
- **Decisión confirmada:** usar baja lógica; marcar el registro como eliminado/inactivo en la PWA y planilla, conservando la fila y el historial en lugar de borrarlo físicamente.
- **Pendiente:** decidir qué usuarios pueden ver o restaurar registros inactivos, si se permite restaurarlos.
- **Documentación:** actualizados contexto, checklist, decisiones pendientes, roadmap, etapa 1 del Seminario e índice de pendientes.
- **Siguiente paso:** analizar el Excel, acordar acceso/restauración y confirmar el mapeo y la identidad estable de los registros.

### 2026-11-09 — Sesión 9: Permisos de administración y auditoría

- **Objetivo:** precisar quién puede consultar/restaurar bajas y cómo identificar a quien realiza cambios.
- **Decisiones confirmadas:** el usuario que maneja la computadora será el único con permisos administrativos completos; podrá consultar y restaurar registros inactivos. Las opciones de la PWA dependen de la cuenta autenticada. Cada cambio debe registrar quién lo hizo.
- **Alcance de auditoría aceptado:** como mínimo, registrar usuario, fecha/hora, acción y campos modificados.
- **Pendientes:** delimitar qué acciones tienen los usuarios no administrativos y decidir si también se guardan valores anteriores/nuevos.
- **Documentación:** actualizados contexto, checklist, decisiones pendientes, roadmap, etapa 1 del Seminario y PENDIENTES.md.
- **Siguiente paso:** revisar el Excel cuando esté disponible y cerrar permisos e historial antes de implementar autorización y auditoría.

### 2026-11-09 — Sesión 10: Confirmación del detalle mínimo de auditoría

- **Decisión confirmada:** el historial debe registrar usuario responsable, fecha/hora, acción y campos modificados.
- **Alcance MVP:** no guardar valores anteriores/nuevos; esa auditoría ampliada queda fuera de la pasantía.
- **Siguiente paso:** analizar el Excel cuando esté disponible y mantener el desarrollo en el mínimo necesario.

### 2026-11-09 — Sesión 11: Mantener el MVP mínimo

- **Decisión:** implementar solo lo necesario para que el flujo acordado funcione y pueda probarse durante la pasantía.
- **Fuera del MVP:** auditoría detallada con valores anteriores/nuevos y mejoras que no sean necesarias para el funcionamiento; podrán evaluarse en una etapa o contratación posterior.
- **Documentación:** actualizados contexto, checklist, decisiones pendientes, roadmap, etapa 1 de Seminario e instrucciones de trabajo.
- **Siguiente paso:** analizar el Excel, completar requisitos esenciales y no ampliar el alcance sin necesidad confirmada.

### 2026-11-09 — Sesión 12: Delimitar el repositorio de GitHub

- **Objetivo:** precisar qué contenido se subirá a GitHub y dónde residirá la PWA.
- **Decisión:** la carpeta de la Propuesta 1 será la raíz del repositorio. La PWA y todo lo necesario para instalar, probar, compilar y desplegar estarán dentro de esa carpeta. La carpeta superior y las Propuestas 2 y 3 no se subirán.
- **Criterio:** incluir archivos ajenos únicamente si son requeridos por el desarrollo o despliegue; mantener secretos y datos reales fuera del repositorio.
- **Documentación:** creado `REPOSITORIO_Y_DESPLIEGUE.md` y actualizado el índice de instrucciones del proyecto.
- **Siguiente paso:** al iniciar la implementación, crear la aplicación dentro de esta carpeta y revisar cada configuración de build/despliegue contra este límite.

### 2026-11-09 — Sesión 13: Pruebas de aceptación y alcance funcional

- **Objetivo:** preparar criterios verificables antes de programar y confirmar que no se agregarán funciones extra.
- **Decisiones:** el agente solo carga/envía formularios desde el celular; el administrador revisa y acepta desde la computadora. La sesión del agente permanece activa durante el uso normal; la autenticación inicial requiere conexión y las cargas offline se guardan en el celular hasta reconectar.
- **Hecho:** creada `05_plan_piloto/PRUEBAS_ACEPTACION.md` con escenarios para cargas online/offline, persistencia, permisos, campos vacíos, actualizaciones, baja lógica, restauración, historial y límites de costo.
- **Seminario:** reemplazada la lista antigua de pruebas de Etapa 6, que incluía funciones del alcance previo, por el alcance vigente del piloto.
- **Validación:** revisada la coherencia de los casos con los roles y el flujo confirmados. No se ejecutaron pruebas de código porque la PWA aún no existe.
- **Siguiente paso:** validar los casos cuando estén definidos el formulario del Excel y la planilla de prueba; luego ejecutarlos con datos ficticios.

### 2026-11-13 — Sesión 14: Relevamiento del Excel y definición del rubro piloto (VID)

- **Objetivo:** analizar la planilla real de la Secretaría de Producción de Tinogasta, evaluar conveniencia de Google Sheets y definir el rubro piloto junto con sus campos exactos.
- **Hecho:** se analizó la estructura interna del archivo desprotegido (`2022  REGISTRO DE PRODUCTORES TINOGASTA NV`). Se determinó que la hoja maestra es `REGISTRO` (102 columnas, >9.500 filas) y las demás pestañas (`PROD.AGRICOLA`, etc.) son tableros de resumen con fórmulas `SUMIFS`. Se confirmó la conveniencia técnica de migrar a Google Sheets para integración directa y sin costos vía Google Apps Script Webhook.
- **Decisiones:** rubro piloto seleccionado: **VID (Vitivinicultura)**, con 501 productores registrados en Tinogasta. Se relevó el mapeo exacto de columnas (A a AV), las 20 opciones de distritos, cepas de vid, riego, tenencia y factores climáticos. Se identificó la fórmula de hectáreas en la columna AH (`AG/10000`) para que la PWA la calcule de forma automática.
- **Documentación:** actualizados `DECISIONES_PENDIENTES.md`, `PENDIENTES.md` y este registro maestro de sesiones.
- **Validación:** se comprobó la correspondencia de columnas y fórmulas entre `REGISTRO` y los resúmenes automáticos.
- **Siguiente paso:** Etapa 3 del Roadmap: iniciar la construcción del frontend de la PWA (React + TypeScript + Vite + Tailwind) y validar las interfaces móviles (agente) y escritorio (oficina) con datos de prueba.

### 2026-11-13 — Sesión 15: Construcción del prototipo interactivo (Etapa 3)

- **Objetivo:** implementar la aplicación frontend con React, Vite, TypeScript y Tailwind CSS en la raíz de la Propuesta 1 para validar la experiencia de carga móvil y revisión de oficina con datos simulados.
- **Hecho:** se crearon los componentes `AgentForm` (móvil, bloques de datos, cálculo automático de hectáreas, guardado offline), `AdminReview` (escritorio, métricas, búsqueda/filtros, edición por oficina, confirmación a Sheets, baja lógica y auditoría) y `Navbar` con controles para alternar rol y estado de conexión online/offline.
- **Validación:** compilación exitosa con TypeScript (`pnpm run build`), cero errores y servidor de desarrollo activo en `http://localhost:3000`.
- **Siguiente paso:** validación de la interfaz con el usuario y avance hacia la Etapa 4 (Service Worker e IndexedDB para PWA offline).

### 2026-11-13 — Sesión 16: Implementación de IndexedDB y PWA offline (Etapa 4)

- **Objetivo:** implementar almacenamiento físico persistente con IndexedDB y configuración formal de PWA con Service Worker para modo offline-first.
- **Hecho:** se creó el servicio `src/services/db.ts` (`RegistroTinogastaDB`), se configuró `manifest.json`, íconos vectoriales SVG, `sw.js` para caché de activos estáticos y meta tags de PWA en `index.html`. Se conectó `App.tsx` para persistir físicamente cualquier carga en IndexedDB y sincronizar automáticamente al recuperar conexión.
- **Validación:** compilación de producción exitosa (`dist/` completo con activos PWA), servidor Vite en ejecución y verificación de almacenamiento persistente.
- **Siguiente paso:** Etapas 5 y 6: configurar Firebase Firestore y Auth con la cuenta dedicada del proyecto; luego Etapa 7: integración con Google Sheets mediante Apps Script.

### 2026-11-13 — Sesión 17: Integración de Cloud Firestore (Etapas 5 y 6)

- **Objetivo:** conectar la PWA con Cloud Firestore para sincronización en tiempo real entre agentes de campo y personal de oficina.
- **Hecho:** instalación de la biblioteca `firebase`, creación de `src/services/firebase.ts`, listener en tiempo real con `onSnapshot`, `.env.example`, `firestore.rules` y enlace en `App.tsx` con soporte tolerante a fallos frente a desconexión o credenciales pendientes.
- **Validación:** compilación exitosa con TypeScript (`pnpm run build`) y verificación de carga híbrida IndexedDB + Firestore.
- **Siguiente paso:** completar las credenciales en `.env.local` desde Firebase Console y avanzar a la Etapa 7 (script de Google Sheets).

### 2026-11-23 — Sesión 18: Integración y despliegue del Webhook de Google Sheets (Etapa 7)

- **Objetivo:** conectar la PWA directamente con Google Sheets a través de un Webhook de Google Apps Script, asegurando la escritura en la hoja `REGISTRO`, la preservación de fórmulas y la regla de actualización parcial de datos.
- **Hecho:** se desarrolló el script `google-apps-script/Webhook.js` con soporte para operaciones de ALTA y ACTUALIZACIÓN, mapeo de columnas A a AV, preservación de la fórmula `=AG{fila}/10000` en columna AH, y control de concurrencia con `LockService`. Se creó el servicio cliente `src/services/sheets.ts` y se conectó el botón de Confirmación en `App.tsx` para enviar el registro a Sheets y capturar el número de fila real. El usuario desplegó el Webhook en Google Apps Script y se configuró la URL en `.env.local`.
- **Validación:** prueba de conectividad en vivo mediante solicitud HTTP al Webhook desplegado, respondiendo exitosamente: `{"status":"online","servicio":"Webhook PWA Productores Tinogasta","hoja":"REGISTRO","totalFilas":10324}`. Compilación de producción con TypeScript y Vite (`pnpm run build`) completada con éxito (código de salida 0).
- **Siguiente paso:** preparar el despliegue en Netlify y la configuración final de autenticación y Cloud Firestore en el entorno cloud.

### 2026-11-29 — Sesión 19: Consulta del padrón y cierre previo a la entrega

- **Objetivo:** completar las tareas pendientes de la revisión de entrega: búsqueda en el padrón real, confirmación segura, propagación de bajas/restauraciones, edición completa en Oficina, borrado explícito, íconos PWA y documentación.
- **Hecho:** el Webhook expone `action=buscar` y `action=detalle` sobre la hoja `REGISTRO`; el agente y Oficina buscan por nombre, DNI o Nº de registro y Oficina muestra una ficha de solo lectura. Si Sheets falla, el registro queda `PENDIENTE` y puede reintentarse. Confirmaciones, bajas, restauraciones y correcciones persisten el historial completo en IndexedDB/Firestore y se propagan a la fila exacta de la planilla. Las bajas y restauraciones se marcan con `[BAJA LOGICA]` / `[RESTAURADO]` en Observaciones. La edición de Oficina cubre todos los campos del formulario y permite borrar valores de forma explícita (`camposLimpiar`). Se agregaron íconos PNG 192/512, se dividió el bundle (react/firebase) y la telemetría refleja la conectividad real.
- **Decisiones:** no migrar todavía a una planilla nueva; mantener la planilla actual para la entrega. El borrado explícito se representa con una lista transitoria de campos que no se persiste en la base.
- **Archivos:** `google-apps-script/Webhook.js`, `src/App.tsx`, `src/components/AdminReview.tsx`, `src/components/AgentForm.tsx`, `src/services/sheets.ts`, `src/types/index.ts`, `vite.config.ts`, `public/manifest.json`, `public/sw.js`, `public/icons/icon-192x192.png`, `public/icons/icon-512x512.png`, `index.html`.
- **Validación:** `pnpm run build` y `node --check google-apps-script/Webhook.js` sin errores.
- **Siguiente paso:** desplegar el Webhook actualizado en Apps Script y ejecutar las pruebas de aceptación en vivo (alta, actualización, baja/restauración y error de red).

### 2026-12-03 — Sesión 20: Autenticación y preparación de puesta en marcha

- **Objetivo:** implementar acceso por perfiles antes de la puesta en marcha con la planilla definitiva y dejar un checklist verificable para la visita del viernes 2026-12-04.
- **Hecho:** se añadieron login Firebase Email/Password sin registro desde la PWA, persistencia de sesión y caché Firestore en IndexedDB, perfiles `AGENTE` / `ADMINISTRADOR`, vistas protegidas, UID de autor y reglas restrictivas. Se corrigió el reporte de sincronización para conservar registros en el dispositivo y no afirmar éxito antes de confirmar escritura en Firestore.
- **Decisiones:** usuarios y perfiles se provisionan manualmente; no se guardan credenciales en el repositorio. La autenticación local y las reglas de Firestore no aseguran el Webhook público, por lo que su protección debe resolverse antes de datos reales. La igualdad entre dos servicios requiere especificar fuente oficial, clave estable y reconciliación de errores.
- **Alcance académico:** por decisión del usuario, Seminario no se cierra para la fecha inmediata de Pasantía; se retomará después.
- **Archivos:** `src/services/auth.ts`, `src/context/AuthContext.tsx`, `src/components/Login.tsx`, `src/components/AuthGate.tsx`, `src/services/firebase.ts`, `src/main.tsx`, `src/App.tsx`, `src/components/AgentForm.tsx`, `src/components/Navbar.tsx`, `src/types/index.ts`, `firestore.rules`, `vite.config.ts`, `INSTRUCCIONES_PROYECTO.md`, `PLAN_AUTENTICACION_ROLES.md`, `05_plan_piloto/PLAN_PUESTA_EN_MARCHA_2026-12-04.md`, contexto, decisiones, roadmap, pruebas, pendientes, revisión de entrega, avances de Etapa 4 y bitácora.
- **Validación:** `npm.cmd run build` exitoso con TypeScript y Vite (1607 módulos); Auth quedó en chunk independiente y no se excedió el límite de tamaño. No se probaron Firebase Console, reglas remotas, autenticación real, Sheets ni Netlify; faltan cuentas y permisos de consola.
- **Git:** base previa `367e47a` (2026-11-29); cambios de esta sesión no comprometidos ni publicados.
- **Siguiente paso:** el 4 de diciembre, seguir el checklist, confirmar el esquema y adaptar la búsqueda al padrón Firestore, provisionar perfiles, publicar/probar reglas y resolver la protección del Webhook antes de operar con datos reales.

### 2026-12-03 — Sesión 21: Padrón offline y demo ficticia

- **Objetivo:** precisar el rol de Firestore en la consulta offline del padrón y preparar una demostración que no exponga datos reales.
- **Decisiones:** Sheets sigue siendo la fuente oficial; Firestore mantiene el padrón aprobado como copia consultable y una cola separada. Cada dispositivo autorizado debe disponer del padrón activo antes de salir offline; la búsqueda se hace localmente. Las ediciones manuales en Sheets continuarán y deben reconciliarse a Firestore. Oficina compara con la fila oficial y reconcilia si la solicitud se hizo con una copia antigua. La demo utilizará solamente datos ficticios; no se subirá la copia real desprotegida desde este entorno.
- **Hecho:** se separó en código la colección de padrón de la cola, se añadió almacenamiento IndexedDB para el padrón, escucha de Firestore y una carga de datos ficticios disponible solo en desarrollo. Agente y Oficina buscan en la copia local. En desarrollo la escritura a Sheets queda simulada. Se sanearon los ejemplos para que no parezcan datos personales reales.
- **Archivos:** servicios y tipos en `src/`; componentes `AgentForm` y `AdminReview`; `firestore.rules`; `05_plan_piloto/CONTEXTO_PROYECTO.md`, `ROADMAP.md`, `DECISIONES_PENDIENTES.md`, `PLAN_PUESTA_EN_MARCHA_2026-12-04.md`, `PRUEBAS_ACEPTACION.md`, `PENDIENTES.md`, revisión de entrega, avances de Etapa 4 y bitácora.
- **Validación:** `npm.cmd run build` exitoso. En navegador se encontró un registro sintético con conexión y modo offline; no hubo peticiones al Webhook de Sheets. No se verificó Firebase remoto: `.env.local` no contiene configuración Firebase.
- **Pendiente:** configurar proyecto Firebase de desarrollo, probar Rules y sincronización en tiempo real; definir clave estable, sincronización de ediciones manuales Sheets→Firestore y marca de frescura; no usar datos reales sin autorización y migración controlada.
- **Seminario:** avance parcial documentado; no se cierra la etapa.

### 2026-12-03 — Sesión 22: Validación del flujo ficticio local

- **Objetivo:** permitir y verificar una demostración del ciclo offline y aprobación sin Firebase configurado, evitando afirmar que hubo escritura en Sheets.
- **Hecho:** en modo desarrollo local, las solicitudes offline pasan a una cola local de demostración al recuperar conexión; Oficina puede aprobarlas y se actualiza el padrón ficticio local. Los indicadores y mensajes distinguen la aprobación simulada de un envío real. Se normalizan los estados de las muestras antiguas para que no aparezcan como enviadas a Sheets.
- **Decisiones:** la simulación local sirve solo para demostrar interfaz y flujo; no reemplaza la sincronización remota ni habilita el uso con datos reales. La escritura a Sheets continúa simulada y no se realizaron llamadas al Webhook.
- **Archivos:** `src/App.tsx`, `src/components/AgentForm.tsx`, `src/components/AdminReview.tsx`, `src/components/SyncStatusBadge.tsx`, `src/data/mockData.ts`, `src/services/sheets.ts`, `05_plan_piloto/CONTEXTO_PROYECTO.md`, `ROADMAP.md`, `PRUEBAS_ACEPTACION.md`, `PENDIENTES.md`, avances de Etapa 4 y bitácora.
- **Validación:** `npm.cmd run build` exitoso (TypeScript y Vite, 1607 módulos); `git diff --check` sin errores (avisos informativos de LF/CRLF). En navegador se buscó un productor ficticio offline, se guardó una actualización, se reconectó, se aprobó desde Oficina y se verificó la actualización del padrón local. La aprobación generó cero solicitudes al Webhook; Firebase remoto no estaba configurado.
- **Pendiente:** validar el flujo con Firebase de desarrollo, reglas publicadas y roles; resolver clave estable, reconciliación Sheets→Firestore y protección del Webhook antes de cualquier operación real.
- **Seminario:** avance parcial documentado; etapa pendiente de completar según la decisión del usuario.

### 2026-12-03 — Sesión 23: Prueba controlada de escritura ficticia en Sheets

- **Objetivo:** comprobar si el recorrido de aprobación podía escribir un registro inequívocamente ficticio en Sheets, sin repetir solicitudes ni usar datos personales.
- **Hecho:** se habilitó temporalmente `VITE_ENABLE_LIVE_SHEETS_IN_DEV` solo en el proceso local. La PWA completó el envío y mostró éxito con fila 3710. La consulta posterior `action=buscar` respondió con el estado general del Webhook en vez de resultados; no se confirmó independientemente la fila ni el mapeo escrito.
- **Decisiones:** no repetir el POST para evitar duplicados. La prueba no valida Firebase, autenticación, reglas, fórmula AH ni operación real. Mantener la escritura deshabilitada por defecto y localizar el registro de prueba antes de limpiarlo.
- **Archivos:** actualizados `05_plan_piloto/CONTEXTO_PROYECTO.md`, `DECISIONES_PENDIENTES.md`, `ROADMAP.md`, `PRUEBAS_ACEPTACION.md`, `PLAN_PUESTA_EN_MARCHA_2026-12-04.md`, `PENDIENTES.md`, `REVISION_ENTREGA_PENDIENTES.md`, `INSTRUCCIONES_PROYECTO.md`, este registro, la bitácora formal y los avances de Etapa 4.
- **Validación:** resultado visible en la PWA: éxito, fila 3710; lectura posterior inconclusa. Se detuvo el servidor que tenía la habilitación temporal. `npm.cmd run build` pasó (1607 módulos) y `git diff --check` no reportó errores.
- **Bloqueos:** Firebase Console y perfiles reales no configurados; respuesta de búsqueda del Webhook no coincide con el código fuente esperado; no se verificó la fila de Sheets de manera independiente.
- **Siguiente paso:** confirmar la implementación activa del Webhook y localizar el registro ficticio antes de cualquier reintento o limpieza. Mantener la entrega como demostración, no sistema operativo.

### 2026-12-03 — Sesión 24: Inspección remota de Firebase

- **Objetivo:** comprobar el estado de Firebase antes de intentar validar la sincronización remota, sin alterar servicios ni datos.
- **Hecho:** se confirmó en Firebase Console que el proyecto tiene Cloud Firestore y la colección `registros_productores`. No se inspeccionaron valores de documentos. El usuario habilitó Email/Password y la consola mostró el proveedor activo; no se crearon cuentas.
- **Decisión:** no publicar reglas ni crear perfiles antes de contar con cuentas de prueba autorizadas. Sin perfil activo no se puede validar el flujo remoto con las reglas actuales.
- **Archivos:** actualizados contexto del piloto, pendientes, plan de autenticación y avance de Etapa 4; bitácora y registro maestro.
- **Validación:** inspección de consola de solo lectura y `git diff --check`; no se hicieron escrituras en Firebase ni en Sheets. La sincronización remota continúa sin validar.
- **Siguiente paso:** crear cuentas de prueba desde Firebase Console (el usuario ingresa las contraseñas), provisionar perfiles, publicar/probar reglas y ejecutar la prueba ficticia de extremo a extremo sin repetir el POST de Sheets pendiente de verificar.

### 2026-12-03 — Sesión 25: Verificación de cuentas y perfiles de prueba

- **Objetivo:** completar la preparación de perfiles de rol para probar la autenticación remota, sin tocar datos de productores.
- **Hecho:** se verificó que las dos cuentas temporales de prueba existen en Firebase Authentication y que sus UID están disponibles. La colección `usuarios` existe y está vacía.
- **Bloqueo:** el intento de abrir el formulario para agregar un documento no mostró el editor. No se guardaron perfiles, no se publicaron reglas y no se inspeccionaron documentos ni se modificaron datos de otras colecciones.
- **Decisiones:** mantener pendientes los perfiles y las pruebas; no publicar reglas restrictivas sin comprobar antes el perfil administrador. No guardar contraseñas ni UID en la documentación.
- **Archivos:** actualizados `INSTRUCCIONES_PROYECTO.md`, `PENDIENTES.md`, `PLAN_AUTENTICACION_ROLES.md`, `05_plan_piloto/CONTEXTO_PROYECTO.md`, `05_plan_piloto/ROADMAP.md`, `04_seminario/ETAPA-5-IMPLEMENTACION/implementacion.md`, este registro y la bitácora del día.
- **Validación:** revisión visual de Firebase Console. Se confirmó que `usuarios` no tiene documentos; no hubo escrituras en Firestore ni en Sheets. No se ejecutó build porque solo se actualizó documentación.
- **Siguiente paso:** volver a abrir la consola de Firestore y crear únicamente los dos perfiles autorizados; después revisar cada documento, configurar la conexión de la PWA y continuar con reglas y pruebas remotas.

### 2026-12-03 — Sesión 26: Creación y verificación de perfiles temporales

- **Objetivo:** completar los perfiles de prueba autorizados para los roles de Agente y Administrador, sin tocar datos de productores.
- **Hecho:** se crearon y verificaron en Firestore los documentos de perfil `AGENTE` y `ADMINISTRADOR`; ambos tienen `activo: true`.
- **Configuración:** la revisión de nombres en `.env.local` encontró solo `VITE_SHEETS_WEBHOOK_URL`; no hay variables `VITE_FIREBASE_*`.
- **Decisiones:** mantener sin publicar las reglas hasta probar el acceso administrativo; no guardar contraseñas ni UID; no inspeccionar ni modificar documentos de productores o datos de Sheets.
- **Archivos:** actualizados `PENDIENTES.md`, `PLAN_AUTENTICACION_ROLES.md`, `INSTRUCCIONES_PROYECTO.md`, documentos de `05_plan_piloto/`, `04_seminario/ETAPA-5-IMPLEMENTACION/implementacion.md`, `REVISION_ENTREGA_PENDIENTES.md` y las bitácoras.
- **Validación:** verificación visual en Firebase Console de ambos documentos y sus roles/estado activo. No se probaron login desde la PWA, reglas remotas ni sincronización. No se ejecutó build porque el trabajo fue documental y de consola.
- **Siguiente paso:** configurar Firebase en la PWA sin exponer valores, probar login con ambos perfiles y validar reglas antes de declarar operativa la autenticación.

### 2026-12-03 — Sesión 27: Lectura de solicitudes restringida por rol

- **Objetivo:** limitar la lectura de solicitudes para que el agente solo consulte sus propios documentos y la oficina conserve la bandeja completa.
- **Hecho:** se ajustaron las reglas locales de Firestore y el listener de la PWA para filtrar solicitudes por `creadoPorUid` para agentes. El administrador mantiene acceso a la colección completa.
- **Decisión:** aplicar mínimo privilegio a las solicitudes; la lectura del padrón aprobado sigue limitada a usuarios activos según las reglas existentes.
- **Archivos:** `firestore.rules`, `src/services/firebase.ts`, `src/App.tsx`, `05_plan_piloto/PRUEBAS_ACEPTACION.md`, plan de autenticación, checklist del viernes, pendientes y documentación de avance.
- **Validación:** `npm.cmd run build` pasó. No se publicaron reglas ni se probaron permisos remotos porque `.env.local` no contiene variables `VITE_FIREBASE_*`.
- **Siguiente paso:** revisar y publicar el bloque de reglas en Firebase; luego probar con ambos perfiles que el agente solo recibe sus solicitudes y la oficina ve la bandeja completa.

### 2026-12-03 — Sesión 28: Proxy Netlify para integración con Apps Script

- **Objetivo:** resolver el bloqueo CORS observado al confirmar desde la PWA publicada, sin exponer la URL del Webhook en el bundle ni permitir escrituras desde el rol agente.
- **Hecho:** se implementó `/.netlify/functions/sheets-proxy`; valida el token Firebase, comprueba el perfil activo en Firestore y reserva las consultas directas a Sheets y los POST para `ADMINISTRADOR`. El cliente de producción ahora llama al proxy. La interfaz bloquea confirmaciones simultáneas y muestra el estado de envío.
- **Decisiones:** no usar `mode: no-cors`, porque oculta la respuesta; no repetir la solicitud afectada hasta verificar si Apps Script la procesó. El endpoint directo sigue público, así que no usar datos reales.
- **Archivos:** `netlify/functions/sheets-proxy.mjs`, `netlify.toml`, `src/services/sheets.ts`, `tests/sheets-proxy.test.mjs`, `INSTRUCCIONES_PROYECTO.md`, `PENDIENTES.md`, documentos de `05_plan_piloto/`, Etapa 5 de Seminario y las bitácoras.
- **Validación:** `npm.cmd run build`, `node --test tests/sheets-proxy.test.mjs` (5 pruebas) y `git diff --check` pasaron. No se desplegó la función ni se escribió en Sheets durante la validación.
- **Bloqueo:** faltan configurar en Netlify las variables server-side `SHEETS_WEBHOOK_URL`, `FIREBASE_API_KEY` y `FIREBASE_PROJECT_ID`, desplegar y comprobar el POST ambiguo.
- **Próximos pasos:** configurar Functions/runtime en Netlify, publicar la versión, verificar Sheets antes de reintentar y realizar una prueba ficticia con agente/administrador. Mantener el Webhook directo fuera de uso real hasta protegerlo.

### 2026-12-03 — Sesión 29: Migración del proxy de Apps Script a Vercel

- **Objetivo:** adaptar la integración con Sheets al nuevo hosting Vercel conectado a GitHub.
- **Hecho:** se trasladó el proxy a `api/sheets-proxy.mjs`, se cambió la ruta del cliente a `/api/sheets-proxy` y se ajustó el handler al formato Web `Request`/`Response` de Vercel. El Webhook queda en `SHEETS_WEBHOOK_URL` server-side; se documentó que no se debe añadir como variable `VITE_*` en Vercel.
- **Decisiones:** separar las seis variables `VITE_FIREBASE_*` del cliente y las tres variables de runtime `FIREBASE_API_KEY`, `FIREBASE_PROJECT_ID`, `SHEETS_WEBHOOK_URL`. No desplegar ni reintentar escrituras a Sheets hasta verificar el POST ambiguo y probar el flujo con datos ficticios.
- **Archivos:** `api/sheets-proxy.mjs`, `src/services/sheets.ts`, `tests/sheets-proxy.test.mjs`, `netlify.toml`, `.env.example`, `INSTRUCCIONES_PROYECTO.md`, `REPOSITORIO_Y_DESPLIEGUE.md`, `PENDIENTES.md`, `05_plan_piloto/CONTEXTO_PROYECTO.md`, `ROADMAP.md`, `PLAN_PUESTA_EN_MARCHA_2026-12-04.md`, Etapa 5 de Seminario y las bitácoras.
- **Validación:** `npm.cmd run build`, `node --test tests/sheets-proxy.test.mjs` (5 pruebas) y `git diff --check` pasaron. Se verificó que el bundle de producción no contiene una URL de Apps Script. No se desplegó ni se escribieron datos en Sheets.
- **Bloqueos:** falta configurar las variables en Vercel, publicar el cambio y comprobar la ruta en el despliegue. El endpoint directo sigue público y debe verificarse la escritura previa antes de cualquier reintento.
- **Próximos pasos:** cargar las variables de Vercel en los ámbitos autorizados, comprobar el despliegue de `/api/sheets-proxy`, probar login/roles con datos ficticios y localizar la escritura ambigua antes de confirmar otra solicitud.

### 2026-12-03 — Sesión 30: Configuración reportada de variables Vercel

- **Objetivo:** dejar actualizado el estado de configuración después de entregar el bloque de variables para Vercel.
- **Hecho:** el usuario confirmó que pegó las variables indicadas. Se registró esa confirmación sin guardar los valores en documentación.
- **Decisión:** tratar la configuración como reportada, no como validada; falta comprobar que el nuevo despliegue tomó las variables y que `/api/sheets-proxy` responde correctamente.
- **Archivos:** `PENDIENTES.md`, `05_plan_piloto/CONTEXTO_PROYECTO.md`, `PLAN_PUESTA_EN_MARCHA_2026-12-04.md`, Etapa 5 de Seminario y las bitácoras.
- **Validación:** revisión documental y `git diff --check`; no se inspeccionaron variables ni se hicieron solicitudes de escritura a Sheets.
- **Siguiente paso:** verificar el despliegue de Vercel, el login de ambos perfiles y el proxy con datos ficticios; resolver la escritura previa ambigua antes de reintentar.

### 2026-12-03 — Sesión 31: Hallazgo de la fila ficticia en Sheets

- **Objetivo:** verificar si la prueba de escritura ficticia había llegado a la hoja sin enviar otra solicitud.
- **Hecho:** el usuario localizó una fila física 3710 con Nº de Registro 3705 y datos identificados como ficticios/de demostración.
- **Decisión:** considerar confirmada la presencia de esa escritura, no reenviarla y no asumir que la escribió el proxy Vercel ni que corresponde al intento más reciente.
- **Archivos:** `PENDIENTES.md`, contexto y roadmap de `05_plan_piloto/`, checklist de puesta en marcha, Etapa 5 de Seminario y las bitácoras.
- **Validación:** inspección visual de la fila por parte del usuario. No se hicieron escrituras en Sheets.
- **Bloqueo:** el navegador mostró redirección del manifiesto a SSO en una URL de deployment; en la captura compartida no aparece `/api/sheets-proxy`.
- **Siguiente paso:** usar el dominio Production, revisar el POST existente y descartar duplicados antes de otra prueba ficticia.

### 2026-12-03 — Sesión 32: Corrección de réplica en Firestore tras escritura en Sheets

- **Objetivo:** corregir el fallo que dejó pendiente en Firestore un alta que ya se había escrito en Sheets.
- **Hecho:** el usuario reportó que Sheets aceptó la fila 3854 y que Firestore rechazó el padrón porque `productorExistenteId` tenía valor `undefined`. Se modificó el objeto de padrón para omitir el campo transitorio; el Service Worker ahora excluye tráfico cross-origin y `/api` del caché, con caché v3.
- **Decisiones:** no repetir el POST de Sheets; tras el despliegue, confirmar que la solicitud conserva `enviadoSheets` y la fila ya asignada antes de reintentar solo la réplica Firestore. No incluir nombre, DNI ni correo del registro compartido por el usuario en la documentación.
- **Archivos:** `src/App.tsx`, `public/sw.js`, `tests/service-worker.test.mjs`, `PENDIENTES.md`, documentos de `05_plan_piloto/`, Etapa 5 y bitácoras.
- **Validación:** `npm.cmd run build`, `node --test tests/sheets-proxy.test.mjs tests/service-worker.test.mjs` (6 pruebas) y `git diff --check` pasaron.
- **Bloqueos:** el fix aún no está desplegado. El `Listen/channel 400` y la redirección del manifiesto a SSO deben reevaluarse en el dominio Production.
- **Siguiente paso:** publicar el fix, revisar que la fila 3854 no se duplique y volver a confirmar solo cuando el estado indique que Sheets ya recibió el cambio.

### 2026-12-03 — Sesión 33: Confirmación completada tras el fix

- **Objetivo:** registrar el resultado remoto de la corrección para la réplica en Firestore.
- **Hecho:** Vercel reportó como completado el deployment del commit `e107969`; el usuario confirmó que pudo completar la confirmación del alta tras el despliegue.
- **Decisión:** no volver a enviar el mismo registro a Sheets. Mantener como pendiente separada la redirección SSO del manifiesto en la URL de deployment.
- **Validación:** confirmación funcional reportada por el usuario. La última consola muestra Firebase inicializado y Service Worker registrado; no se informó un nuevo error de `setDoc`.
- **Archivos:** `PENDIENTES.md`, contexto y checklist de `05_plan_piloto/`, Etapa 5 y bitácoras.
- **Próximo paso:** probar desde el dominio Production y revisar Deployment Protection si `/manifest.json` continúa redirigiendo a SSO.

### 2026-12-03 — Sesión 34: Investigación de 504 al confirmar una actualización

- **Objetivo:** diagnosticar la carga prolongada al aceptar una actualización enviada por el agente.
- **Hecho:** el usuario reportó `POST /api/sheets-proxy` con HTTP 504. La lista de Apps Script mostró cinco ejecuciones `doPost` de 132–186 s (dos completadas y tres fallidas); al revisar, el usuario no observó cambios en la fila buscada.
- **Seguimiento:** el usuario buscó por nombre y encontró una sola fila; el cambio solicitado era solo en el distrito y la fila sigue sin reflejarlo.
- **Decisión:** no reintentar mientras no se correlacionen las ejecuciones con la fila, porque un 504 no garantiza que Apps Script no haya escrito. Los avisos del manifiesto/SSO son un problema separado.
- **Validación:** se revisó el flujo de cliente/proxy: el cliente espera la respuesta sin timeout propio y asume que el cuerpo siempre es JSON. El detalle de error de Apps Script no se obtuvo, por lo que la causa de la lentitud sigue sin confirmar.
- **Hallazgo adicional:** el `doPost` compartido busca la fila por DNI o Nº de Registro, cae a alta si no encuentra coincidencia e ignora el booleano de `tryLock`. No se confirmó que alguno de esos riesgos explique esta ejecución.
- **Hecho adicional:** se preparó `apps-script/Code.gs` con bloqueo comprobado, rechazo seguro cuando no se encuentra la fila existente y escritura por lotes. Cinco pruebas locales con mocks pasaron.
- **Seguimiento:** el usuario confirmó que publicó la versión actual de Apps Script hoy y mantuvo la URL existente; todavía no repitió la confirmación pendiente.
- **Archivos:** `apps-script/Code.gs`, `apps-script/backups/Code.gs.original-2026-12-03.txt`, `tests/apps-script.test.cjs`, documentación de `05_plan_piloto/`, Etapa 5 y bitácoras.
- **Próximo paso:** validar una sola vez la solicitud pendiente contra la fila existente. Ante 504, revisar ejecución y hoja antes de otro intento.

### 2026-12-03 — Sesión 35: URL de Apps Script desactualizada en Vercel

- **Objetivo:** identificar por qué la confirmación seguía recibiendo 504 tras publicar la versión 7 del Web App.
- **Hecho:** el `doGet` directo de la versión 7 respondió `online` para `REGISTRO`. La petición Production a `/api/sheets-proxy` dio 504 y no figura como `doPost` en la lista de ejecuciones compartida; las ejecuciones largas visibles corresponden a versión 4 y son anteriores.
- **Hallazgo:** la variable `SHEETS_WEBHOOK_URL` existe en el ámbito Production de Vercel, pero su URL tiene un ID de implementación distinto al del Web App versión 7.
- **Decisión:** no volver a enviar la solicitud. Primero actualizar `SHEETS_WEBHOOK_URL` a la URL `/exec` de la versión 7 y redeplegar Production; luego verificar la ruta antes de cualquier escritura.
- **Archivos:** `PENDIENTES.md`, `04_seminario/ETAPA-5-IMPLEMENTACION/implementacion.md` y las bitácoras.
- **Validación:** comparación visual de los IDs de implementación y lectura GET correcta; no hubo escrituras en Sheets ni cambios de código.
- **Próximo paso:** corregir la variable en Vercel, redeplegar y validar el proxy; mantener pendiente la prueba de escritura.

### 2026-12-03 — Sesión 36: Campo opcional inválido al sincronizar altas

- **Objetivo:** diagnosticar el error de Firestore que apareció al probar la creación de un registro nuevo en Production.
- **Hecho:** la consola mostró que `setDoc()` rechazó `productorExistenteId: undefined` en `registros_productores`. El flujo guarda el registro localmente cuando falla la sincronización.
- **Cambio:** el formulario omite `productorExistenteId` si no existe selección; `fsGuardarRegistro()` también elimina el campo opcional ausente antes de escribir, cubriendo registros locales pendientes creados con la versión anterior.
- **Decisión:** no crear otra solicitud. Desplegar la corrección y sincronizar el mismo registro local.
- **Archivos:** `src/components/AgentForm.tsx`, `src/services/firebase.ts`, `PENDIENTES.md`, Etapa 5 de Seminario y bitácoras.
- **Validación:** `npm.cmd run build` y `git diff --check` pasaron. No se hicieron escrituras en Sheets ni se desplegó el código.
- **Próximo paso:** publicar el build corregido y verificar que el mismo registro llegue a Firestore antes de probar la revisión/confirmación en Sheets.

### 2026-12-03 — Sesión 37: 504 al confirmar un alta nueva

- **Objetivo:** comprobar si el 504 del proxy afectaba solo a actualizaciones o también a altas nuevas.
- **Hecho:** el usuario probó una solicitud de alta nueva y el navegador mostró `POST /api/sheets-proxy` con HTTP 504. La lista compartida de Apps Script no muestra un `doPost` versión 7 después del `doGet` de las 05:21; las ejecuciones `doPost` visibles corresponden a versión 4 y son anteriores.
- **Decisión:** no volver a enviar el alta ni la actualización hasta verificar el destino efectivo de Vercel y revisar la fila para descartar una escritura tardía.
- **Validación:** se identificó el método/status HTTP y se contrastó con la lista de ejecuciones compartida. No se confirmó el resultado de escritura para el alta.
- **Archivos:** `PENDIENTES.md`, `04_seminario/ETAPA-5-IMPLEMENTACION/implementacion.md` y las bitácoras.
- **Próximo paso:** revisar los logs de `/api/sheets-proxy` en el deployment Production y confirmar que `SHEETS_WEBHOOK_URL` efectivo corresponde al Web App versión 7.

### 2026-12-03 — Sesión 38: Primer entregable Firebase + Excel

- **Objetivo:** dejar funcionando un primer piloto con guardado en Firebase y exportación Excel, sin depender de una confirmación a Sheets que aún no está verificada de extremo a extremo.
- **Hecho:** aprobación en batch atómico entre solicitud y padrón; ediciones/bajas/restauraciones aprobadas sincronizan el padrón; búsqueda de campo excluye inactivos; exportación `.xlsx` solo de confirmados activos y se habilita con snapshot Firestore actualizado, sin escrituras pendientes; las aprobaciones también esperan sincronización. El proxy Sheets queda apagado por defecto.
- **Decisión:** conservar Apps Script y sus pruebas como evidencia técnica previa. La conexión operativa con Sheets se retoma con la PWA completa y el mapeo validado para cuidar la integridad de datos.
- **Archivos:** `src/App.tsx`, `src/services/firebase.ts`, `src/services/exportExcel.ts`, `src/components/AdminReview.tsx`, `src/components/SyncStatusBadge.tsx`, `src/components/AgentForm.tsx`, `src/types/index.ts`, `api/sheets-proxy.mjs`, `tests/exportExcel.test.mjs`, `tests/sheets-proxy.test.mjs`, `package.json`, `pnpm-lock.yaml` e instrucciones y documentación del piloto.
- **Validación:** build correcto, 14 pruebas automatizadas y `git diff --check` correctos. No se desplegó ni se probó el guardado remoto en Firebase; queda pendiente la descarga desde la PWA publicada. Vite advierte que el chunk ExcelJS pesa 941 KB sin comprimir y se carga bajo demanda.
- **Próximo paso:** desplegar y probar Firebase/exportación con datos ficticios; mantener apagada la ruta a Sheets hasta completar la PWA.

