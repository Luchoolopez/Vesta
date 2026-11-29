import { describe, it, expect } from 'vitest';
import { claveIngrediente, esBasico, estaEnDespensa } from '../ingredientes.js';

describe('estaEnDespensa', () => {
  it('matchea por palabras en ambos sentidos', () => {
    expect(estaEnDespensa('Tomate', ['Tomate triturado'])).toBe(true);
    expect(estaEnDespensa('Pechuga de pollo', ['Pollo'])).toBe(true);
  });

  it('tolera plurales y tildes', () => {
    expect(estaEnDespensa('Tomates', ['Tomate triturado'])).toBe(true);
    expect(estaEnDespensa('Huevos', ['Huevo'])).toBe(true);
    expect(estaEnDespensa('limones', ['Limón'])).toBe(true);
  });

  it('no matchea pedazos de palabra', () => {
    // Con substring "té" aparecía dentro de "tomate".
    expect(estaEnDespensa('Tomate', ['Té'])).toBe(false);
    expect(estaEnDespensa('Albahaca', ['Fideos', 'Tomate'])).toBe(false);
  });
});

describe('claveIngrediente', () => {
  it('agrupa singular y plural', () => {
    expect(claveIngrediente('Huevo')).toBe(claveIngrediente('Huevos'));
    expect(claveIngrediente('Tomate')).toBe(claveIngrediente('tomates'));
    expect(claveIngrediente('Limón')).toBe(claveIngrediente('Limones'));
  });

  it('distingue ingredientes distintos', () => {
    expect(claveIngrediente('Arroz')).not.toBe(claveIngrediente('Arroz integral'));
  });
});

describe('esBasico', () => {
  it('reconoce sal, agua y pimienta', () => {
    expect(esBasico('Sal')).toBe(true);
    expect(esBasico('Pimienta negra')).toBe(true);
    expect(esBasico('Salmón')).toBe(false);
  });
});
