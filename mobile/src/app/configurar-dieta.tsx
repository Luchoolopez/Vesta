import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Check, ChevronLeft, Info, Plus, Salad, X } from 'lucide-react-native';
import { FormScreen } from '@/components/FormScreen';
import { GeneratingCard } from '@/components/diet/GeneratingCard';
import { Button, Chip, Input, LocationIcon, Stepper, Text } from '@/components/ui';
import {
  useGenerateMealPlan,
  useMealPlan,
  useNutritionProfile,
  useSaveNutritionProfile,
} from '@/hooks/useDiet';
import { ApiError } from '@/api/client';
import { useAuth } from '@/context/AuthContext';
import { useAddPantryBulk } from '@/hooks/usePantry';
import type { TipoUbicacion } from '@/api/pantry.api';
import type { Actividad, NutritionProfile, Objetivo, Sexo } from '@/api/diet.api';
import {
  OBJETIVO_LABEL,
  personas,
  OPCIONES_ACTIVIDAD,
  OPCIONES_OBJETIVO,
  OPCIONES_SEXO,
  SUGERENCIAS_NO_ME_GUSTA,
  SUGERENCIAS_RESTRICCIONES,
  DESPENSA_RAPIDA,
  formatearKcal,
} from '@/utils/dieta';
import { colors, fonts, fontSizes, radii, sizes, spacing } from '@/theme';

/** Preguntas del cuestionario, en orden. El resumen va aparte, al final. */
const PASOS_BASE = ['sobreVos', 'cuerpo', 'actividad', 'objetivo', 'noLeGustan', 'restricciones', 'comidas'] as const;
/**
 * Recién registrado se suma "¿Qué tenés en casa?" (opcional): la despensa está
 * vacía y con algo cargado el primer plan ya puede aprovecharlo. Al editar
 * el perfil no aparece: para eso está Alacena.
 */
const PASOS_REGISTRO = [
  'sobreVos',
  'cuerpo',
  'actividad',
  'objetivo',
  'noLeGustan',
  'despensa',
  'restricciones',
  'comidas',
] as const;
type PasoPregunta = (typeof PASOS_REGISTRO)[number];
type Paso = PasoPregunta | 'intro' | 'resumen';

interface Borrador {
  sexo: Sexo | null;
  edad: string;
  altura: string;
  peso: string;
  actividad: Actividad | null;
  objetivo: Objetivo | null;
  noLeGustan: string[];
  restricciones: string[];
  comidasPorDia: 3 | 4;
  porciones: number;
}

const VACIO: Borrador = {
  sexo: null,
  edad: '',
  altura: '',
  peso: '',
  actividad: null,
  objetivo: null,
  noLeGustan: [],
  restricciones: [],
  comidasPorDia: 3,
  porciones: 1,
};

function desdePerfil(p: NutritionProfile): Borrador {
  return {
    sexo: p.sexo,
    edad: String(p.edad),
    altura: String(p.alturaCm),
    peso: String(p.pesoKg),
    actividad: p.actividad,
    objetivo: p.objetivo,
    noLeGustan: p.noLeGustan,
    restricciones: p.restricciones,
    comidasPorDia: p.comidasPorDia,
    porciones: p.porciones ?? 1,
  };
}

/** Número de un campo de texto, aceptando coma decimal ("72,5"). */
const numero = (texto: string) => Number(texto.replace(',', '.'));

/** Mensaje de error del paso, o null si se puede seguir. */
function validar(paso: Paso, b: Borrador): string | null {
  if (paso === 'sobreVos') {
    if (!b.sexo) return 'Elegí una opción';
    const edad = numero(b.edad);
    if (!Number.isInteger(edad) || edad < 14 || edad > 100) return 'Ingresá una edad entre 14 y 100 años';
  }
  if (paso === 'cuerpo') {
    const altura = numero(b.altura);
    const peso = numero(b.peso);
    if (!Number.isFinite(altura) || altura < 120 || altura > 230) return 'La altura va en centímetros (ej. 170)';
    if (!Number.isFinite(peso) || peso < 30 || peso > 300) return 'El peso va en kilos (ej. 72,5)';
  }
  if (paso === 'actividad' && !b.actividad) return 'Elegí una opción';
  if (paso === 'objetivo' && !b.objetivo) return 'Elegí una opción';
  return null;
}

