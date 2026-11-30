# DevOps · VineVault UI

## Estado de cierre operacional

Revisión pre-commit posterior **2026-11-30 UTC**: audit UI productivo repetido, **0 vulnerabilidades**, guard **0 hallazgos** y YAML válidos. Core conserva los 9 avisos pero su gate ya pasa con excepción **explícita y temporal**, autorizada en esta intervención hasta antes de **2026-12-14T00:00Z**, sin cubrir avisos nuevos. Ver sección 10 del cierre Core. Esta excepción no elimina riesgos ni aprueba producción; no se hace push en esta intervención. Los párrafos siguientes conservan el estado histórico anterior.

Corrección de dependencias **2026-11-30 UTC, build final 17:49:30 UTC** (posterior a los resultados siguientes): framework/compiler **21.2.26**, CLI/build **21.2.31**, sin salto a Angular 22. `npm ci` y `npm ls` correctos; gate de producción **7→0 vulnerabilidades, exit 0**. **703 tests Angular (51.122 s wall npm)**, **7 scripts (0.960 s)** y build **34.503 s wall / 29.696 s compilador** correctos. Advertencia initial budget: **1.53 MB / 29.27 kB** sobre el aviso; no se relajó. Audit completo conserva **16 moderadas solo desarrollo**, cero altas/críticas; minimatch vía CLI requiere plan de actualización, npm propone CLI 22.3.0 major. No usar audit fix --force ni override incompatible. Core sigue bloqueado por 9 avisos, ver sección 9 del cierre Core. Sin commit/push/deploy.

Actualización local anterior **2026-11-30 UTC**: JWT restringido y probado; instalación limpia `npm ci`, **703 tests Angular (72 archivos), 7 de scripts y build productivo correctos**. Wall npm: Angular **55.928 s**, scripts **1.156 s**, build **31.695 s** (compilador 26.416 s). Build avisaba exceso de initial budget de 11.17 kB sobre 1.50 MB. Seguridad entonces bloqueada por 4 vulnerabilidades altas productivas; estado superado por la corrección posterior descrita arriba. Resultados del árbol candidato sin commit nuevo, no de un SHA remoto. Ver sección 8 del informe Core para campos pendientes tras push.

Comprobación 2026-11-30 UTC: Netlify `/`, `/analytics` y JS pasaron el smoke; el bundle apunta al origen HTTPS esperado de Core. Se repitieron 683 pruebas UI y 7 de scripts. La API pública GitHub reportó `protected=false` en `main`/`develop`; faltan promover commits locales, registrar SHA/IDs de deploy, aprobación y pruebas autenticadas en navegador real. **No declarar cierre final.** Evidencia consolidada en el repo `vinevault-core`, archivo `docs/operational-closeout-20261130.md`, con hallazgos Render, ensayo sintético de recuperación y checklist/tablero. No se certificó RPO/RTO productivo.

## CI y comprobaciones locales

GitHub Actions (`.github/workflows/ci.yml`) corre en PR y push a `main`/`develop`, con permisos de lectura, timeout y cancelación de ejecuciones obsoletas de la misma referencia. Usa Node 22, npm 11.13.0 y caché de npm (no `node_modules`), instala con `npm ci` y ejecuta:

1. `npm run test:config`: pruebas Node de validación de entorno y smoke check, sin red real.
2. `npm run i18n:check`: validación estática de traducciones/plantillas.
3. `npm run test:ci`: Angular CLI + Vitest/jsdom, headless sin navegador ni watch.
4. `npm run build`: compilación de producción, TypeScript, plantillas y budgets.

No hay lint/ESLint ni e2e configurados; no se simula un paso de lint inexistente. Las pruebas usan mocks HTTP, no PostgreSQL, Core ni claves IA. Cubren ámbito, KPIs referencias/botellas, lecturas antiguas, métricas nulas/cero, errores y cancelación de IA y exportaciones CSV.

