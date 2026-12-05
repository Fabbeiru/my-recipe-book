export type RecipeCategory = 'desayuno' | 'entrante' | 'principal' | 'postre' | 'bebida' | 'salsa';

export interface CategoryInfo {
    key: RecipeCategory;
    /** Una receta: "Plato principal". */
    label: string;
    /** Pestaña o título de la lista: "Principales". */
    plural: string;
}

/** En el orden en que salen en las pestañas. */
export const CATEGORIES: CategoryInfo[] = [
    { key: 'desayuno', label: 'Desayuno', plural: 'Desayunos' },
    { key: 'principal', label: 'Plato principal', plural: 'Principales' },
    { key: 'postre', label: 'Postre', plural: 'Postres' },
    { key: 'bebida', label: 'Bebida', plural: 'Bebidas' },
    { key: 'entrante', label: 'Entrante', plural: 'Entrantes' },
    { key: 'salsa', label: 'Salsa', plural: 'Salsas' },
];

export function categoryInfo(key: RecipeCategory): CategoryInfo {
    return CATEGORIES.find(c => c.key === key)!;
}

/**
 * Un ingrediente tal y como sale del frontmatter (ya validado por
 * scripts/build-recipes.mjs). Las cantidades se guardan para las raciones
 * base de la receta y se escalan al mostrarlas.
 */
export interface Ingredient {
    /** Sin cantidad = "al gusto", "para servir"...: no se escala. */
    qty?: number;
    /** Clave de UNITS. Sin unidad = se cuenta por piezas (2 huevos). */
    unit?: string;
    /** En singular: "huevo grande", "harina de trigo". */
    item: string;
    /** Plural del item cuando se cuenta por piezas: "huevos grandes". */
    plural?: string;
    /** Texto fijo al final, no se escala: "derretida", "para servir". */
    note?: string;
    /** Medida equivalente, que también se escala: 386 g de leche (1½ tazas). */
    alt?: { qty: number; unit: string };
}

/** Lo que se cuenta con las raciones: "4 raciones", "15 galletas", "1 vaso". */
export interface ServingsUnit {
    one: string;
    other: string;
}

/** Metadatos de una receta (index.json). El markdown se pide aparte al abrirla. */
export interface Recipe {
    id: string;
    title: string;
    /** Una o dos frases: tarjetas, búsqueda y entradilla del detalle. */
    summary: string;
    category: RecipeCategory;
    /** Sin foto todavía: se pinta un hueco de "Foto pendiente". */
    image?: string;
    ingredients: Ingredient[];
    tags: string[];
    related: string[];
    /** Preparación activa: picar, mezclar, batir. */
    prepTimeMinutes: number;
    /** Fuego u horno. 0 si la receta no cocina nada. */
    cookTimeMinutes: number;
    /** Tiempo pasivo: reposo de masa, levado, marinado, enfriado. Opcional. */
    restTimeMinutes?: number;
    servings: number;
    servingsUnit?: ServingsUnit;
    createdAt: string;
    updatedAt: string;
    sources: string[];
}

export type RecipeTimes = Pick<Recipe, 'prepTimeMinutes' | 'cookTimeMinutes' | 'restTimeMinutes'>;

/** Suma de todos los tramos. No se guarda en los datos: se calcula siempre. */
export function totalTimeMinutes(r: RecipeTimes): number {
    return r.prepTimeMinutes + r.cookTimeMinutes + (r.restTimeMinutes ?? 0);
}

/** 44 → "44 min", 60 → "1 h", 80 → "1 h 20 min". */
export function formatMinutes(minutes: number): string {
    const { number, unit } = minutesParts(minutes);
    return `${number} ${unit}`;
}

/** Cifra y unidad por separado, para pintar la cifra en grande: 80 → { "1 h 20", "min" }. */
export function minutesParts(minutes: number): { number: string; unit: string } {
    if (minutes < 60) return { number: String(minutes), unit: 'min' };
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    return m === 0 ? { number: String(h), unit: 'h' } : { number: `${h} h ${m}`, unit: 'min' };
}

export interface TimePart {
    label: string;
    minutes: number;
}

