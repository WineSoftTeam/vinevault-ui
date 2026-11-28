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
- Gráficos SVG de puntos discretos, separados por dispositivo **y cava histórica**, sin interpolación. Límites de cada punto en su tooltip; nunca se aplican límites actuales a puntos antiguos. El color de fuera de rango compara solo la métrica representada con sus propios límites históricos.
- Estadísticas aritméticas del servidor, no ponderadas por tiempo. No se deducen estabilidad continua ni horas fuera de rango.
- Snapshots y activos son estado actual independiente del rango. Se distinguen lectura/última comunicación, ausencia/cero, conexión/antigüedad, límites desconocidos, cavas sin monitorizar y listas parciales.
- Textos ES/EN y fechas localizadas; IDs/nombres/datos del servidor no se traducen.

## CSV

Requiere la capacidad `excel_export` del servidor, disponible en Free/Pro. Descarga el inventario actual del ámbito, no el rango histórico. Reutiliza el gestor de archivos y filename del header, decodifica errores Blob y evita duplicados. Un 403 de esta operación opcional se presenta localmente sin borrar la selección; un 401 mantiene el tratamiento normal de sesión. El 413 sugiere reducir el ámbito. No se generan archivos parciales en el cliente.

## Verificación

Pruebas mediante Angular CLI: `npm test -- --watch=false`. Cobertura nueva: contrato HTTP, ámbitos/Free/READ, rangos, null/cero, agregados/truncamiento, series históricas separadas, errores independientes, respuestas tardías, cancelación y CSV. Comprobación estática: `npm run i18n:check`; compilación: `npm exec -- ng build --configuration development`.

También se comprobó Chrome a 1440×900 y 390×844 con **todas las llamadas API interceptadas**: shell sin scroll del documento, cuatro gráficos separados, ámbito, periodos/rango ISO, descarga y errores 403/413. No constituye verificación contra Core real. No se inició Core ni se ejecutaron migraciones o seeds.