### Deuda de dependencias

Evidencia histórica del 2026-11-30 UTC, anterior a este ajuste: instalación del lockfile reportó 48 hallazgos (26 moderados, 18 altos y 4 críticos contando desarrollo). Instalación previa a la corrección: **42 (20 moderados, 18 altos y 4 críticos)**; auditoría productiva **7 (3 moderados, 4 altos)**. **Después: producción 0; audit completo 16 moderadas**, derivadas de `GHSA-g3hv-75wg-m249` (minimatch), propagadas a 16 paquetes del tooling. La resolución nueva refresca dependencias dentro de rangos declarados; package-lock.json y npm ci fijan lo probado. El registro de vulnerabilidades puede cambiar sin cambiar el lockfile. El job `security` sigue bloqueando altos/críticos productivos; sin excepciones ni cambio de umbral.

Reproducir en PowerShell (desde este repositorio):

```powershell
npm ci
$env:API_BASE_URL='https://vinevault-core.onrender.com'
npm run verify
```

Si Windows devuelve `EPERM` sobre un binario de `node_modules`, cerrar el dev server/editor que lo mantiene abierto antes de repetir `npm ci`. No borrar código ni desactivar el antivirus. La validación de esta entrega se realizó con instalación limpia en una copia temporal local por ese bloqueo; Node local 24.17.0/npm 11.13.0, mientras CI y Netlify seleccionan Node 22.

Para compilar contra Core local, usar `API_BASE_URL=http://localhost:8000` sin `NETLIFY=true`. `npm start` sigue leyendo `environment.ts`; no lee esta variable ni archivos `.env`.

## Entornos y secretos

- `API_BASE_URL` es configuración **pública**, obligatoria al hacer build. Usar el origen de Core o ese origen terminado en `/api/v1`.
- `scripts/generate-env.mjs` genera `src/environments/environment.generated.ts`; nunca editarlo a mano. Si falta la URL o contiene credenciales/query/fragmento, falla antes de compilar y no imprime la URL suministrada.
- En Netlify se exige HTTPS y se rechaza localhost. No guardar usuarios/contraseñas, JWT, `DATABASE_URL`, claves Gemini/DeepSeek ni tokens de Netlify en el código o las variables de build de Angular: todo el bundle es público.
- `.env.example` documenta la variable, pero el generador no carga `.env`. Variables locales, certificados, credenciales, `.netlify/`, cachés y artefactos están ignorados.
- El interceptor JWT solo añade el token al origen exacto configurado y rutas `/api/v1`, o rutas internas explícitas de API. No añade credenciales a terceros, rutas no API ni login/register/refresh; specs cubren origen, protocolo, puerto, URLs ambiguas y coincidencias falsas en query.

## Política de calidad y trazabilidad — 2026-11-30 UTC

- Todo PR requiere tarjeta real o `Mantenimiento interno: <justificación concreta>`; el revisor valida el vínculo y aceptación. La plantilla UI es simétrica a Core; no se acepta N/A vacío. Enlazar PR Core relacionado y promoción SHA/CI/deploy con fecha UTC.
- Configurar como requeridos **UI CI / build-and-test** y **UI CI / security** (y sus equivalentes Core en aquel repo). Son jobs independientes. Cero tests fallidos/errores; scripts, i18n y build deben pasar. CI publica JUnit `test-results/angular.xml`; no existe lint dedicado ni e2e y no se declara lo contrario.
- Mínimo funcional: regresiones de caminos válidos y rechazos/fallos afectados, suite completa y build. No hay porcentaje de cobertura medido/acordado: un umbral numérico necesita instrumentación y aprobación, no una cifra inventada.
- `python scripts/security_check.py` (Python 3.11, solo stdlib) bloquea archivos sensibles y firmas básicas de tokens/llaves/JWT en archivos rastreados y nuevos no ignorados. No muestra el secreto ni analiza todo el historial. Complementar con secret scanning y revisión; `.gitignore` solo no basta.
- `npm audit --package-lock-only --omit=dev --audit-level=high` es bloqueante, publica JSON como artefacto y no requiere instalar dependencias para consultar el lockfile. Fallos de red/auditoría también bloquean. La deuda de desarrollo debe revisarse aparte con `npm audit`; no está exenta de riesgo por no entrar en este gate productivo.
- La política es local y está implementada en los workflows; las reglas administrativas, aprobación y vínculo real al tablero siguen siendo externos. Netlify repite `verify`, pero no sustituye el job de seguridad requerido en GitHub.

