## Historia / tarjeta

- Tarjeta (ID/URL real, obligatorio) o `Mantenimiento interno: <justificación concreta>`:
- [ ] Referencia cumplimentada; N/A vacío no permite aprobar el PR.
- Incidente / PR Core relacionado, si aplica:

## Cambio y riesgo

- Qué cambia / criterio de aceptación:
- Riesgo, compatibilidad API y responsable de validación:

## Verificación

- [ ] CI verde: scripts, i18n, tests headless y build productivo; enlace al run:
- [ ] Regresión del cambio incluida o justificación explícita.
- [ ] Security guard y auditoría de dependencias sin bloqueos; sin secretos ni dumps.
- [ ] Variables públicas y documentación actualizadas o N/A justificado.

## Evidencia de promoción (tras deploy autorizado)

- SHA UI/Core, PR/CI y deploy IDs Netlify/Render:
- API_BASE_URL pública, smoke y flujos autenticados sintéticos:
- Rollback previsto, ventana UTC de observación, responsable y aceptación:
- Seguimientos / tarjeta:

Runbook: `DEVOPS.md`. No adjuntar tokens, DSNs, dumps ni datos reales.