/**
 * Cuestionario del plan de dieta, una pregunta por pantalla.
 *
 * Se llega de dos formas:
 * - Recién registrado (`?origen=registro`): arranca con una intro que explica
 *   la sección y se puede saltear ("Ahora no").
 * - Desde Comidas o Perfil: arranca directo en las preguntas, con lo guardado.
 *
 * Al final muestra las calorías que calculó el backend y ofrece armar la semana.
 */
export default function ConfigurarDieta() {
  const params = useLocalSearchParams<{ origen?: string }>();
  const desdeRegistro = params.origen === 'registro';
  const { consumirRecienRegistrado } = useAuth();

  // Ya se llegó acá: el navegador raíz no tiene que volver a redirigir.
  useEffect(() => {
    consumirRecienRegistrado();
  }, [consumirRecienRegistrado]);

  const profile = useNutritionProfile();
  const plan = useMealPlan();
  const save = useSaveNutritionProfile();
  const generate = useGenerateMealPlan();
  const bulk = useAddPantryBulk();
  const pasos: readonly PasoPregunta[] = desdeRegistro ? PASOS_REGISTRO : PASOS_BASE;

  const [paso, setPaso] = useState<Paso>(desdeRegistro ? 'intro' : 'sobreVos');
  const [b, setB] = useState<Borrador>(VACIO);
  const [cargado, setCargado] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [guardado, setGuardado] = useState<NutritionProfile | null>(null);
  /** Productos marcados en "¿Qué tenés en casa?", con la ubicación donde van. */
  const [enCasa, setEnCasa] = useState<Map<string, TipoUbicacion>>(new Map());
  /** Los que ya se mandaron, para que volver atrás y adelante no los sume dos veces. */
  const [enCasaGuardados, setEnCasaGuardados] = useState<Set<string>>(new Set());
  const enCasaNuevos = [...enCasa.keys()].filter((n) => !enCasaGuardados.has(n));

  // Si ya tenía perfil, se edita sobre lo guardado.
  useEffect(() => {
    if (cargado || profile.isLoading) return;
    if (profile.data) setB(desdePerfil(profile.data));
    setCargado(true);
  }, [cargado, profile.isLoading, profile.data]);

  const set = <K extends keyof Borrador>(k: K, v: Borrador[K]) => {
    setError(null);
    setB((prev) => ({ ...prev, [k]: v }));
  };

  const salir = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/');
  };

  const indice = pasos.indexOf(paso as PasoPregunta);

  const atras = () => {
    setError(null);
    if (paso === 'resumen') return setPaso(pasos[pasos.length - 1]);
    if (indice > 0) return setPaso(pasos[indice - 1]);
    if (indice === 0 && desdeRegistro) return setPaso('intro');
    salir();
  };

  const siguiente = async () => {
    const problema = validar(paso, b);
    if (problema) return setError(problema);
    setError(null);

    if (paso === 'intro') return setPaso(pasos[0]);

    if (paso === 'despensa' && enCasaNuevos.length > 0) {
      try {
        await bulk.mutateAsync(
          enCasaNuevos.map((nombre) => ({ nombre, cantidad: 1, ubicacion: enCasa.get(nombre) })),
        );
        setEnCasaGuardados((prev) => new Set([...prev, ...enCasaNuevos]));
      } catch (err) {
        return setError(
          err instanceof ApiError
            ? err.message
            : 'No pudimos guardar tus productos. Probá de nuevo o salteá este paso.',
        );
      }
    }

    if (indice < pasos.length - 1) return setPaso(pasos[indice + 1]);

    // Última pregunta: se guarda y se muestra el resumen.
    try {
      const perfil = await save.mutateAsync({
        sexo: b.sexo as Sexo,
        edad: numero(b.edad),
        alturaCm: Math.round(numero(b.altura)),
        pesoKg: Math.round(numero(b.peso) * 10) / 10,
        actividad: b.actividad as Actividad,
        objetivo: b.objetivo as Objetivo,
        comidasPorDia: b.comidasPorDia,
        porciones: b.porciones,
        noLeGustan: b.noLeGustan,
        restricciones: b.restricciones,
      });
      setGuardado(perfil);
      setPaso('resumen');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No pudimos conectar con el servidor');
    }
  };

  const armarSemana = async () => {
    setError(null);
    try {
      await generate.mutateAsync();
      router.replace({ pathname: '/', params: { vista: 'semana' } });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No pudimos conectar con el servidor');
    }
  };

  if (!cargado) {
    return (
      <FormScreen>
        <ActivityIndicator color={colors.brand} style={styles.loader} />
      </FormScreen>
    );
  }

  if (generate.isPending) {
    return (
      <FormScreen contentStyle={styles.centro}>
        <GeneratingCard />
      </FormScreen>
    );
  }

  return (
    <FormScreen contentStyle={styles.content}>
      <View style={styles.top}>
        {paso !== 'intro' ? (
          <View style={styles.barra}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Volver"
              onPress={atras}
              hitSlop={8}
              style={({ pressed }) => [styles.iconBtn, pressed && styles.pressed]}
            >
              <ChevronLeft size={sizes.iconSm} color={colors.text} />
            </Pressable>

            <View
              style={styles.progreso}
              accessibilityRole="progressbar"
              accessibilityValue={{
                min: 0,
                max: pasos.length,
                now: paso === 'resumen' ? pasos.length : indice + 1,
              }}
            >
              <View
                style={[
                  styles.progresoLleno,
                  {
                    width: `${((paso === 'resumen' ? pasos.length : indice + 1) / pasos.length) * 100}%`,
                  },
                ]}
              />
            </View>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Cerrar"
              onPress={salir}
              hitSlop={8}
              style={({ pressed }) => [styles.iconBtn, pressed && styles.pressed]}
            >
              <X size={sizes.iconSm} color={colors.text} />
            </Pressable>
          </View>
        ) : null}

        {paso === 'intro' ? <Intro /> : null}

        {paso === 'sobreVos' ? (
          <Pregunta titulo="Contanos sobre vos" bajada="Lo usamos para calcular cuánta energía necesitás.">
            <View style={styles.opciones}>
              {OPCIONES_SEXO.map((o) => (
                <Opcion
                  key={o.value}
                  label={o.label}
                  selected={b.sexo === o.value}
                  onPress={() => set('sexo', o.value)}
                />
              ))}
            </View>
            <Input
              label="Edad"
              placeholder="Ej. 30"
              keyboardType="number-pad"
              maxLength={3}
              value={b.edad}
              onChangeText={(t) => set('edad', t.replace(/\D/g, ''))}
            />
          </Pregunta>
        ) : null}

        {paso === 'cuerpo' ? (
          <Pregunta titulo="Tu altura y peso" bajada="Con esto estimamos tus calorías diarias. Nadie más lo ve.">
            <Input
              label="Altura (cm)"
              placeholder="Ej. 170"
              keyboardType="number-pad"
              maxLength={3}
              value={b.altura}
              onChangeText={(t) => set('altura', t.replace(/\D/g, ''))}
            />
            <Input
              label="Peso (kg)"
              placeholder="Ej. 72,5"
              keyboardType="decimal-pad"
              maxLength={5}
              value={b.peso}
              onChangeText={(t) => set('peso', t.replace(/[^\d.,]/g, ''))}
            />
          </Pregunta>
        ) : null}

        {paso === 'actividad' ? (
          <Pregunta titulo="¿Cuánto te movés?" bajada="Pensá en una semana normal.">
            <View style={styles.opciones}>
              {OPCIONES_ACTIVIDAD.map((o) => (
                <Opcion
                  key={o.value}
                  label={o.label}
                  detalle={o.detalle}
                  selected={b.actividad === o.value}
                  onPress={() => set('actividad', o.value)}
                />
              ))}
            </View>
          </Pregunta>
        ) : null}

        {paso === 'objetivo' ? (
          <Pregunta titulo="¿Qué querés lograr?" bajada="Podés cambiarlo cuando quieras.">
            <View style={styles.opciones}>
              {OPCIONES_OBJETIVO.map((o) => (
                <Opcion
                  key={o.value}
                  label={o.label}
                  detalle={o.detalle}
                  selected={b.objetivo === o.value}
                  onPress={() => set('objetivo', o.value)}
                />
              ))}
            </View>
          </Pregunta>
        ) : null}

        {paso === 'noLeGustan' ? (
          <Pregunta
            titulo="¿Qué comidas no te gustan?"
            bajada="No las vamos a incluir en tu plan. Elegí todas las que quieras o salteá este paso."
          >
            <Preferencias
              sugerencias={SUGERENCIAS_NO_ME_GUSTA}
              elegidas={b.noLeGustan}
              onChange={(v) => set('noLeGustan', v)}
              placeholder="Otra comida (ej. Arvejas)"
            />
          </Pregunta>
        ) : null}

        {paso === 'despensa' ? (
          <Pregunta
            titulo="¿Qué tenés en casa?"
            bajada="Marcá lo que ya tenés: lo usamos para armar tu plan con eso y avisarte solo lo que falta comprar."
          >
            <View style={styles.opcional}>
              <Info size={sizes.iconMd} color={colors.brand} />
              <Text style={styles.opcionalTexto}>
                Es opcional. Si preferís, salteá este paso: podés cargar tu despensa cuando quieras
                desde Alacena, a mano o escaneando el ticket del súper.
              </Text>
            </View>
            <DespensaRapida elegidos={enCasa} guardados={enCasaGuardados} onChange={setEnCasa} />
          </Pregunta>
        ) : null}

        {paso === 'restricciones' ? (
          <Pregunta
            titulo="¿Alguna restricción o alergia?"
            bajada="Estas se respetan siempre, sin excepción."
          >
            <Preferencias
              sugerencias={SUGERENCIAS_RESTRICCIONES}
              elegidas={b.restricciones}
              onChange={(v) => set('restricciones', v)}
              placeholder="Otra (ej. Alergia a la soja)"
            />
          </Pregunta>
        ) : null}

        {paso === 'comidas' ? (
          <Pregunta titulo="¿Cuántas comidas por día?" bajada="Te armamos una receta para cada una.">
            <View style={styles.opciones}>
              <Opcion
                label="3 comidas"
                detalle="Desayuno, almuerzo y cena"
                selected={b.comidasPorDia === 3}
                onPress={() => set('comidasPorDia', 3)}
              />
              <Opcion
                label="4 comidas"
                detalle="Desayuno, almuerzo, merienda y cena"
                selected={b.comidasPorDia === 4}
                onPress={() => set('comidasPorDia', 4)}
              />
            </View>

            <View style={styles.personas}>
              <View style={styles.flex}>
                <Text style={styles.opcionLabel}>¿Para cuántas personas cocinás?</Text>
                <Text style={styles.opcionDetalle}>
                  Las calorías son las tuyas; ajustamos las cantidades de las recetas y la lista de
                  compras para todos.
                </Text>
              </View>
              <Stepper
                compact
                value={b.porciones}
                min={1}
                max={10}
                onChange={(n) => set('porciones', n)}
              />
            </View>
          </Pregunta>
        ) : null}

        {paso === 'resumen' && guardado ? <Resumen perfil={guardado} /> : null}
      </View>

      <View style={styles.bottom}>
        {error ? (
          <Text variant="caption" color={colors.danger} style={styles.centrado}>
            {error}
          </Text>
        ) : null}

        {paso === 'resumen' ? (
          <>
            <Button
              title={plan.data ? 'Armar una semana nueva' : 'Armar mi semana'}
              onPress={() => void armarSemana()}
            />
            <Button
              title={plan.data ? 'Seguir con mi plan actual' : 'Más tarde'}
              variant="ghost"
              onPress={() => router.replace({ pathname: '/', params: { vista: 'semana' } })}
            />
          </>
        ) : (
          <>
            <Button
              title={tituloSiguiente(paso, enCasa.size, enCasaNuevos.length)}
              variant={paso === 'despensa' && enCasa.size === 0 ? 'secondary' : 'primary'}
              loading={save.isPending || bulk.isPending}
              onPress={() => void siguiente()}
            />
            {paso === 'intro' ? (
              <Button title="Ahora no" variant="ghost" onPress={() => router.replace('/')} />
            ) : null}
          </>
        )}
      </View>
    </FormScreen>
  );
}

