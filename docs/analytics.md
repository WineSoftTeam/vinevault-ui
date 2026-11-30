# Vista de analítica

Ruta: `/analytics`, accesible desde la navegación autenticada. Complementa Resumen, sin sustituirlo. Contrato: `../vinevault-core/docs/analytics.md`.

## Ámbito y datos

- Selección local entre todas las cavas del espacio activo y la cava seleccionada en Topbar. No cambia la selección global. Requiere READ, no Pro ni capacidades IA.
- `AnalyticsApiService` usa `API_CONFIG`: inventario actual, histórico ambiental y exportación CSV. No calcula agregados desde inventario cargado, listas o puntos limitados.
- Inventario e histórico cargan y fallan por separado. Las solicitudes previas y descargas pendientes se cancelan al cambiar contexto/ámbito o destruir la vista, sin reintentos automáticos.
- Actualización manual. La fecha de consulta ambiental no es la fecha de la última lectura ni el final del rango histórico.

## Semántica visible

- Valor conocido por precio de compra, conservado como decimal string. Moneda no informada no implica PEN ni valor de mercado. Se muestran precios faltantes y cobertura parcial.
- Distribuciones, candidatos sin salida y reposición usan los totales del servidor. Avisos explícitos de truncamiento; reposición heurística, no predicción ni orden de compra.
- Histórico de 24 h, 7 d, 30 d o rango personalizado de hasta 30 días. Las fechas locales se convierten a ISO UTC; se rechazan fechas inválidas, futuras, invertidas o incompletas.
- Gráficos SVG ligeros, sin librerías adicionales, separados por dispositivo **y cava histórica**. Las líneas unen puntos guardados (no representan medición continua) y se interrumpen en medidas nulas. Los límites históricos conocidos se dibujan discontinuos; nunca se aplican límites actuales a puntos antiguos ni se unen límites desconocidos. El color compara solo la métrica representada con sus propios límites históricos. La escala incluye los umbrales para no ocultarlos.
- Core entrega `by_type` y `by_country`, no una distribución por cepa. La vista lo explica y no inventa grupos a partir de listas parciales.
- Estadísticas aritméticas del servidor, no ponderadas por tiempo. No se deducen estabilidad continua ni horas fuera de rango.
- Snapshots y activos son estado actual independiente del rango. Se distinguen lectura/última comunicación, ausencia/cero, conexión/antigüedad, límites desconocidos, cavas sin monitorizar y listas parciales.
- Textos ES/EN y fechas localizadas; IDs/nombres/datos del servidor no se traducen.

## CSV

Requiere la capacidad `excel_export` del servidor, disponible en Free/Pro. Descarga el inventario actual del ámbito, no el rango histórico, como `vinevault-reporte-AAAA-MM-DD.csv` (fecha UTC). Reutiliza el gestor de archivos, decodifica errores Blob y evita duplicados. Un 403 de esta operación opcional se presenta localmente sin borrar la selección; un 401 mantiene el tratamiento normal de sesión. El 413 sugiere reducir el ámbito. No se generan archivos parciales en el cliente.

## IA en el dashboard

El panel usa `AssistantService` y `POST /api/v1/assistant/chat` en modo `SOMMELIER_ANALYSIS` con el ámbito exacto del dashboard (no necesariamente la cava global). Requiere `sommelier_analysis`, no se ejecuta automáticamente y acepta una consulta opcional de hasta 2000 caracteres. La respuesta se muestra como texto escapado. Carga, respuestas vacías y errores 403/429/red se presentan localmente sin bloquear inventario, histórico o CSV; cambiar de ámbito cancela y borra el análisis anterior. El widget de conversación existente sigue disponible.

## Verificación

Pruebas mediante Angular CLI: `npm test -- --watch=false`. Cobertura nueva: contrato HTTP, ámbitos/Free/READ, rangos, null/cero, agregados/truncamiento, series históricas separadas, errores independientes, respuestas tardías, cancelación y CSV. Comprobación estática: `npm run i18n:check`; compilación: `npm exec -- ng build --configuration development`.

Verificación manual sugerida (no realizada contra producción en esta entrega):

1. Con Core actualizado y autenticación, abrir `/analytics`; comprobar KPIs y aviso de botellas sin precio. Cambiar espacio/cava y confirmar parámetros `space_id`/`cellar_id` en Network.
2. Cambiar 24 h/7 d/30 d; comprobar las dos métricas, umbrales discontinuos y tabla accesible. Usar un sensor sin lecturas recientes para comprobar antigüedad y última lectura.
3. Exportar CSV y comprobar el nombre fechado, ámbito y que el botón no permite duplicados.
4. Con permiso Pro de análisis, consultar IA; simular respuesta vacía, 429 o 503 en DevTools para verificar contingencia y que los KPIs sigan visibles. Cambiar ámbito durante una petición y comprobar que no aparece la respuesta anterior.
5. Repetir en ES/EN y a 390 px de ancho. No se inició Core ni se ejecutaron migraciones o seeds durante estos cambios frontend.
