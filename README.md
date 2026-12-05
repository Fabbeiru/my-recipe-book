# MyRecipeBook

Recetario personal: Angular 21 + Tailwind, sin backend. Las recetas son archivos markdown en `content/recipes/` que un script convierte en los datos que lee la app.

## Arrancar

```bash
npm start        # genera las recetas, lanza ng serve y regenera al guardar una receta
npm test         # genera las recetas y pasa los tests (Vitest)
npm run build    # genera las recetas y hace el build de producción
npm run recipes  # solo genera (y valida) las recetas
```

> En Windows, lanza los comandos desde `C:\...` con la unidad en mayúscula: con `c:\` Vitest falla con "failed to find the runner".

## Cómo escribir una receta

Cada receta es un archivo `content/recipes/<carpeta>/<id>.md`:

- **El id** sale del nombre del archivo (`tortitas-avena.md` → `/recipes/tortitas-avena`).
- **La categoría** sale de la carpeta: `desayunos`, `entrantes`, `principales`, `postres`, `bebidas`, `salsas`.
- **Los metadatos y los ingredientes** van en el frontmatter (la cabecera entre `---`).
- **El cuerpo** son los pasos y los consejos, en markdown normal. Los ingredientes **no** van en el cuerpo: la app los pinta desde el frontmatter para poder ajustar las raciones.

```markdown
---
title: Tortitas de avena
summary: Tortitas rápidas y saludables, sin harina ni azúcar añadido.   # tarjeta + búsqueda (máx. ~120 caracteres)
image: assets/images/recipes/tortitas-avena.jpeg                        # opcional; sin foto sale "Foto pendiente"
servings: 2
servingsUnit: { one: tortita, other: tortitas }   # opcional; por defecto "ración/raciones"
prepTimeMinutes: 10
cookTimeMinutes: 8
restTimeMinutes: 5                                 # opcional
ingredients:
  - { qty: 2, item: huevo, plural: huevos }
  - { qty: 60, unit: g, item: copos de avena }
  - { qty: 1/2, unit: cucharadita, item: levadura }
  - { qty: 386, unit: g, item: leche, alt: { qty: 1.5, unit: taza } }
  - { item: canela, note: al gusto }
tags: [desayuno, saludable]
related: [batido-platano]                          # ids de otras recetas
sources: []                                        # URLs
createdAt: 2026-08-02
updatedAt: 2026-08-02
---

## Pasos

1. ...

## Consejos

- ...
```

### Ingredientes

| Campo | Qué es |
|---|---|
| `item` | El ingrediente, en singular. Obligatorio. |
| `qty` | Cantidad para las raciones de `servings`: número (`2`, `0.5`) o fracción (`1/2`, `1 1/2`). Sin `qty` no se escala ("al gusto", "para servir"). |
| `unit` | `g`, `kg`, `ml`, `l`, `cucharada`, `cucharadita`, `taza`, `vaso`, `pizca`, `chorrito`, `puñado`, `diente`, `rebanada`, `lata`, `sobre`. Sin unidad = se cuenta por piezas. La unidad se pone en singular; la app la pluraliza. |
| `plural` | Solo sin unidad: cómo se dice en plural (`huevos`). Se usa al pasar de una pieza. |
| `alt` | Medida equivalente que también se escala: `{ qty: 1.5, unit: taza }`. |
| `note` | Texto fijo al final, que no se escala: `derretida`, `para servir`. |

Al escalar, `g`/`ml` se redondean a enteros (con un decimal por debajo de 10) y el resto de unidades a cuartos (`½`, `1¼`).

### Fotos

JPEG en `src/assets/images/recipes/`, de **1400 px como máximo** en el lado largo (unos 100-250 KB). Las fotos del móvil salen de varios MB: redúcelas antes de añadirlas o la portada tardará en cargar con datos móviles.

### Validación

`npm run recipes` (y por tanto `start`, `test` y `build`) comprueba campos obligatorios, fechas `AAAA-MM-DD`, tiempos enteros, unidades válidas, campos mal escritos, que exista la imagen e ids repetidos; si algo falla, no genera nada. Avisa (sin bloquear) de `related` que no existen, resúmenes largos o una sección "Ingredientes" olvidada en el cuerpo.

Lo generado va a `src/assets/data/` (`index.json` + un `.md` por receta) y no se versiona. La app carga `index.json` al entrar (metadatos e ingredientes: listado, filtros y búsqueda) y el `.md` de cada receta solo al abrirla.

## Roadmap / Mejoras futuras

Este proyecto nace copiando la base de [my-knowledge-wiki](../my-knowledge-wiki), reutilizando el scaffold Angular + Tailwind, el renderer de markdown, el sistema de tags y el patrón lista/detalle. Notas de decisiones y mejoras pendientes:

- **Fotos reales.** Faltan las de batido, brownie, carbonara y tortitas de avena: sin `image` la app pinta un hueco de "Foto pendiente". Añadirlas según se vayan cocinando.
- **Fuente de datos → base de datos.** Ahora las recetas son markdown con frontmatter generados en build. Migrar a una base de datos real con su propio backend es el siguiente paso si el recetario crece mucho; el modelo de ingredientes estructurados ya está pensado para ello.

### Hecho

- **Recetas en markdown con frontmatter** e ingredientes estructurados: raciones ajustables, búsqueda por ingrediente (sin importar tildes), validación al generar y contenido bajo demanda.
- **HTML de markdown sanitizado.** `MarkdownService.render()` pasa la salida de `marked` por el `DomSanitizer` de Angular (el mismo que usa `[innerHTML]`) antes de inyectarla: quita `<script>`, `<iframe>`, manejadores `on*` y neutraliza URLs `javascript:`. Sin dependencias extra.
- **Stubs vacíos eliminados** (`Search`, `RecipeLink`).