/** Texto del botón principal según el paso. */
function tituloSiguiente(paso: Paso, marcados: number, nuevos: number): string {
  if (paso === 'intro') return 'Empezar';
  if (paso === 'comidas') return 'Calcular mi objetivo';
  if (paso === 'despensa') {
    if (nuevos > 0) return `Agregar ${nuevos} y seguir`;
    return marcados > 0 ? 'Siguiente' : 'Saltear por ahora';
  }
  return 'Siguiente';
}

function Intro() {
  return (
    <View style={styles.intro}>
      <View style={styles.introIcono}>
        <Salad size={48} color={colors.brand} />
      </View>
      <Text style={styles.introTitulo}>¿Armamos tu plan de comidas?</Text>
      <Text style={styles.introTexto}>
        Vesta no es solo tu despensa: con unas pocas preguntas te armamos un plan semanal con
        recetas, a tu medida, y te avisamos qué te falta comprar.
      </Text>
      <Text style={styles.introNota}>7 preguntas y tu despensa (opcional) · un par de minutos</Text>
    </View>
  );
}

function Pregunta({
  titulo,
  bajada,
  children,
}: {
  titulo: string;
  bajada: string;
  children: React.ReactNode;
}) {
  return (
    <View style={styles.pregunta}>
      <View style={styles.preguntaTexto}>
        <Text style={styles.preguntaTitulo} accessibilityRole="header">
          {titulo}
        </Text>
        <Text variant="caption">{bajada}</Text>
      </View>
      {children}
    </View>
  );
}

