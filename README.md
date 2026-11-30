# VinevaultUi

CI, entornos, publicación segura en Netlify, smoke check y rollback: [DEVOPS.md](DEVOPS.md).

This project was generated using [Angular CLI](https://github.com/angular/angular-cli) version 21.2.14.

## Development server

To start a local development server, run:

```bash
ng serve
```

Once the server is running, open your browser and navigate to `http://localhost:4200/`. The application will automatically reload whenever you modify any of the source files.

## Code scaffolding

Angular CLI includes powerful code scaffolding tools. To generate a new component, run:

```bash
ng generate component component-name
```

For a complete list of available schematics (such as `components`, `directives`, or `pipes`), run:

```bash
ng generate --help
```

## Building

To build the project, set the public backend URL and run (PowerShell):

```bash
$env:API_BASE_URL='https://vinevault-core.onrender.com'
npm run build
```

This will compile your project and store the build artifacts in the `dist/` directory. By default, the production build optimizes your application for performance and speed.

## Running unit tests

To execute unit tests with the [Vitest](https://vitest.dev/) test runner, use the following command:

```bash
npm test -- --watch=false
```

## Running end-to-end tests

No e2e target is configured. For a lightweight availability check after deployment, set `FRONTEND_URL` and run `npm run smoke` (see [DEVOPS.md](DEVOPS.md)); this does not replace authenticated browser tests.

## Additional Resources

For more information on using the Angular CLI, including detailed command references, visit the [Angular CLI Overview and Command Reference](https://angular.dev/tools/cli) page.
