# MyRecipeBook

This project was generated using [Angular CLI](https://github.com/angular/angular-cli) version 21.2.8.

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

To build the project run:

```bash
ng build
```

This will compile your project and store the build artifacts in the `dist/` directory. By default, the production build optimizes your application for performance and speed.

## Running unit tests

To execute unit tests with the [Vitest](https://vitest.dev/) test runner, use the following command:

```bash
ng test
```

## Running end-to-end tests

For end-to-end (e2e) testing, run:

```bash
ng e2e
```

Angular CLI does not come with an end-to-end testing framework by default. You can choose one that suits your needs.

## Additional Resources

For more information on using the Angular CLI, including detailed command references, visit the [Angular CLI Overview and Command Reference](https://angular.dev/tools/cli) page.

## Roadmap / Mejoras futuras

Este proyecto nace copiando la base de [my-knowledge-wiki](../my-knowledge-wiki), reutilizando el scaffold Angular + Tailwind, el renderer de markdown, el sistema de tags y el patrón lista/detalle. Notas de decisiones y mejoras pendientes:

- **Fotos reales.** Las imágenes de `assets/images/recipes/` son placeholders generados, no fotos reales de los platos — sustituir según se vayan cocinando/fotografiando las recetas.
- **Fuente de datos → base de datos.** Ahora mismo las recetas viven en un único `recipes.json` estático. Migrar a una base de datos real con su propio backend es un posible siguiente paso si el recetario crece mucho.
- **Sanitización del HTML de markdown.** `markdown-renderer.ts` inyecta el HTML generado por `marked` directamente vía `innerHTML` sin sanitizar. No es grave mientras todo el contenido lo escribe el propio autor del proyecto.
- **Servicio `Search` sin usar.** `core/services/search.ts` es una clase vacía (scaffold de `ng generate service`) que no se usa en ningún sitio — el filtrado real vive en `RecipesService` como signals computados.
