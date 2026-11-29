import { useState } from 'react';
import { Linking, Pressable, ScrollView, StatusBar, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import { Camera, ChevronLeft, Image as ImageIcon, Trash2 } from 'lucide-react-native';
import { Button, Text } from '@/components/ui';
import { useScanReceipt } from '@/hooks/useReceipt';
import { comprimirParaIA, type FotoRecibo } from '@/utils/imagen';
import { ApiError } from '@/api/client';
import { MAX_FOTOS_RECIBO } from '@/api/receipt.api';
import { colors, fonts, fontSizes, radii, sizes, spacing } from '@/theme';

/** Colores propios de esta pantalla: es la única con fondo oscuro. */
const oscuro = {
  fondo: '#111827',
  superficie: 'rgba(255,255,255,0.04)',
  borde: 'rgba(255,255,255,0.15)',
  iconoFondo: 'rgba(255,255,255,0.1)',
};

export default function SubirRecibo() {
  const insets = useSafeAreaInsets();
  const scan = useScanReceipt();

  const [fotos, setFotos] = useState<FotoRecibo[]>([]);
  const [error, setError] = useState<string | null>(null);
  /** El permiso quedó en "no volver a preguntar": solo se arregla desde ajustes. */
  const [permisoBloqueado, setPermisoBloqueado] = useState(false);

  /**
   * Pide el permiso que corresponda antes de abrir la cámara o la galería.
   *
   * `launchCameraAsync` NO pide permisos por su cuenta: si no se piden antes,
   * tira "Missing camera or camera roll permission" como promesa rechazada.
   */
  const tienePermiso = async (origen: 'camara' | 'galeria') => {
    const { granted, canAskAgain } =
      origen === 'camara'
        ? await ImagePicker.requestCameraPermissionsAsync()
        : await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (granted) {
      setPermisoBloqueado(false);
      return true;
    }

    const que = origen === 'camara' ? 'la cámara' : 'tus fotos';
    setPermisoBloqueado(!canAskAgain);
    setError(
      canAskAgain
        ? `Necesitamos permiso para usar ${que}.`
        : `El permiso para usar ${que} está bloqueado. Activalo desde los ajustes del teléfono.`,
    );
    return false;
  };

  const agregar = async (origen: 'camara' | 'galeria') => {
    setError(null);

    if (fotos.length >= MAX_FOTOS_RECIBO) {
      setError(`Podés subir hasta ${MAX_FOTOS_RECIBO} fotos por recibo`);
      return;
    }

    if (!(await tienePermiso(origen))) return;

    const opciones: ImagePicker.ImagePickerOptions = {
      mediaTypes: ['images'],
      quality: 1,
    };

    try {
      const resultado =
        origen === 'camara'
          ? await ImagePicker.launchCameraAsync(opciones)
          : await ImagePicker.launchImageLibraryAsync({
              ...opciones,
              allowsMultipleSelection: true,
              selectionLimit: MAX_FOTOS_RECIBO - fotos.length,
            });

      if (resultado.canceled) return;

      const nuevas = await Promise.all(resultado.assets.map(comprimirParaIA));
      setFotos((actuales) => [...actuales, ...nuevas].slice(0, MAX_FOTOS_RECIBO));
    } catch {
      // Nada de esto puede quedar como promesa rechazada suelta: en Expo Go
      // aparece como pantalla roja en vez de un error entendible.
      setError('No pudimos abrir esa foto, probá de nuevo');
    }
  };

  const quitar = (indice: number) => {
    setError(null);
    setFotos((actuales) => actuales.filter((_, i) => i !== indice));
  };

  const analizar = async () => {
    setError(null);
    try {
      const { items } = await scan.mutateAsync(fotos.map((f) => f.base64));

      if (items.length === 0) {
        setError('No pudimos leer productos en esa foto. Probá con mejor luz o más cerca.');
        return;
      }
      router.push('/recibo-confirmar');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No pudimos analizar el recibo');
    }
  };

  return (
    <View style={[styles.pantalla, { paddingTop: insets.top }]}>
      <StatusBar barStyle="light-content" />

      <View style={styles.header}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Volver"
          hitSlop={8}
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/alacena'))}
          style={({ pressed }) => [styles.backBox, pressed && styles.pressed]}
        >
          <ChevronLeft size={sizes.iconSm} color={colors.surface} />
        </Pressable>

        <Text style={styles.titulo}>Subir recibo de compra</Text>
      </View>

      <View style={styles.uploadArea}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Tomar foto del recibo"
          onPress={() => void agregar('camara')}
          style={({ pressed }) => [styles.dropzone, pressed && styles.pressed]}
        >
          <View style={styles.dropzoneIcono}>
            <Camera size={sizes.iconXl} color={colors.surface} />
          </View>

          <Text style={styles.dropzoneTitulo}>Tomá una foto o subí tu recibo</Text>
          <Text style={styles.dropzoneAyuda}>
            Asegurate de que el texto sea legible y el recibo esté bien iluminado.
          </Text>
        </Pressable>

        <View style={styles.acciones}>
          <Pressable
            accessibilityRole="button"
            onPress={() => void agregar('camara')}
            style={({ pressed }) => [styles.accion, pressed && styles.pressed]}
          >
            <Camera size={sizes.iconMd} color={colors.surface} />
            <Text style={styles.accionTexto}>Tomar foto</Text>
          </Pressable>

          <Pressable
            accessibilityRole="button"
            onPress={() => void agregar('galeria')}
            style={({ pressed }) => [styles.accion, pressed && styles.pressed]}
          >
            <ImageIcon size={sizes.iconMd} color={colors.surface} />
            <Text style={styles.accionTexto}>Subir desde galería</Text>
          </Pressable>
        </View>

        {error && (fotos.length === 0 || permisoBloqueado) ? (
          <View style={styles.errorZona}>
            <Text style={styles.errorOscuro}>{error}</Text>

            {permisoBloqueado ? (
              <Pressable
                accessibilityRole="button"
                onPress={() => void Linking.openSettings()}
                style={({ pressed }) => (pressed ? styles.pressed : null)}
              >
                <Text style={styles.ajustesTexto}>Abrir ajustes</Text>
              </Pressable>
            ) : null}
          </View>
        ) : null}
      </View>

      {fotos.length > 0 ? (
        <View style={[styles.sheet, { paddingBottom: insets.bottom + spacing['4xl'] }]}>
          <View style={styles.manija} />

          <ScrollView contentContainerStyle={styles.sheetContenido}>
            <View style={styles.resumen}>
              <Text style={styles.resumenTitulo}>
                {fotos.length === 1 ? 'Archivo cargado' : `${fotos.length} archivos cargados`}
              </Text>
              <Text style={styles.resumenAyuda}>
                Cuando estés listo, la IA analizará el recibo y detectará los productos
                automáticamente.
              </Text>
            </View>

            {fotos.map((foto, i) => (
              <View key={foto.uri} style={styles.preview}>
                <View style={styles.previewIzquierda}>
                  <View style={styles.thumb}>
                    <ImageIcon size={sizes.iconMd} color={colors.textSoft} />
                  </View>

                  <View style={styles.previewMeta}>
                    <Text style={styles.previewNombre}>{foto.nombre}</Text>
                    <Text style={styles.previewPeso}>{foto.peso}</Text>
                  </View>
                </View>

                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Quitar ${foto.nombre}`}
                  hitSlop={8}
                  onPress={() => quitar(i)}
                  style={({ pressed }) => (pressed ? styles.pressed : null)}
                >
                  <Trash2 size={sizes.iconMd} color={colors.textSoft} />
                </Pressable>
              </View>
            ))}

            {error ? (
              <Text variant="caption" color={colors.danger} style={styles.centrado}>
                {error}
              </Text>
            ) : null}

            <Button
              title={scan.isPending ? 'Leyendo el recibo…' : 'Analizar recibo con IA'}
              loading={scan.isPending}
              onPress={() => void analizar()}
            />
          </ScrollView>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  pantalla: {
    flex: 1,
    backgroundColor: oscuro.fondo,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xl,
    paddingHorizontal: spacing.screen,
    paddingVertical: spacing.xl,
  },
  backBox: {
    width: sizes.headerButton,
    height: sizes.headerButton,
    borderRadius: radii.pill,
    backgroundColor: 'rgba(255,255,255,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  titulo: {
    fontFamily: fonts.headingBold,
    fontSize: fontSizes.xl,
    color: colors.surface,
  },
  uploadArea: {
    paddingHorizontal: spacing.screen,
    paddingTop: spacing['5xl'],
    gap: spacing.xl,
  },
  dropzone: {
    height: 220,
    borderRadius: radii.illustrationLg,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: oscuro.borde,
    backgroundColor: oscuro.superficie,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xl,
    paddingHorizontal: spacing['4xl'],
  },
  dropzoneIcono: {
    width: sizes.fab,
    height: sizes.fab,
    borderRadius: radii.fab,
    backgroundColor: oscuro.iconoFondo,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dropzoneTitulo: {
    fontFamily: fonts.headingBold,
    fontSize: fontSizes.md,
    color: colors.surface,
  },
  dropzoneAyuda: {
    fontFamily: fonts.bodyRegular,
    fontSize: fontSizes.chip,
    lineHeight: fontSizes.chip * 1.4,
    color: colors.surface,
    opacity: 0.8,
    textAlign: 'center',
  },
  acciones: {
    flexDirection: 'row',
    gap: spacing.xl,
  },
  accion: {
    flex: 1,
    height: sizes.input,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
    borderRadius: radii.input,
    borderWidth: 1,
    borderColor: oscuro.borde,
    backgroundColor: oscuro.superficie,
  },
  accionTexto: {
    fontFamily: fonts.bodySemibold,
    fontSize: fontSizes.sm,
    color: colors.surface,
  },
  errorZona: {
    alignItems: 'center',
    gap: spacing.md,
  },
  errorOscuro: {
    fontFamily: fonts.bodyRegular,
    fontSize: fontSizes.chip,
    lineHeight: fontSizes.chip * 1.4,
    color: '#fca5a5',
    textAlign: 'center',
  },
  ajustesTexto: {
    fontFamily: fonts.bodySemibold,
    fontSize: fontSizes.sm,
    color: colors.surface,
    textDecorationLine: 'underline',
  },
  sheet: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    maxHeight: '58%',
    backgroundColor: colors.surface,
    borderTopLeftRadius: radii.illustrationLg,
    borderTopRightRadius: radii.illustrationLg,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  manija: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.border,
    marginTop: spacing.xl,
    marginBottom: spacing.xs,
  },
  sheetContenido: {
    padding: spacing.screen,
    gap: spacing['3xl'],
  },
  resumen: {
    gap: spacing.md,
  },
  resumenTitulo: {
    fontFamily: fonts.headingBold,
    fontSize: fontSizes.lg,
    color: colors.text,
  },
  resumenAyuda: {
    fontFamily: fonts.bodyRegular,
    fontSize: fontSizes.chip,
    lineHeight: fontSizes.chip * 1.4,
    color: colors.textSoft,
  },
  preview: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.bg,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.xl,
    padding: spacing.xl,
  },
  previewIzquierda: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.lg,
    flex: 1,
  },
  thumb: {
    width: sizes.avatar,
    height: sizes.avatar,
    borderRadius: radii.lg,
    backgroundColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  previewMeta: {
    gap: spacing.xxs,
    flex: 1,
  },
  previewNombre: {
    fontFamily: fonts.bodySemibold,
    fontSize: fontSizes.chip,
    color: colors.text,
  },
  previewPeso: {
    fontFamily: fonts.bodyRegular,
    fontSize: fontSizes.badge,
    color: colors.textSoft,
  },
  centrado: {
    textAlign: 'center',
  },
  pressed: {
    opacity: 0.6,
  },
});
