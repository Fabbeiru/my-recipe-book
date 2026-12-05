// Genera los datos que lee la app a partir de las recetas en markdown.
//
//   content/recipes/<carpeta-de-categoría>/<id>.md   ← lo que se escribe a mano
//     ↓
//   src/assets/data/index.json      ← metadatos + ingredientes de todas (se carga al entrar)
//   src/assets/data/recipes/<id>.md ← pasos y consejos de cada una (se carga al abrirla)
//
// El id sale del nombre del archivo y la categoría de la carpeta; el resto,
// del frontmatter (la cabecera entre ---). Ver README → "Cómo escribir una receta".
//
// Uso:
//   node scripts/build-recipes.mjs                  genera una vez
//   node scripts/build-recipes.mjs --watch <cmd>    genera, lanza <cmd> (p. ej. ng serve)
//                                                   y regenera al cambiar una receta

import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import YAML from 'yaml';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CONTENT_DIR = path.join(ROOT, 'content', 'recipes');
const SRC_DIR = path.join(ROOT, 'src');
const OUT_DIR = path.join(SRC_DIR, 'assets', 'data');
const OUT_RECIPES_DIR = path.join(OUT_DIR, 'recipes');

const CATEGORY_BY_FOLDER = {
  desayunos: 'desayuno',
  entrantes: 'entrante',
  principales: 'principal',
  postres: 'postre',
  bebidas: 'bebida',
  salsas: 'salsa',
};

// Mismas claves que UNITS en src/app/shared/models/recipe.ts (allí está cómo se muestran)
const UNITS = [
  'g', 'kg', 'ml', 'l',
  'cucharada', 'cucharadita', 'taza', 'vaso', 'pizca', 'chorrito', 'puñado',
  'diente', 'rebanada', 'lata', 'sobre',
];

const REQUIRED = ['title', 'summary', 'servings', 'prepTimeMinutes', 'cookTimeMinutes', 'createdAt', 'updatedAt'];
const KNOWN = new Set([...REQUIRED, 'image', 'restTimeMinutes', 'servingsUnit', 'ingredients', 'tags', 'related', 'sources']);
const LISTS = ['tags', 'related', 'sources'];
const INGREDIENT_KEYS = new Set(['qty', 'unit', 'item', 'plural', 'note', 'alt']);
const FRONTMATTER = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
// Lo que cabe en las líneas de resumen de una tarjeta antes de cortarse
const SUMMARY_MAX = 120;

/** 2, 0.5, "1/2", "1 1/2" → número; cualquier otra cosa → NaN. */
function parseQty(value) {
  if (typeof value === 'number') return value;
  const match = String(value).trim().match(/^(?:(\d+)\s+)?(\d+)\/(\d+)$/);
  if (!match) return NaN;
  const [, whole = '0', num, den] = match;
  return Number(whole) + Number(num) / Number(den);
}

function parseIngredient(raw, where, i, errors) {
  const at = `${where}: ingrediente ${i + 1}`;
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
    errors.push(`${at}: debe ser un objeto { qty, unit, item, ... }`);
    return null;
  }
  const unknown = Object.keys(raw).filter(k => !INGREDIENT_KEYS.has(k));
  if (unknown.length) errors.push(`${at}: campos desconocidos: ${unknown.join(', ')}`);
  if (typeof raw.item !== 'string' || !raw.item.trim()) {
    errors.push(`${at}: falta "item" (qué ingrediente es)`);
    return null;
  }

  const ing = { item: raw.item.trim() };
  const label = `${at} (${ing.item})`;

  if (raw.qty != null) {
    ing.qty = parseQty(raw.qty);
    if (!(ing.qty > 0)) errors.push(`${label}: qty debe ser un número positivo o una fracción como 1/2`);
  }
  if (raw.unit != null) {
    if (!UNITS.includes(raw.unit)) errors.push(`${label}: unidad "${raw.unit}" desconocida (válidas: ${UNITS.join(', ')})`);
    if (raw.qty == null) errors.push(`${label}: tiene unidad pero no cantidad`);
    ing.unit = raw.unit;
  }
  for (const key of ['plural', 'note']) {
    if (raw[key] != null) {
      if (typeof raw[key] !== 'string') errors.push(`${label}: ${key} debe ser texto`);
      ing[key] = String(raw[key]).trim();
    }
  }
  if (raw.plural != null && raw.unit != null) {
    errors.push(`${label}: "plural" solo tiene sentido sin unidad (2 huevos); con unidad se pluraliza la unidad`);
  }
  if (raw.alt != null) {
    const qty = parseQty(raw.alt?.qty);
    if (!(qty > 0) || !UNITS.includes(raw.alt?.unit)) {
      errors.push(`${label}: alt debe ser { qty: <número>, unit: <unidad válida> }`);
    } else {
      ing.alt = { qty, unit: raw.alt.unit };
    }
  }
  return ing;
}

