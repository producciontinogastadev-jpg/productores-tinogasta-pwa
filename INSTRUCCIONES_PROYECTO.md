# INSTRUCCIONES DEL PROYECTO

## Propuesta: Propuesta 1 - Alta y Actualizacion Controlada

## Leer DESPUÉS de INSTRUCCIONES_GENERALES.md
Este archivo es ESPECÍFICO de esta propuesta. Contiene: enfoque, arquitectura, limitaciones, cómo conecta todo.

## Enfoque
La propuesta amplia contempla una PWA offline-first y un flujo Firebase + Google Sheets. Para el piloto, seguir el alcance vigente de abajo: un rubro, revisión antes de enviar a Sheets y una integración que se decidirá después de relevar la planilla.

## Alcance vigente del piloto
Para la entrega inmediata, seguir primero `05_plan_piloto/CONTEXTO_PROYECTO.md` y `05_plan_piloto/ROADMAP.md`: se presentará una demostración con datos ficticios, sin migrar el padrón ni operar con productores reales. El código de autenticación y roles está implementado, pero falta configuración y validación remota. Solo los registros revisados/confirmados se envían a Sheets. La prueba ficticia reciente del Webhook aún requiere verificación independiente. No considerar el sistema operativo hasta completar los requisitos de seguridad y las pruebas aplicables del checklist `05_plan_piloto/PLAN_PUESTA_EN_MARCHA_2026-12-04.md`.

### Primer entregable vigente — 2026-12-03

- La PWA guarda y revisa solicitudes en Firebase/Firestore. Oficina puede exportar a `.xlsx` los registros confirmados y activos cuando hay conexión, los datos se actualizaron desde el servidor y no quedan escrituras pendientes; los registros solo locales no se exportan.
- No llamar a Apps Script/Sheets desde la PWA para este entregable. El proxy `/api/sheets-proxy` permanece deshabilitado salvo activación explícita de `ENABLE_SHEETS_PROXY=true`.
- Conservar el código y las pruebas previas de Apps Script como evidencia técnica; retomar la integración operativa con Sheets después de completar la PWA y verificar la integridad del formulario y su mapeo.

## Límite del repositorio
La app actualmente versionada y desplegada se encuentra en la raíz Git del workspace. Hay una copia separada no trackeada en `Propuestas/Propuesta 1 - Alta y Actualizacion Controlada/`; no desplegar ni mezclar esa copia hasta compararla y consolidar explícitamente la fuente. No incluir secretos ni datos reales. Revisar `REPOSITORIO_Y_DESPLIEGUE.md` antes de reorganizar el repositorio.

## Arquitectura / Stack
Ver 01_idea_general/tecnologias.md

## Componentes / Flujos
Ver 02_componentes_detallados/

## Limitaciones conocidas
- Confirmar la planilla definitiva y su mapeo antes de migrar o desplegar cambios.
- La función `api/sheets-proxy.mjs` de Vercel valida la sesión Firebase y el rol antes de operar desde la PWA; falta configurar sus variables de runtime y probarla en el despliegue.
- La URL directa del Webhook de Apps Script continúa siendo pública y puede invocarse sin pasar por el proxy; no usar con datos reales hasta proteger también ese endpoint.
- No está definido el mecanismo de réplica/importación del padrón ni la clave estable para mantenerlo sincronizado entre Sheets y Firestore.
- MVP acotado
- Offline primero para carga en campo (Prop1)

## Autocontenido
Todo necesario está dentro de esta carpeta. NO depender de rutas externas.

## Cómo conectar todo
- 01_idea_general: QUÉ
- 02_componentes_detallados: CÓMO (bycoding)
- 03_pasantia: entregables
- 04_seminario: etapas 1-8
- 05_plan_piloto: contexto vigente y orden de implementación del producto piloto
- REPOSITORIO_Y_DESPLIEGUE.md: límite y contenido permitido del repositorio