/** Tarjeta de opción única (radio grande). */
function Opcion({
  label,
  detalle,
  selected,
  onPress,
}: {
  label: string;
  detalle?: string;
  selected: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={({ pressed }) => [styles.opcion, selected && styles.opcionSel, pressed && styles.pressed]}
    >
      <View style={styles.flex}>
        <Text style={[styles.opcionLabel, selected && styles.opcionLabelSel]}>{label}</Text>
        {detalle ? <Text style={styles.opcionDetalle}>{detalle}</Text> : null}
      </View>
      <View style={[styles.radio, selected && styles.radioSel]}>
        {selected ? <Check size={12} color={colors.textOnBrand} strokeWidth={3} /> : null}
      </View>
    </Pressable>
  );
}

/** Chips de selección múltiple + campo para agregar algo que no está en la lista. */
function Preferencias({
  sugerencias,
  elegidas,
  onChange,
  placeholder,
}: {
  sugerencias: string[];
  elegidas: string[];
  onChange: (v: string[]) => void;
  placeholder: string;
}) {
  const [otra, setOtra] = useState('');
  // Lo que la persona escribió a mano también aparece como chip.
  const todas = [...sugerencias, ...elegidas.filter((e) => !sugerencias.includes(e))];

  const toggle = (item: string) =>
    onChange(elegidas.includes(item) ? elegidas.filter((e) => e !== item) : [...elegidas, item]);

  const agregar = () => {
    const limpia = otra.trim();
    if (!limpia) return;
    const existe = elegidas.some((e) => e.toLowerCase() === limpia.toLowerCase());
    if (!existe) onChange([...elegidas, limpia]);
    setOtra('');
  };

  return (
    <View style={styles.preferencias}>
      <View style={styles.chips}>
        {todas.map((item) => (
          <Chip
            key={item}
            label={item}
            selected={elegidas.includes(item)}
            onPress={() => toggle(item)}
            icon={
              elegidas.includes(item) ? (
                <Check size={sizes.iconSm} color={colors.textOnBrand} />
              ) : null
            }
          />
        ))}
      </View>

      <View style={styles.otraFila}>
        <View style={styles.flex}>
          <Input
            placeholder={placeholder}
            value={otra}
            maxLength={60}
            onChangeText={setOtra}
            onSubmitEditing={agregar}
            returnKeyType="done"
          />
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Agregar"
          disabled={!otra.trim()}
          onPress={agregar}
          style={({ pressed }) => [
            styles.agregar,
            !otra.trim() && styles.disabled,
            pressed && styles.pressed,
          ]}
        >
          <Plus size={sizes.iconLg} color={colors.textOnBrand} />
        </Pressable>
      </View>
    </View>
  );
}