function readRecipes() {
  const recipes = [];
  const errors = [];
  const warnings = [];

  for (const folder of fs.readdirSync(CONTENT_DIR)) {
    const dir = path.join(CONTENT_DIR, folder);
    if (!fs.statSync(dir).isDirectory()) continue;

    const category = CATEGORY_BY_FOLDER[folder];
    if (!category) {
      errors.push(`${folder}/: carpeta desconocida (válidas: ${Object.keys(CATEGORY_BY_FOLDER).join(', ')})`);
      continue;
    }

    for (const file of fs.readdirSync(dir).filter(f => f.endsWith('.md'))) {
      const where = `${folder}/${file}`;
      const raw = fs.readFileSync(path.join(dir, file), 'utf8').replace(/\r\n/g, '\n');
      const match = raw.match(FRONTMATTER);
      if (!match) {
        errors.push(`${where}: falta el frontmatter (la cabecera entre ---)`);
        continue;
      }

      let meta;
      try {
        meta = YAML.parse(match[1]) ?? {};
      } catch (e) {
        errors.push(`${where}: frontmatter mal formado: ${e.message.split('\n')[0]}`);
        continue;
      }

      const missing = REQUIRED.filter(key => meta[key] == null || meta[key] === '');
      if (missing.length) errors.push(`${where}: faltan campos: ${missing.join(', ')}`);
      const unknown = Object.keys(meta).filter(k => !KNOWN.has(k));
      if (unknown.length) warnings.push(`${where}: campos que la app no usa: ${unknown.join(', ')}`);

      for (const key of ['createdAt', 'updatedAt']) {
        if (meta[key] && !DATE.test(String(meta[key]))) errors.push(`${where}: ${key} debe ser AAAA-MM-DD`);
      }
      for (const key of ['prepTimeMinutes', 'cookTimeMinutes', 'restTimeMinutes']) {
        if (meta[key] != null && !(Number.isInteger(meta[key]) && meta[key] >= 0)) {
          errors.push(`${where}: ${key} debe ser un número entero de minutos`);
        }
      }
      if (meta.servings != null && !(Number.isInteger(meta.servings) && meta.servings > 0)) {
        errors.push(`${where}: servings debe ser un entero mayor que 0`);
      }
      if (meta.servingsUnit != null && !(typeof meta.servingsUnit?.one === 'string' && typeof meta.servingsUnit?.other === 'string')) {
        errors.push(`${where}: servingsUnit debe ser { one: galleta, other: galletas }`);
      }
      for (const key of LISTS) {
        if (meta[key] != null && !Array.isArray(meta[key])) errors.push(`${where}: ${key} debe ser una lista`);
      }
      if (meta.image && !fs.existsSync(path.join(SRC_DIR, meta.image))) {
        errors.push(`${where}: la imagen ${meta.image} no existe en src/`);
      }

      let ingredients = [];
      if (!Array.isArray(meta.ingredients) || meta.ingredients.length === 0) {
        errors.push(`${where}: "ingredients" debe ser una lista con al menos un ingrediente`);
      } else {
        ingredients = meta.ingredients
          .map((ing, i) => parseIngredient(ing, where, i, errors))
          .filter(Boolean);
      }

      const content = raw.slice(match[0].length).trim() + '\n';
      if (/^##\s+ingredientes/im.test(content)) {
        warnings.push(`${where}: el cuerpo tiene una sección "Ingredientes"; van en el frontmatter y la app ya los pinta`);
      }

      recipes.push({
        where,
        meta: {
          id: path.basename(file, '.md'),
          title: meta.title,
          summary: meta.summary,
          category,
          ...(meta.image ? { image: meta.image } : {}),
          ingredients,
          tags: meta.tags ?? [],
          related: meta.related ?? [],
          prepTimeMinutes: meta.prepTimeMinutes,
          cookTimeMinutes: meta.cookTimeMinutes,
          ...(meta.restTimeMinutes ? { restTimeMinutes: meta.restTimeMinutes } : {}),
          servings: meta.servings,
          ...(meta.servingsUnit ? { servingsUnit: meta.servingsUnit } : {}),
          createdAt: String(meta.createdAt),
          updatedAt: String(meta.updatedAt),
          sources: meta.sources ?? [],
        },
        content,
      });
    }
  }

  // Comprobaciones entre recetas: ids repetidos y relacionadas que no existen
  const ids = new Map();
  for (const { where, meta } of recipes) {
    if (ids.has(meta.id)) errors.push(`${where}: id "${meta.id}" repetido (también en ${ids.get(meta.id)})`);
    ids.set(meta.id, where);
  }
  for (const { where, meta } of recipes) {
    if (meta.summary?.length > SUMMARY_MAX) {
      warnings.push(`${where}: el resumen tiene ${meta.summary.length} caracteres (máx. ${SUMMARY_MAX}); se cortará en la tarjeta`);
    }
    for (const id of meta.related) {
      if (id === meta.id) warnings.push(`${where}: related se incluye a sí misma`);
      else if (!ids.has(id)) warnings.push(`${where}: related apunta a "${id}", que no existe`);
    }
  }

  // Más recientes primero; a igualdad, por título
  recipes.sort((a, b) => b.meta.createdAt.localeCompare(a.meta.createdAt) || a.meta.title.localeCompare(b.meta.title, 'es'));
  return { recipes, errors, warnings };
}