## Despliegue en Netlify

1. Conectar el repositorio UI y elegir **explícitamente** la rama de producción del equipo (`main` o `develop`). No se cambia esa configuración remota desde este repositorio.
2. Mantener `netlify.toml`: `npm run verify`, publicación `dist/vinevault-ui/browser`, Node 22/npm 11.13.0 y fallback SPA `/* → /index.html` con 200.
3. Configurar `API_BASE_URL` en las variables de Netlify para producción y para cada contexto habilitado (Deploy Previews/branch deploys). Las previews deben apuntar al Core de pruebas y su origen debe estar autorizado en CORS del backend.
4. Netlify instala dependencias usando el lockfile; `verify` vuelve a ejecutar las pruebas y el build **dentro del deploy**. Si falla cualquier paso no se publica el nuevo bundle. Un workflow verde de GitHub por sí solo no impide que Netlify publique: por eso se repite la verificación en Netlify.
5. Proteger `main`/`develop` en GitHub con PR y check requerido **UI CI / build-and-test** (seleccionar el nombre mostrado por GitHub tras la primera ejecución). Esta protección y las aprobaciones del proveedor se configuran manualmente. No hacen falta secretos GitHub para los workflows incluidos.

No poner llamadas a deploy hooks en PR ni compartir tokens de Netlify con forks. Si se añade CD por API en el futuro, usar secrets de un environment protegido y permisos mínimos.

## Verificación post-despliegue

Desde Actions ejecutar manualmente **UI post-deploy smoke** con el origen Netlify, o en PowerShell:

```powershell
$env:FRONTEND_URL='https://vinevaultui.netlify.app'
npm run smoke
```

Comprueba `/`, la ruta profunda `/analytics` (fallback SPA) y una entrada JavaScript real; exige 200 y tipos de contenido adecuados. No sigue redirecciones: usar el origen canónico. Una falla devuelve código distinto de cero y hace fallar el workflow; activar notificaciones de fallos de Actions/Netlify para los responsables.

El smoke es manual, **no** se dispara automáticamente al terminar Netlify y no reemplaza un e2e autenticado. Después, abrir el sitio, entrar, elegir espacio/cava, comprobar analítica/histórico, exportar CSV y probar IA si el plan lo permite. Revisar Network/CORS y la URL de API del bundle. Un 200 de la SPA no prueba que Core o PostgreSQL funcionen; verificar también `/health` de Core y sus rutas reales.

## Rollback rápido

1. Detener publicaciones/promociones automáticas mientras se investiga. Anotar deploy ID, commit, rama, contexto de build y primer error sin incluir secretos.
2. En **Netlify → Deploys**, seleccionar el deploy publicado estable anterior y usar **Publish deploy** (la etiqueta puede variar). No borrar el sitio ni la base de datos.
3. Repetir smoke y login/analítica/CSV. Si el problema es `API_BASE_URL`, corregir la variable y crear un nuevo build: cambiarla no modifica un bundle ya publicado.
4. Revertir el commit defectuoso mediante PR; dejar CI en verde y reactivar deploys. Verificar que el siguiente deploy no vuelva a publicar la versión defectuosa.
5. Abrir tarjeta de incidente con impacto, despliegues afectados, evidencia HTTP sin tokens, responsable y acción preventiva. Un rollback frontend no revierte migraciones de Core.
