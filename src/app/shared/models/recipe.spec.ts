import {
  Ingredient, Recipe, formatAmount, formatIngredient, normalizeText, recipeMatches, servingsLabel,
} from './recipe';

describe('formatAmount', () => {
  it('métricas: enteros a partir de 10, un decimal por debajo y coma decimal', () => {
    expect(formatAmount(386, 'g')).toBe('386 g');
    expect(formatAmount(772.4, 'g')).toBe('772 g');
    expect(formatAmount(2.5, 'g')).toBe('2,5 g');
    expect(formatAmount(1.25, 'kg')).toBe('1,25 kg');
  });

  it('métricas: nunca redondea a 0', () => {
    expect(formatAmount(0.03, 'g')).toBe('0,03 g');
  });

  it('el resto se redondea a cuartos con fracciones', () => {
    expect(formatAmount(0.5, 'taza')).toBe('½ taza');
    expect(formatAmount(1.5, 'taza')).toBe('1½ tazas');
    expect(formatAmount(0.26, 'cucharadita')).toBe('¼ cucharadita');
    expect(formatAmount(0.1, 'cucharadita')).toBe('¼ cucharadita');
    expect(formatAmount(2.74, 'cucharada')).toBe('2¾ cucharadas');
  });

  it('plural solo a partir de más de una unidad', () => {
    expect(formatAmount(1, 'pizca')).toBe('1 pizca');
    expect(formatAmount(2, 'pizca')).toBe('2 pizcas');
  });

  it('sin unidad solo el número', () => {
    expect(formatAmount(3)).toBe('3');
    expect(formatAmount(1.5)).toBe('1½');
  });
});

describe('formatIngredient', () => {
  const huevo: Ingredient = { qty: 1, item: 'huevo grande', plural: 'huevos grandes' };
  const leche: Ingredient = { qty: 386, unit: 'g', item: 'leche entera', alt: { qty: 1.5, unit: 'taza' } };

  it('cantidad con unidad lleva "de"', () => {
    expect(formatIngredient(leche)).toEqual({ amount: '386 g', name: 'de leche entera', detail: ' (1½ tazas)' });
  });

  it('escala la cantidad y también la equivalencia', () => {
    expect(formatIngredient(leche, 2)).toEqual({ amount: '772 g', name: 'de leche entera', detail: ' (3 tazas)' });
  });

  it('por piezas usa el plural al pasar de una', () => {
    expect(formatIngredient(huevo).name).toBe('huevo grande');
    expect(formatIngredient(huevo, 2)).toMatchObject({ amount: '2', name: 'huevos grandes' });
    expect(formatIngredient(huevo, 0.5)).toMatchObject({ amount: '½', name: 'huevo grande' });
  });

  it('sin cantidad no escala y va en mayúscula', () => {
    const sirope: Ingredient = { item: 'sirope de arce', note: 'para servir' };
    expect(formatIngredient(sirope, 3)).toEqual({ amount: null, name: 'Sirope de arce', detail: ', para servir' });
  });

  it('equivalencia y nota juntas', () => {
    const mantequilla: Ingredient = {
      qty: 21, unit: 'g', item: 'mantequilla', alt: { qty: 2, unit: 'cucharada' }, note: 'y un poco más para servir',
    };
    expect(formatIngredient(mantequilla).detail).toBe(' (2 cucharadas), y un poco más para servir');
  });
});

describe('servingsLabel', () => {
  it('raciones por defecto, en singular o plural', () => {
    expect(servingsLabel({}, 1)).toBe('ración');
    expect(servingsLabel({}, 4)).toBe('raciones');
  });

  it('unidad propia de la receta', () => {
    const galletas = { servingsUnit: { one: 'galleta', other: 'galletas' } };
    expect(servingsLabel(galletas, 1)).toBe('galleta');
    expect(servingsLabel(galletas, 15)).toBe('galletas');
  });
});

describe('recipeMatches', () => {
  const recipe = {
    title: 'Batido de plátano',
    summary: 'Rápido para el desayuno',
    tags: ['saludable'],
    ingredients: [{ qty: 2, unit: 'cucharada', item: 'copos de avena' }],
  } as Recipe;

  it('ignora mayúsculas y tildes', () => {
    expect(recipeMatches(recipe, normalizeText('PLATANO'))).toBe(true);
    expect(recipeMatches(recipe, normalizeText('rapido'))).toBe(true);
  });

  it('busca también en tags e ingredientes', () => {
    expect(recipeMatches(recipe, 'saludable')).toBe(true);
    expect(recipeMatches(recipe, 'avena')).toBe(true);
    expect(recipeMatches(recipe, 'chocolate')).toBe(false);
  });
});
