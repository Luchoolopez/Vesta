import { useEffect, useState } from 'react';
import { BottomSheet, Button, Input, Text } from '@/components/ui';
import { useAddWeight } from '@/hooks/useDiet';
import { ApiError } from '@/api/client';
import { formatearKcal } from '@/utils/dieta';

export type RegisterWeightSheetProps = {
  visible: boolean;
  /** Último peso registrado: se precarga para que solo haya que corregir decimales. */
  ultimoKg: number | null;
  onClose: () => void;
  /** Mensaje para mostrar al cerrar (ej. si cambió el objetivo de calorías). */
  onSaved: (mensaje: string) => void;
};

const numero = (texto: string) => Number(texto.replace(',', '.'));

/** Hoja para anotar el peso de hoy. */
export function RegisterWeightSheet({ visible, ultimoKg, onClose, onSaved }: RegisterWeightSheetProps) {
  const add = useAddWeight();
  const [texto, setTexto] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!visible) return;
    setTexto(ultimoKg ? String(ultimoKg).replace('.', ',') : '');
    setError(null);
  }, [visible, ultimoKg]);

  const guardar = async () => {
    const kg = numero(texto);
    if (!Number.isFinite(kg) || kg < 30 || kg > 300) {
      setError('El peso va en kilos (ej. 72,5)');
      return;
    }
    try {
      const r = await add.mutateAsync({ pesoKg: kg });
      onSaved(
        r.objetivoCambio
          ? `Listo. Como cambió tu peso, tu objetivo diario pasó de ${formatearKcal(
              r.objetivoCambio.anterior,
            )} a ${formatearKcal(r.objetivoCambio.nuevo)} kcal. Se aplica al próximo plan que armes.`
          : 'Listo, anotamos tu peso de hoy.',
      );
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No pudimos conectar con el servidor');
    }
  };

  return (
    <BottomSheet visible={visible} onClose={onClose} title="Registrar peso">
      <Text variant="caption">
        Pesate siempre en condiciones parecidas (por ejemplo, a la mañana y antes de desayunar)
        para que la evolución sea comparable.
      </Text>
      <Input
        label="Peso de hoy (kg)"
        placeholder="Ej. 72,5"
        keyboardType="decimal-pad"
        maxLength={5}
        value={texto}
        onChangeText={(t) => {
          setError(null);
          setTexto(t.replace(/[^\d.,]/g, ''));
        }}
        onSubmitEditing={() => void guardar()}
        error={error ?? undefined}
      />
      <Button title="Guardar" loading={add.isPending} onPress={() => void guardar()} />
    </BottomSheet>
  );
}