/**
 * Alta rápida de la despensa: productos comunes agrupados por dónde se guardan,
 * más un campo para lo que no esté. Todo entra con cantidad 1; se ajusta
 * después en Alacena.
 */
function DespensaRapida({
  elegidos,
  guardados,
  onChange,
}: {
  elegidos: Map<string, TipoUbicacion>;
  guardados: Set<string>;
  onChange: (v: Map<string, TipoUbicacion>) => void;
}) {
  const [otro, setOtro] = useState('');
  const sugeridos = new Set(DESPENSA_RAPIDA.flatMap((g) => g.productos));
  const propios = [...elegidos.keys()].filter((n) => !sugeridos.has(n));

  const toggle = (nombre: string, ubicacion: TipoUbicacion) => {
    // Lo que ya se guardó no se destilda desde acá: ya está en Alacena.
    if (guardados.has(nombre)) return;
    const next = new Map(elegidos);
    if (next.has(nombre)) next.delete(nombre);
    else next.set(nombre, ubicacion);
    onChange(next);
  };

  const agregar = () => {
    const limpio = otro.trim();
    if (!limpio) return;
    const existe = [...elegidos.keys()].some((n) => n.toLowerCase() === limpio.toLowerCase());
    if (!existe) onChange(new Map(elegidos).set(limpio, 'other'));
    setOtro('');
  };

  const chip = (nombre: string, ubicacion: TipoUbicacion) => {
    const sel = elegidos.has(nombre);
    return (
      <Chip
        key={nombre}
        label={nombre}
        selected={sel}
        onPress={() => toggle(nombre, ubicacion)}
        icon={sel ? <Check size={sizes.iconSm} color={colors.textOnBrand} /> : null}
      />
    );
  };

  return (
    <View style={styles.preferencias}>
      {DESPENSA_RAPIDA.map((grupo) => (
        <View key={grupo.ubicacion} style={styles.grupo}>
          <View style={styles.grupoTitulo}>
            <LocationIcon name={grupo.ubicacion} size={sizes.iconSm} color={colors.textSoft} />
            <Text style={styles.grupoTexto}>{grupo.titulo}</Text>
          </View>
          <View style={styles.chips}>{grupo.productos.map((n) => chip(n, grupo.ubicacion))}</View>
        </View>
      ))}

      {propios.length > 0 ? (
        <View style={styles.grupo}>
          <View style={styles.grupoTitulo}>
            <LocationIcon name="other" size={sizes.iconSm} color={colors.textSoft} />
            <Text style={styles.grupoTexto}>Otros</Text>
          </View>
          <View style={styles.chips}>{propios.map((n) => chip(n, 'other'))}</View>
        </View>
      ) : null}

      <View style={styles.otraFila}>
        <View style={styles.flex}>
          <Input
            placeholder="Otro producto (ej. Galletitas)"
            value={otro}
            maxLength={60}
            onChangeText={setOtro}
            onSubmitEditing={agregar}
            returnKeyType="done"
          />
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Agregar producto"
          disabled={!otro.trim()}
          onPress={agregar}
          style={({ pressed }) => [
            styles.agregar,
            !otro.trim() && styles.disabled,
            pressed && styles.pressed,
          ]}
        >
          <Plus size={sizes.iconLg} color={colors.textOnBrand} />
        </Pressable>
      </View>
    </View>
  );
}