function build() {
  const { recipes, errors, warnings } = readRecipes();
  for (const w of warnings) console.warn(`  aviso: ${w}`);
  if (errors.length) {
    for (const e of errors) console.error(`  error: ${e}`);
    return false;
  }

  fs.rmSync(OUT_RECIPES_DIR, { recursive: true, force: true });
  fs.mkdirSync(OUT_RECIPES_DIR, { recursive: true });
  for (const { meta, content } of recipes) {
    fs.writeFileSync(path.join(OUT_RECIPES_DIR, `${meta.id}.md`), content);
  }
  fs.writeFileSync(path.join(OUT_DIR, 'index.json'), JSON.stringify({ recipes: recipes.map(r => r.meta) }, null, 2) + '\n');

  console.log(`recetas: ${recipes.length} generadas en src/assets/data`);
  return true;
}

const watchIndex = process.argv.indexOf('--watch');
if (watchIndex === -1) {
  process.exit(build() ? 0 : 1);
}

// Modo desarrollo: aunque haya errores se sigue vigilando, para poder corregirlos
build();
let timer;
fs.watch(CONTENT_DIR, { recursive: true }, () => {
  clearTimeout(timer);
  timer = setTimeout(build, 150); // un guardado puede disparar varios eventos
});

const command = process.argv.slice(watchIndex + 1).join(' ');
if (command) {
  const child = spawn(command, { stdio: 'inherit', shell: true });
  child.on('exit', code => process.exit(code ?? 0));
  process.on('SIGINT', () => child.kill('SIGINT'));
}
