import { ScrollViewStyleReset } from 'expo-router/html';
import { type PropsWithChildren } from 'react';

/**
 * Documento raíz del build web. Expo Router usa este archivo tal cual para
 * armar el `<html>` en vez del shell mínimo por defecto — es el único lugar
 * donde se puede agregar el manifest y los meta tags de instalación (PWA).
 */
export default function Root({ children }: PropsWithChildren) {
  return (
    <html lang="es">
      <head>
        <meta charSet="utf-8" />
        <meta httpEquiv="X-UA-Compatible" content="IE=edge" />
        <meta name="viewport" content="width=device-width, initial-scale=1, shrink-to-fit=no" />
        <meta name="description" content="Organizá la alacena y la lista de compras de tu hogar." />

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
      </head>
      <body>{children}</body>
    </html>
  );
}
