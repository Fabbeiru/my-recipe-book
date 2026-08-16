export type RecipeCategory = 'desayuno' | 'entrante' | 'principal' | 'postre' | 'bebida' | 'salsa';

export interface Recipe {
    id: string;
    title: string;
    category: RecipeCategory;
    image: string;
    content: string;
    tags: string[];
    related: string[];
    prepTimeMinutes: number;
    servings: number;
    createdAt: string;
    updatedAt: string;
    sources: string[];
}