function Resumen({ perfil }: { perfil: NutritionProfile }) {
  const { calculo } = perfil;
  return (
    <View style={styles.pregunta}>
      <View style={styles.preguntaTexto}>
        <Text style={styles.preguntaTitulo} accessibilityRole="header">
          Tu objetivo diario
        </Text>
        <Text variant="caption">Lo calculamos con tus datos y tu nivel de actividad.</Text>
      </View>

      <View style={styles.resumenCard}>
        <Text style={styles.resumenKcal}>{formatearKcal(calculo.calorias)}</Text>
        <Text style={styles.resumenUnidad}>kcal por día</Text>
        <View style={styles.resumenChip}>
          <Text style={styles.resumenChipTexto}>{OBJETIVO_LABEL[calculo.objetivoAplicado]}</Text>
        </View>
      </View>

      <View style={styles.resumenFila}>
        <Dato valor={`${calculo.proteinasG} g`} label="Proteínas por día" />
        <Dato valor={formatearKcal(calculo.mantenimiento)} label="Gasto estimado (kcal)" />
      </View>

      {calculo.aviso ? (
        <View style={styles.aviso}>
          <Info size={sizes.iconMd} color={colors.warning} />
          <Text style={styles.avisoTexto}>{calculo.aviso}</Text>
        </View>
      ) : null}

      {perfil.porciones > 1 ? (
        <Text variant="caption" style={styles.centrado}>
          Las recetas y la lista de compras van a venir para {personas(perfil.porciones)}.
        </Text>
      ) : null}

      <Text style={styles.disclaimer}>
        Es una estimación orientativa (fórmula de Mifflin-St Jeor). No reemplaza la consulta con un
        profesional de la nutrición.
      </Text>
    </View>
  );
}

