# DevOps · VineVault UI

## Estado de cierre operacional

Comprobación 2026-11-30 UTC: Netlify `/`, `/analytics` y JS pasaron el smoke; el bundle apunta al origen HTTPS esperado de Core. Se repitieron 683 pruebas UI y 7 de scripts. La API pública GitHub reportó `protected=false` en `main`/`develop`; faltan promover commits locales, registrar SHA/IDs de deploy, aprobación y pruebas autenticadas en navegador real. **No declarar cierre final.** Evidencia consolidada en el repo `vinevault-core`, archivo `docs/operational-closeout-20261130.md`, con hallazgos Render, ensayo sintético de recuperación y checklist/tablero. No se certificó RPO/RTO productivo.

## CI y comprobaciones locales

GitHub Actions (`.github/workflows/ci.yml`) corre en PR y push a `main`/`develop`, con permisos de lectura, timeout y cancelación de ejecuciones obsoletas de la misma referencia. Usa Node 22, npm 11.13.0 y caché de npm (no `node_modules`), instala con `npm ci` y ejecuta:

1. `npm run test:config`: pruebas Node de validación de entorno y smoke check, sin red real.
2. `npm run i18n:check`: validación estática de traducciones/plantillas.
3. `npm run test:ci`: Angular CLI + Vitest/jsdom, headless sin navegador ni watch.
4. `npm run build`: compilación de producción, TypeScript, plantillas y budgets.

No hay lint/ESLint ni e2e configurados; no se simula un paso de lint inexistente. Las pruebas usan mocks HTTP, no PostgreSQL, Core ni claves IA. Cubren ámbito, KPIs referencias/botellas, lecturas antiguas, métricas nulas/cero, errores y cancelación de IA y exportaciones CSV.

### Deuda de dependencias

La instalación limpia del lockfile existente reportó 48 hallazgos de auditoría (26 moderados, 18 altos y 4 críticos contando desarrollo). `npm audit --omit=dev` reportó 7 (3 moderados y 4 altos, asociados a Angular). Abrir una tarjeta para actualizar dependencias/lockfile, revisar aplicabilidad y repetir CI; no ejecutar `npm audit fix --force` a ciegas. El pipeline actual comprueba comportamiento/build, no garantiza ausencia de vulnerabilidades ni bloquea por estos hallazgos preexistentes.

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
