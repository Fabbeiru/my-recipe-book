export type RecipeCategory = 'desayuno' | 'entrante' | 'principal' | 'postre' | 'bebida' | 'salsa';

export interface Recipe {
    id: string;
    title: string;
    category: RecipeCategory;
    image: string;
    content: string;
    tags: string[];
    related: string[];
    /** Preparación activa: picar, mezclar, batir. */
    prepTimeMinutes: number;
    /** Fuego u horno. 0 si la receta no cocina nada. */
    cookTimeMinutes: number;
    /** Tiempo pasivo: reposo de masa, levado, marinado, enfriado. Opcional. */
    restTimeMinutes?: number;
    servings: number;
    createdAt: string;
    updatedAt: string;
    sources: string[];
}

export type RecipeTimes = Pick<Recipe, 'prepTimeMinutes' | 'cookTimeMinutes' | 'restTimeMinutes'>;

/** Suma de todos los tramos. No se guarda en el JSON: se calcula siempre. */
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
