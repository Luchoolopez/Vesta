import { describe, it, expect } from 'vitest';
import {
  buscarEnDespensa,
  claveIngrediente,
  convertirAUnidadDeStock,
  esBasico,
  estaEnDespensa,
} from '../ingredientes.js';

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

describe('convertirAUnidadDeStock', () => {
  it('convierte entre unidades compatibles', () => {
    expect(convertirAUnidadDeStock(200, 'g', 'kg')).toBe(0.2);
    expect(convertirAUnidadDeStock(250, 'ml', 'litro')).toBe(0.25);
    expect(convertirAUnidadDeStock(6, 'unidad', 'docena')).toBe(0.5);
    expect(convertirAUnidadDeStock(2, 'unidad', 'unidad')).toBe(2);
  });

  it('no adivina cuando no se puede saber', () => {
    expect(convertirAUnidadDeStock(60, 'g', 'paquete')).toBeNull();
    expect(convertirAUnidadDeStock(1, 'cda', 'botella')).toBeNull();
    expect(convertirAUnidadDeStock(1, 'unidad', 'kg')).toBeNull();
  });
});

describe('buscarEnDespensa', () => {
  it('prefiere el mismo ingrediente antes que uno que lo contiene', () => {
    const productos = [{ nombre: 'Dulce de leche' }, { nombre: 'Leche' }];
    expect(buscarEnDespensa('Leche', productos)?.nombre).toBe('Leche');
    expect(buscarEnDespensa('Pechuga de pollo', [{ nombre: 'Pollo' }])?.nombre).toBe('Pollo');
    expect(buscarEnDespensa('Albahaca', productos)).toBeUndefined();
  });
});
