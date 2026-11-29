import { Pressable, StyleSheet, View } from 'react-native';
import type { ReactNode } from 'react';
import { colors, fonts, fontSizes, radii, spacing } from '@/theme';
import { Text } from './Text';

export type ConfirmDialogProps = {
  visible: boolean;
  title: string;
  message: string;
  /** Ícono de la tarjeta (ej. un tacho para borrar). */
  icon?: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  /** Pinta el botón de confirmar en rojo. */
  destructive?: boolean;
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
};

/**
 * Diálogo de confirmación (tarjeta centrada sobre fondo atenuado).
 * Igual que `BottomSheet`, va como hija directa de `Screen`.
 */
export function ConfirmDialog({
  visible,
  title,
  message,
  icon,
  confirmLabel = 'Eliminar',
  cancelLabel = 'Cancelar',
  destructive = false,
  loading = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  if (!visible) return null;

  return (
    // zIndex: por encima de cualquier tarjeta flotante de la pantalla.
    <View style={[StyleSheet.absoluteFill, styles.capa]}>
      <Pressable style={styles.backdrop} onPress={onCancel} accessibilityLabel="Cancelar" />

      <View style={styles.card}>
        <View style={styles.header}>
          {icon ? (
            <View style={[styles.iconBox, destructive && styles.iconBoxDanger]}>{icon}</View>
          ) : null}
          <View style={styles.text}>
            <Text style={styles.title}>{title}</Text>
            <Text style={styles.message}>{message}</Text>
          </View>
        </View>

        <View style={styles.actions}>
          <Pressable
            accessibilityRole="button"
            onPress={onCancel}
            disabled={loading}
            style={({ pressed }) => [styles.btn, styles.cancel, pressed && styles.pressed]}
          >
            <Text style={styles.cancelLabel}>{cancelLabel}</Text>
          </Pressable>

          <Pressable
            accessibilityRole="button"
            onPress={onConfirm}
            disabled={loading}
            style={({ pressed }) => [
              styles.btn,
              destructive ? styles.confirmDanger : styles.confirm,
              loading && styles.disabled,
              pressed && styles.pressed,
            ]}
          >
            <Text style={styles.confirmLabel}>{confirmLabel}</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  capa: {
    zIndex: 30,
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(17, 24, 39, 0.24)',
  },
  card: {
    position: 'absolute',
    left: spacing.screen,
    right: spacing.screen,
    bottom: '18%',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.illustration,
    padding: spacing['4xl'],
    gap: spacing['3xl'],
    boxShadow: '0px 12px 16px rgba(17, 24, 39, 0.15)',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xl,
  },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBoxDanger: {
    backgroundColor: colors.dangerSoft,
  },
  text: {
    flex: 1,
    gap: spacing.xxs,
  },
  title: {
    fontFamily: fonts.bodyBold,
    fontSize: fontSizes.md,
    color: colors.text,
  },
  message: {
    fontFamily: fonts.bodyRegular,
    fontSize: fontSizes.chip,
    color: colors.textMuted,
  },
  actions: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  btn: {
    flex: 1,
    height: 44,
    borderRadius: radii.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancel: {
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1,
    borderColor: colors.border,
  },
  confirm: {
    backgroundColor: colors.brand,
  },
  confirmDanger: {
    backgroundColor: colors.danger,
  },
  disabled: {
    opacity: 0.6,
  },
  pressed: {
    opacity: 0.8,
  },
  cancelLabel: {
    fontFamily: fonts.bodySemibold,
    fontSize: fontSizes.sm,
    color: colors.textMuted,
  },
  confirmLabel: {
    fontFamily: fonts.bodySemibold,
    fontSize: fontSizes.sm,
    color: colors.textOnBrand,
  },
});
