import * as ImageManipulator from 'expo-image-manipulator';
import type { ImagePickerAsset } from 'expo-image-picker';

/** Una foto del recibo, ya lista para mandar. */
export interface FotoRecibo {
  uri: string;
  nombre: string;
  /** Peso legible, para mostrar en la lista ("340 KB"). */
  peso: string;
  /** Data URL `data:image/jpeg;base64,...` que espera el backend. */
  base64: string;
}

/**
 * Ancho máximo al que se achica la foto antes de mandarla.
 *
 * Gemini reescala las imágenes de todas formas, así que mandar una foto de 12 MP
 * solo gasta datos del celular y hace más lenta la subida. 1600px alcanza de
 * sobra para que se lea el texto de un ticket.
 */
const ANCHO_MAX = 1600;

/** Calidad JPEG: por debajo de 0.6 el texto chico del ticket se empasta. */
const CALIDAD = 0.7;

function pesoLegible(base64: string): string {
  // base64 son 4 caracteres por cada 3 bytes.
  const bytes = (base64.length * 3) / 4;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/**
 * Achica y comprime una foto elegida, y la devuelve en base64.
 *
 * Solo reduce: si la foto ya es más angosta que `ANCHO_MAX` se deja como está
 * para no agrandarla (agrandar no suma información y pesa más).
 */
export async function comprimirParaIA(asset: ImagePickerAsset): Promise<FotoRecibo> {
  const contexto = ImageManipulator.ImageManipulator.manipulate(asset.uri);

  if (asset.width && asset.width > ANCHO_MAX) {
    contexto.resize({ width: ANCHO_MAX });
  }

  const imagen = await contexto.renderAsync();
  const resultado = await imagen.saveAsync({
    compress: CALIDAD,
    format: ImageManipulator.SaveFormat.JPEG,
    base64: true,
  });

  const base64 = resultado.base64 ?? '';

  return {
    uri: resultado.uri,
    nombre: asset.fileName ?? `recibo_${Date.now()}.jpg`,
    peso: pesoLegible(base64),
    base64: `data:image/jpeg;base64,${base64}`,
  };
}
