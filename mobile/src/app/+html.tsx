import { ScrollViewStyleReset } from 'expo-router/html';
import { type PropsWithChildren } from 'react';

/**
 * Documento raíz del build web. Expo Router usa este archivo tal cual para
 * armar el `<html>` en vez del shell mínimo por defecto — es el único lugar
 * donde se puede agregar el manifest y los meta tags de instalación (PWA).
 */
/**
 * Ajustes para usar la app desde el navegador del celular (sobre todo Android):
 *
 * - `100dvh`: el alto real visible. Con `100%`/`vh` la barra de direcciones del
 *   navegador podía tapar la barra de pestañas de abajo.
 * - `overscroll-behavior: none`: al llegar arriba de una lista y seguir
 *   arrastrando, Chrome recargaba la página entera (pull-to-refresh del
 *   navegador) en vez de solo frenar el scroll.
 * - Sin el destello azul que Android pinta al tocar cualquier botón.
 */
const estilosMoviles = `
html, body { overscroll-behavior: none; -webkit-tap-highlight-color: transparent; }
@supports (height: 100dvh) {
  html, body, #root { height: 100dvh; }
}
`;

export default function Root({ children }: PropsWithChildren) {
  return (
    <html lang="es">
      <head>
        <meta charSet="utf-8" />
        <meta httpEquiv="X-UA-Compatible" content="IE=edge" />
        {/*
          `interactive-widget=resizes-content`: en Chrome de Android el teclado
          por defecto TAPA la página sin achicarla, y como el body no scrollea
          (ver el reset de abajo) no había forma de llegar a un campo que quedaba
          detrás. Así el alto disponible se achica y los ScrollView llegan.
        */}
        <meta
          name="viewport"
          content="width=device-width, initial-scale=1, interactive-widget=resizes-content"
        />
        <meta
          name="description"
          content="Tu plan de comidas semanal, conectado con la despensa y la lista de compras de tu casa."
        />

        <link rel="icon" href="/favicon.ico" />
        <link rel="manifest" href="/manifest.json" />
        <meta name="theme-color" content="#556e5d" />

        {/* Sin esto, "Agregar a pantalla de inicio" en iOS abre Safari con toda
            su barra de navegación en vez de una ventana propia. */}
        <link rel="apple-touch-icon" href="/icon-192.png" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="default" />
        <meta name="apple-mobile-web-app-title" content="Vesta" />
        <meta name="mobile-web-app-capable" content="yes" />

        {/* Reset heredado del shell por defecto: sin esto, ScrollView de
            react-native-web pierde el scroll nativo en el navegador. */}
        <ScrollViewStyleReset />
        <style id="vesta-mobile-web" dangerouslySetInnerHTML={{ __html: estilosMoviles }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
