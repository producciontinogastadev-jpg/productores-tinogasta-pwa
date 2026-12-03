# INSTRUCCIONES DEL PROYECTO

## Propuesta: Propuesta 1 - Alta y Actualizacion Controlada

## Leer DESPUÉS de INSTRUCCIONES_GENERALES.md
Este archivo es ESPECÍFICO de esta propuesta. Contiene: enfoque, arquitectura, limitaciones, cómo conecta todo.

## Enfoque
La propuesta amplia contempla una PWA offline-first y un flujo Firebase + Google Sheets. Para el piloto, seguir el alcance vigente de abajo: un rubro, revisión antes de enviar a Sheets y una integración que se decidirá después de relevar la planilla.

## Alcance vigente del piloto
Para la entrega inmediata, seguir primero `05_plan_piloto/CONTEXTO_PROYECTO.md` y `05_plan_piloto/ROADMAP.md`: se presentará una demostración con datos ficticios, sin migrar el padrón ni operar con productores reales. El código de autenticación y roles está implementado, pero falta configuración y validación remota. Solo los registros revisados/confirmados se envían a Sheets. La prueba ficticia reciente del Webhook aún requiere verificación independiente. No considerar el sistema operativo hasta completar los requisitos de seguridad y las pruebas aplicables del checklist `05_plan_piloto/PLAN_PUESTA_EN_MARCHA_2026-12-04.md`.

## Límite del repositorio
La app actualmente versionada y desplegada se encuentra en la raíz Git del workspace. Hay una copia separada no trackeada en `Propuestas/Propuesta 1 - Alta y Actualizacion Controlada/`; no desplegar ni mezclar esa copia hasta compararla y consolidar explícitamente la fuente. No incluir secretos ni datos reales. Revisar `REPOSITORIO_Y_DESPLIEGUE.md` antes de reorganizar el repositorio.

## Arquitectura / Stack
Ver 01_idea_general/tecnologias.md

## Componentes / Flujos
Ver 02_componentes_detallados/

## Limitaciones conocidas
- Confirmar la planilla definitiva y su mapeo antes de migrar o desplegar cambios.
- Las reglas Firestore de roles están en el código, pero falta publicarlas y probarlas. Existen dos cuentas temporales con perfiles de prueba `AGENTE` y `ADMINISTRADOR` verificados; falta probar el login desde la PWA. `.env.local` no contiene configuración `VITE_FIREBASE_*`.
- El Webhook de Apps Script es público y necesita autorización del lado servidor antes de tratarlo como seguro para datos reales.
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