/** Tramos con minutos > 0, en orden. Preparación siempre aparece. */
export function recipeTimeParts(r: RecipeTimes): TimePart[] {
    const parts: TimePart[] = [{ label: 'Preparación', minutes: r.prepTimeMinutes }];
    if (r.cookTimeMinutes > 0) parts.push({ label: 'Cocción', minutes: r.cookTimeMinutes });
    if (r.restTimeMinutes && r.restTimeMinutes > 0) parts.push({ label: 'Reposo', minutes: r.restTimeMinutes });
    return parts;
}

// ── Raciones ────────────────────────────────────────────────────────────

const DEFAULT_SERVINGS_UNIT: ServingsUnit = { one: 'ración', other: 'raciones' };

export function servingsLabel(r: Pick<Recipe, 'servingsUnit'>, count: number): string {
    const unit = r.servingsUnit ?? DEFAULT_SERVINGS_UNIT;
    // Hasta una unidad, singular: "½ ración", "1 vaso"
    return count <= 1 ? unit.one : unit.other;
}

// ── Unidades y cantidades ───────────────────────────────────────────────

/**
 * Unidades admitidas. Las claves deben coincidir con las de
 * scripts/build-recipes.mjs, que rechaza cualquier otra al generar.
 * metric: se muestran abreviadas, sin plural y con decimales;
 * el resto se redondea a cuartos (½ taza, 1¼ cucharadas).
 */
const UNITS: Record<string, { one: string; other: string; metric?: boolean; decimals?: number }> = {
    g: { one: 'g', other: 'g', metric: true },
    kg: { one: 'kg', other: 'kg', metric: true, decimals: 2 },
    ml: { one: 'ml', other: 'ml', metric: true },
    l: { one: 'l', other: 'l', metric: true, decimals: 2 },
    cucharada: { one: 'cucharada', other: 'cucharadas' },
    cucharadita: { one: 'cucharadita', other: 'cucharaditas' },
    taza: { one: 'taza', other: 'tazas' },
    vaso: { one: 'vaso', other: 'vasos' },
    pizca: { one: 'pizca', other: 'pizcas' },
    chorrito: { one: 'chorrito', other: 'chorritos' },
    puñado: { one: 'puñado', other: 'puñados' },
    diente: { one: 'diente', other: 'dientes' },
    rebanada: { one: 'rebanada', other: 'rebanadas' },
    lata: { one: 'lata', other: 'latas' },
    sobre: { one: 'sobre', other: 'sobres' },
};

const FRACTIONS: Record<number, string> = { 0.25: '¼', 0.5: '½', 0.75: '¾' };

/** 1.5 → "1½", 0.25 → "¼", 3 → "3". Redondea al cuarto más cercano (mínimo ¼). */
function formatQuarters(value: number): string {
    const quarters = Math.max(1, Math.round(value * 4));
    const whole = Math.floor(quarters / 4);
    const fraction = FRACTIONS[(quarters % 4) / 4] ?? '';
    return (whole > 0 ? String(whole) : '') + fraction;
}

/**
 * 386 g → "386", 2,5 g → "2,5", 1,25 kg → "1,25". Por debajo de 10 se deja
 * un decimal (0,5 g de bicarbonato importa); nunca redondea a 0.
 */
function formatMetric(value: number, decimals: number): string {
    const digits = value >= 10 ? decimals : Math.max(decimals, 1);
    let rounded = Number(value.toFixed(digits));
    if (rounded === 0) rounded = Number(value.toPrecision(1));
    return rounded.toLocaleString('es-ES', { maximumFractionDigits: 3 });
}

/** Cantidad y unidad por separado, para pintar la cifra con más peso. */
export interface Amount {
    /** "386", "1½", "0,5". */
    number: string;
    /** "g", "tazas", "pizca"; vacío si se cuenta por piezas. */
    unit: string;
}

export function splitAmount(qty: number, unit?: string): Amount {
    const def = unit ? UNITS[unit] : undefined;
    if (def?.metric) return { number: formatMetric(qty, def.decimals ?? 0), unit: def.one };

    const number = formatQuarters(qty);
    if (!unit) return { number, unit: '' };
    // Más de una unidad entera va en plural: "½ taza", "1 taza", "1½ tazas"
    const label = def ? (qty > 1 ? def.other : def.one) : unit;
    return { number, unit: label };
}

