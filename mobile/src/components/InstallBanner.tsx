import { useEffect, useState } from 'react';
import { Animated, Image, Pressable, StyleSheet, View } from 'react-native';
import { Share, X } from 'lucide-react-native';
import { Button, Text } from '@/components/ui';
import {
  descartadoHacePoco,
  instalar,
  recordarDescarte,
  useModoInstalacion,
} from '@/utils/pwa';
import { colors, fonts, fontSizes, radii, sizes, spacing } from '@/theme';

/** Cuánto esperar antes de ofrecerlo: primero que la persona vea la app. */
const DEMORA_MS = 3500;

/**
 * Invitación a instalar la versión web como app, para quien entra desde el
 * navegador del celular.
 *
 * Es una tarjeta flotante y no un modal: no tapa la pantalla ni corta lo que
 * se está haciendo, aparece unos segundos después de entrar y se cierra con
 * "Ahora no" (no vuelve a aparecer por dos semanas). En Android abre el diálogo
 * de instalación del navegador; en iPhone explica el paso a mano, porque Safari
 * no permite instalar desde la página.
 *
 * Va como hija directa de `Screen` y ANTES de las hojas inferiores, para que si
 * se abre una hoja quede por encima de la tarjeta y no al revés.
 */
export function InstallBanner() {
  const modo = useModoInstalacion();
  const [visible, setVisible] = useState(false);
  const [opacidad] = useState(() => new Animated.Value(0));
  const disponible = modo === 'prompt' || modo === 'ios';

  useEffect(() => {
    if (!disponible || descartadoHacePoco()) return;
    const id = setTimeout(() => setVisible(true), DEMORA_MS);
    return () => clearTimeout(id);
  }, [disponible]);

  useEffect(() => {
    Animated.timing(opacidad, {
      toValue: visible ? 1 : 0,
      duration: 250,
      useNativeDriver: false,
    }).start();
  }, [visible, opacidad]);

  if (!disponible || !visible) return null;

  const cerrar = () => {
    recordarDescarte();
    setVisible(false);
  };

  const onInstalar = async () => {
    // Directo desde el toque: si se demora, el navegador rechaza el pedido.
    const ok = await instalar();
    if (ok) setVisible(false);
  };

  return (
    <Animated.View
      style={[styles.tarjeta, { opacity: opacidad }]}
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Cerrar"
        onPress={cerrar}
        hitSlop={12}
        style={styles.cerrar}
      >
        <X size={sizes.iconSm} color={colors.textSoft} />
      </Pressable>

      <View style={styles.fila}>
        <Image source={{ uri: '/icon-192.png' }} style={styles.icono} accessibilityIgnoresInvertColors />
        <View style={styles.textos}>
          <Text style={styles.titulo}>Instalá Vesta en tu celular</Text>
          <Text style={styles.bajada}>
            Se abre desde tu pantalla de inicio, como una app, sin la barra del navegador.
          </Text>
        </View>
      </View>

      {modo === 'ios' ? <PasosIOS /> : null}

      <View style={styles.acciones}>
        <Button title="Ahora no" variant="ghost" onPress={cerrar} style={styles.boton} />
        {modo === 'prompt' ? (
          <Button title="Instalar" onPress={() => void onInstalar()} style={styles.boton} />
        ) : null}
      </View>
    </Animated.View>
  );
}

/** En iPhone no se puede instalar desde la página: se explica el paso a mano. */
export function PasosIOS() {
  return (
    <View style={styles.pasos}>
      <View style={styles.paso}>
        <Text style={styles.pasoNumero}>1</Text>
        <Text style={styles.pasoTexto}>
          Tocá <Share size={14} color={colors.brand} /> <Text style={styles.negrita}>Compartir</Text>{' '}
          en la barra del navegador.
        </Text>
      </View>
      <View style={styles.paso}>
        <Text style={styles.pasoNumero}>2</Text>
        <Text style={styles.pasoTexto}>
          Elegí <Text style={styles.negrita}>«Agregar a inicio»</Text> y confirmá.
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  tarjeta: {
    position: 'absolute',
    left: spacing.xl,
    right: spacing.xl,
    bottom: spacing.xl,
    zIndex: 20,
    gap: spacing.xl,
    padding: spacing['3xl'],
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.illustration,
    boxShadow: '0px 10px 24px rgba(17, 24, 39, 0.14)',
  },
  cerrar: {
    position: 'absolute',
    top: spacing.xl,
    right: spacing.xl,
    zIndex: 1,
  },
  fila: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xl,
    paddingRight: spacing['4xl'],
  },
  icono: {
    width: 48,
    height: 48,
    borderRadius: radii.xl,
  },
  textos: {
    flex: 1,
    gap: spacing.xxs,
  },
  titulo: {
    fontFamily: fonts.headingBold,
    fontSize: fontSizes.md,
    color: colors.text,
  },
  bajada: {
    fontFamily: fonts.bodyRegular,
    fontSize: fontSizes.badge,
    lineHeight: fontSizes.badge * 1.4,
    color: colors.textMuted,
  },
  acciones: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  boton: {
    flex: 1,
    width: 'auto',
    height: 44,
  },
  pasos: {
    gap: spacing.md,
    padding: spacing.xl,
    backgroundColor: colors.brandSoft,
    borderRadius: radii.xl,
  },
  paso: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  pasoNumero: {
    width: 20,
    height: 20,
    lineHeight: 20,
    borderRadius: 10,
    textAlign: 'center',
    overflow: 'hidden',
    backgroundColor: colors.brand,
    color: colors.textOnBrand,
    fontFamily: fonts.bodyBold,
    fontSize: fontSizes.tab,
  },
  pasoTexto: {
    flex: 1,
    fontFamily: fonts.bodyRegular,
    fontSize: fontSizes.chip,
    color: colors.text,
  },
  negrita: {
    fontFamily: fonts.bodySemibold,
  },
});
