export type RecipeCategory = 'desayuno' | 'entrante' | 'principal' | 'postre' | 'bebida' | 'salsa';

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
    image: string;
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
    return count === 1 ? unit.one : unit.other;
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

/** Cantidad + unidad: "386 g", "1½ tazas", "2" (sin unidad). */
export function formatAmount(qty: number, unit?: string): string {
    const def = unit ? UNITS[unit] : undefined;
    if (def?.metric) return `${formatMetric(qty, def.decimals ?? 0)} ${def.one}`;

    const number = formatQuarters(qty);
    if (!unit) return number;
    // Más de una unidad entera va en plural: "½ taza", "1 taza", "1½ tazas"
    const label = def ? (qty > 1 ? def.other : def.one) : unit;
    return `${number} ${label}`;
}

export interface IngredientLine {
    /** "386 g", "2", "1 pizca"; null si el ingrediente no lleva cantidad. */
    amount: string | null;
    /** "de leche entera", "huevos", "Sirope de arce". */
    name: string;
    /** Lo que va detrás del nombre: " (1½ tazas), y un poco más para servir". */
    detail: string;
}

/** Un ingrediente listo para pintar, escalado por factor (raciones elegidas / base). */
export function formatIngredient(ing: Ingredient, factor = 1): IngredientLine {
    let amount: string | null = null;
    let name = ing.item;

    if (ing.qty != null) {
        const qty = ing.qty * factor;
        amount = formatAmount(qty, ing.unit);
        if (ing.unit) {
            name = `de ${ing.item}`;
        } else if (ing.plural && Math.round(qty * 4) > 4) {
            name = ing.plural;
        }
    } else {
        name = name.charAt(0).toUpperCase() + name.slice(1);
    }

    const alt = ing.alt ? ` (${formatAmount(ing.alt.qty * factor, ing.alt.unit)})` : '';
    const note = ing.note ? `, ${ing.note}` : '';

    return { amount, name, detail: alt + note };
}

// ── Búsqueda ────────────────────────────────────────────────────────────

/** Minúsculas y sin tildes: "Plátano" y "platano" son lo mismo. */
export function normalizeText(text: string): string {
    return text.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim();
}

/** Título, resumen, tags e ingredientes. query ya normalizada con normalizeText. */
export function recipeMatches(r: Recipe, query: string): boolean {
    if (!query) return true;
    return [r.title, r.summary, ...r.tags, ...r.ingredients.map(i => i.item)]
        .some(text => normalizeText(text).includes(query));
}