/** Cantidad + unidad: "386 g", "1½ tazas", "2" (sin unidad). */
export function formatAmount(qty: number, unit?: string): string {
    const { number, unit: label } = splitAmount(qty, unit);
    return label ? `${number} ${label}` : number;
}

export interface IngredientLine {
    /** null si el ingrediente no lleva cantidad ("al gusto", "para servir"). */
    amount: Amount | null;
    /** "leche entera", "huevos grandes", "Sirope de arce". */
    name: string;
    /** Equivalencia y nota, en el orden en que se leen: ["1½ tazas", "derretida"]. */
    extras: string[];
}

function scaledName(ing: Ingredient, qty: number): string {
    return ing.plural && Math.round(qty * 4) > 4 ? ing.plural : ing.item;
}

/**
 * Un ingrediente listo para pintar en columna (cantidad | nombre), escalado
 * por factor (raciones elegidas / base). En columna no lleva "de": la cifra
 * ya está separada del nombre.
 */
export function formatIngredient(ing: Ingredient, factor = 1): IngredientLine {
    const extras: string[] = [];
    if (ing.alt) extras.push(formatAmount(ing.alt.qty * factor, ing.alt.unit));
    if (ing.note) extras.push(ing.note);

    if (ing.qty == null) {
        return { amount: null, name: ing.item.charAt(0).toUpperCase() + ing.item.slice(1), extras };
    }
    const qty = ing.qty * factor;
    return { amount: splitAmount(qty, ing.unit), name: scaledName(ing, qty), extras };
}

/** El ingrediente como frase: "60 g de copos de avena", "2 huevos", "sal". */
export function ingredientPhrase(ing: Ingredient): string {
    if (ing.qty == null) return ing.item;
    const amount = formatAmount(ing.qty, ing.unit);
    return ing.unit ? `${amount} de ${ing.item}` : `${amount} ${scaledName(ing, ing.qty)}`;
}

// ── Búsqueda ────────────────────────────────────────────────────────────

/** Minúsculas y sin tildes: "Plátano" y "platano" son lo mismo. */
export function normalizeText(text: string): string {
    return text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
}

/** Título, resumen, tags e ingredientes. query ya normalizada con normalizeText. */
export function recipeMatches(r: Recipe, query: string): boolean {
    if (!query) return true;
    return [r.title, r.summary, ...r.tags, ...r.ingredients.map(i => i.item)]
        .some(text => normalizeText(text).includes(query));
}

/** Primer ingrediente que coincide con la búsqueda, para explicar por qué sale la receta. */
export function matchingIngredient(r: Recipe, query: string): Ingredient | undefined {
    if (!query) return undefined;
    return r.ingredients.find(i => normalizeText(i.item).includes(query));
}

export interface TextPart {
    text: string;
    match: boolean;
}

/**
 * Parte el texto en trozos para resaltar donde aparece la búsqueda, sin
 * distinguir tildes ni mayúsculas: "platano" resalta "Plátano" tal cual se
 * escribió. query ya normalizada con normalizeText.
 */
export function highlightParts(text: string, query: string): TextPart[] {
    if (!query) return [{ text, match: false }];
    // Texto normalizado carácter a carácter, recordando de qué posición viene cada uno
    let normalized = '';
    const origin: number[] = [];
    [...text].forEach((ch, i) => {
        const n = ch.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
        for (const c of n) { normalized += c; origin.push(i); }
    });
    const chars = [...text];
    const parts: TextPart[] = [];
    let from = 0;
    let at = normalized.indexOf(query);
    while (at !== -1) {
        const start = origin[at];
        const end = origin[at + query.length - 1] + 1;
        if (start > from) parts.push({ text: chars.slice(from, start).join(''), match: false });
        parts.push({ text: chars.slice(start, end).join(''), match: true });
        from = end;
        at = normalized.indexOf(query, at + query.length);
    }
    if (from < chars.length) parts.push({ text: chars.slice(from).join(''), match: false });
    return parts;
}