function Dato({ valor, label }: { valor: string; label: string }) {
  return (
    <View style={styles.dato}>
      <Text style={styles.datoValor}>{valor}</Text>
      <Text style={styles.datoLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: spacing.screen,
    paddingTop: spacing.lg,
    gap: spacing['4xl'],
  },
  centro: {
    justifyContent: 'center',
    paddingHorizontal: spacing.screen,
  },
  loader: {
    marginTop: spacing['5xl'],
  },
  top: {
    gap: spacing.screen,
  },
  bottom: {
    gap: spacing.xs,
  },
  flex: {
    flex: 1,
    gap: spacing.xxs,
  },
  centrado: {
    textAlign: 'center',
    marginBottom: spacing.md,
  },
  pressed: {
    opacity: 0.8,
  },
  disabled: {
    opacity: 0.4,
  },
  barra: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xl,
  },
  iconBtn: {
    width: sizes.headerButton,
    height: sizes.headerButton,
    borderRadius: radii.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  progreso: {
    flex: 1,
    height: 6,
    borderRadius: radii.pill,
    backgroundColor: colors.brandSoft,
    overflow: 'hidden',
  },
  progresoLleno: {
    height: '100%',
    borderRadius: radii.pill,
    backgroundColor: colors.brand,
  },
  intro: {
    alignItems: 'center',
    gap: spacing['3xl'],
    paddingTop: spacing['5xl'],
  },
  introIcono: {
    width: 112,
    height: 112,
    borderRadius: radii.illustrationLg,
    backgroundColor: colors.brandSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  introTitulo: {
    fontFamily: fonts.headingBold,
    fontSize: fontSizes.hero,
    color: colors.text,
    textAlign: 'center',
  },
  introTexto: {
    fontFamily: fonts.bodyRegular,
    fontSize: fontSizes.base,
    lineHeight: fontSizes.base * 1.45,
    color: colors.textMuted,
    textAlign: 'center',
  },
  introNota: {
    fontFamily: fonts.bodySemibold,
    fontSize: fontSizes.badge,
    color: colors.brand,
  },
  pregunta: {
    gap: spacing['4xl'],
  },
  preguntaTexto: {
    gap: spacing.sm,
  },
  preguntaTitulo: {
    fontFamily: fonts.headingBold,
    fontSize: fontSizes.title,
    color: colors.text,
  },
  opciones: {
    gap: spacing.lg,
  },
  opcion: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xl,
    paddingHorizontal: spacing['3xl'],
    paddingVertical: spacing['2xl'],
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: radii.input,
  },
  opcionSel: {
    borderColor: colors.brand,
    backgroundColor: colors.brandSoft,
  },
  opcionLabel: {
    fontFamily: fonts.headingSemibold,
    fontSize: fontSizes.md,
    color: colors.text,
  },
  opcionLabelSel: {
    color: colors.brand,
  },
  personas: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xl,
    paddingHorizontal: spacing['3xl'],
    paddingVertical: spacing['2xl'],
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: radii.input,
  },
  opcionDetalle: {
    fontFamily: fonts.bodyRegular,
    fontSize: fontSizes.chip,
    color: colors.textMuted,
  },
  radio: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: colors.brandBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioSel: {
    backgroundColor: colors.brand,
    borderColor: colors.brand,
  },
  preferencias: {
    gap: spacing['3xl'],
  },
  opcional: {
    flexDirection: 'row',
    gap: spacing.md,
    padding: spacing['3xl'],
    backgroundColor: colors.brandSoft,
    borderRadius: radii.xl,
  },
  opcionalTexto: {
    flex: 1,
    fontFamily: fonts.bodyRegular,
    fontSize: fontSizes.chip,
    lineHeight: fontSizes.chip * 1.4,
    color: colors.text,
  },
  grupo: {
    gap: spacing.md,
  },
  grupoTitulo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  grupoTexto: {
    fontFamily: fonts.bodySemibold,
    fontSize: fontSizes.chip,
    color: colors.textSoft,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  otraFila: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: spacing.md,
  },
  agregar: {
    width: sizes.input,
    height: sizes.input,
    borderRadius: radii.input,
    backgroundColor: colors.brand,
    alignItems: 'center',
    justifyContent: 'center',
  },
  resumenCard: {
    alignItems: 'center',
    gap: spacing.xs,
    paddingVertical: spacing['4xl'],
    backgroundColor: colors.brandSoft,
    borderRadius: radii.illustrationLg,
  },
  resumenKcal: {
    fontFamily: fonts.headingBold,
    fontSize: 48,
    color: colors.brand,
  },
  resumenUnidad: {
    fontFamily: fonts.bodyMedium,
    fontSize: fontSizes.sm,
    color: colors.textMuted,
  },
  resumenChip: {
    marginTop: spacing.md,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.xs,
    backgroundColor: colors.surface,
    borderRadius: radii.pill,
  },
  resumenChipTexto: {
    fontFamily: fonts.bodySemibold,
    fontSize: fontSizes.badge,
    color: colors.brand,
  },
  resumenFila: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  dato: {
    flex: 1,
    alignItems: 'center',
    gap: spacing.xxs,
    paddingVertical: spacing.xl,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.xl,
  },
  datoValor: {
    fontFamily: fonts.bodyBold,
    fontSize: fontSizes.md,
    color: colors.text,
  },
  datoLabel: {
    fontFamily: fonts.bodyRegular,
    fontSize: fontSizes.tab,
    color: colors.textSoft,
  },
  aviso: {
    flexDirection: 'row',
    gap: spacing.md,
    padding: spacing['3xl'],
    backgroundColor: colors.warningSoft,
    borderRadius: radii.xl,
  },
  avisoTexto: {
    flex: 1,
    fontFamily: fonts.bodyRegular,
    fontSize: fontSizes.chip,
    lineHeight: fontSizes.chip * 1.4,
    color: colors.text,
  },
  disclaimer: {
    fontFamily: fonts.bodyRegular,
    fontSize: fontSizes.tab,
    lineHeight: fontSizes.tab * 1.5,
    color: colors.textSubtle,
    textAlign: 'center',
  },
});
