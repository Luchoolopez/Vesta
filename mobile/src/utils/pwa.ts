import { useSyncExternalStore } from 'react';
import { Platform } from 'react-native';

/**
 * Instalación de la versión web como app ("Agregar a inicio").
 *
 * La app se distribuye por la web (sin Play Store ni App Store), así que
 * instalarla es lo que le da ícono propio y pantalla completa.
 *
 * - **Chrome / Edge (Android)**: disparan `beforeinstallprompt` una sola vez y
 *   muy temprano, antes de que se monte cualquier pantalla. Por eso se escucha
 *   acá, al importar el módulo, y se guarda el evento para usarlo cuando la
 *   persona toque "Instalar". Si el navegador ya trae `navigator.install()` (Web
 *   Install API), se prefiere ese.
 * - **iPhone / iPad**: no hay API para instalar. Lo único posible es explicar el
 *   paso a mano (Compartir → Agregar a inicio).
 * - Ya instalada (abierta desde el ícono) no se ofrece nada.
 */

interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

type NavigatorConInstall = Navigator & {
  install?: () => Promise<void>;
  /** Safari de iOS: true si se abrió desde el ícono de la pantalla de inicio. */
  standalone?: boolean;
};

export type ModoInstalacion =
  /** Se puede abrir el diálogo de instalación del navegador. */
  | 'prompt'
  /** iOS: hay que explicar el paso a mano. */
  | 'ios'
  /** Ya está instalada, o se abrió desde el ícono. */
  | 'instalada'
  /** App nativa, escritorio, o un navegador que no permite instalar. */
  | 'no-disponible';

const esWeb = Platform.OS === 'web' && typeof window !== 'undefined';

let eventoGuardado: BeforeInstallPromptEvent | null = null;
let instaladaRecien = false;
const oyentes = new Set<() => void>();
const avisar = () => oyentes.forEach((o) => o());

if (esWeb) {
  window.addEventListener('beforeinstallprompt', (e) => {
    // Sin esto Chrome muestra su propia barrita en un momento que no elegimos.
    e.preventDefault();
    eventoGuardado = e as BeforeInstallPromptEvent;
    avisar();
  });
  window.addEventListener('appinstalled', () => {
    eventoGuardado = null;
    instaladaRecien = true;
    avisar();
  });
}

function nav(): NavigatorConInstall | null {
  return esWeb ? (window.navigator as NavigatorConInstall) : null;
}

function abiertaComoApp(): boolean {
  if (!esWeb) return false;
  return window.matchMedia('(display-mode: standalone)').matches || nav()?.standalone === true;
}

function esIOS(): boolean {
  const n = nav();
  if (!n) return false;
  // iPadOS se presenta como Mac de escritorio: se distingue por tener táctil.
  return /iPhone|iPad|iPod/.test(n.userAgent) || (/Macintosh/.test(n.userAgent) && n.maxTouchPoints > 1);
}

/** Solo en celulares/tablets: en la compu el aviso no tiene sentido. */
export function esCelular(): boolean {
  if (!esWeb) return false;
  return window.matchMedia('(pointer: coarse)').matches && window.innerWidth < 1024;
}

function calcularModo(): ModoInstalacion {
  if (!esWeb || !esCelular()) return 'no-disponible';
  if (instaladaRecien || abiertaComoApp()) return 'instalada';
  if (typeof nav()?.install === 'function' || eventoGuardado) return 'prompt';
  if (esIOS()) return 'ios';
  return 'no-disponible';
}

function suscribir(oyente: () => void) {
  oyentes.add(oyente);
  return () => {
    oyentes.delete(oyente);
  };
}

/** Cómo se puede instalar la app en este navegador (se actualiza solo). */
export function useModoInstalacion(): ModoInstalacion {
  return useSyncExternalStore(suscribir, calcularModo, () => 'no-disponible');
}

/**
 * Abre el diálogo de instalación del navegador. Hay que llamarlo directo desde
 * el toque del botón: si se demora, el navegador lo rechaza por no venir de
 * una acción de la persona.
 *
 * Devuelve true si la instaló (o abrió la ya instalada).
 */
export async function instalar(): Promise<boolean> {
  const n = nav();
  if (typeof n?.install === 'function') {
    try {
      await n.install();
      return true;
    } catch {
      // AbortError = la persona canceló: no es un error para mostrar.
      return false;
    }
  }

  const evento = eventoGuardado;
  if (!evento) return false;
  // El evento sirve una sola vez: se descarta antes de esperar la respuesta.
  eventoGuardado = null;
  avisar();
  await evento.prompt();
  const { outcome } = await evento.userChoice;
  return outcome === 'accepted';
}

// ===== "Ahora no" =====

const CLAVE_DESCARTE = 'vesta.instalarDescartadoEn';
/** Después de "Ahora no", no se vuelve a ofrecer por dos semanas. */
const DIAS_SIN_INSISTIR = 14;

export function descartadoHacePoco(): boolean {
  if (!esWeb) return true;
  try {
    const guardado = Number(window.localStorage.getItem(CLAVE_DESCARTE));
    return Number.isFinite(guardado) && Date.now() - guardado < DIAS_SIN_INSISTIR * 86_400_000;
  } catch {
    // Navegación privada o almacenamiento bloqueado: se muestra igual.
    return false;
  }
}

export function recordarDescarte(): void {
  if (!esWeb) return;
  try {
    window.localStorage.setItem(CLAVE_DESCARTE, String(Date.now()));
  } catch {
    // Sin almacenamiento, el aviso vuelve a aparecer la próxima vez. No pasa nada.
  }
}
