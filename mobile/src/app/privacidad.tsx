import { ScrollView, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { Linking } from 'react-native';
import { ALTO_HEADER, Screen, ScreenHeader, Text } from '@/components/ui';
import { useHeaderScroll } from '@/hooks/useHeaderScroll';
import { colors, fonts, fontSizes, spacing } from '@/theme';

/** Contacto para ejercer los derechos sobre los datos. */
const EMAIL = 'luchoolopez2810@gmail.com';

/** Cuándo se actualizó por última vez este texto. */
const ACTUALIZADA = '21 de agosto de 2026';

export default function Privacidad() {
  const { scrolled, scrollProps } = useHeaderScroll();

  const volver = () => (router.canGoBack() ? router.back() : router.replace('/'));

  return (
    <Screen edges={['top']}>
      <ScreenHeader title="Privacidad" onBack={volver} floating scrolled={scrolled} />

      <ScrollView
        {...scrollProps}
        contentContainerStyle={styles.contenido}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.actualizada}>Última actualización: {ACTUALIZADA}</Text>

        <Text style={styles.parrafo}>
          Vesta es un proyecto independiente y gratuito para organizar la despensa de tu casa. Esta
          política explica qué datos se guardan, para qué, y qué podés hacer con ellos. Está escrita
          para que se entienda, no para cubrirnos las espaldas.
        </Text>

        <Seccion titulo="Qué datos se guardan">
          <Punto titulo="Tu cuenta">
            Nombre, apellido y correo electrónico. La contraseña{' '}
            <Text style={styles.fuerte}>no</Text> se guarda: se guarda un hash, que no permite
            recuperar la original.
          </Punto>
          <Punto titulo="Tu hogar">
            El nombre del hogar, quiénes lo integran y las invitaciones pendientes (el correo de la
            persona invitada).
          </Punto>
          <Punto titulo="Tu despensa">
            Ubicaciones, productos, cantidades, mínimos y fechas de vencimiento, más tu lista de
            compras.
          </Punto>
          <Punto titulo="Tu historial de consumo">
            Cada vez que baja el stock de un producto se registra cuánto bajó. Sirve para avisarte
            antes de que algo se termine.
          </Punto>
          <Punto titulo="Las recetas generadas">
            Se guardan para que puedas volver a verlas.
          </Punto>
        </Seccion>

        <Seccion titulo="Las fotos de los recibos">
          <Text style={styles.parrafo}>
            Cuando escaneás un recibo, la foto se manda al servicio de inteligencia artificial de
            Google (Gemini) para leer los productos. Una vez leída,{' '}
            <Text style={styles.fuerte}>la foto no se guarda</Text>: ni en el teléfono ni en el
            servidor. Solo queda la lista de productos que confirmaste.
          </Text>
        </Seccion>

        <Seccion titulo="Qué se comparte con terceros">
          <Text style={styles.parrafo}>
            Vesta usa <Text style={styles.fuerte}>Google Gemini</Text> para dos cosas: leer los
            recibos y sugerir recetas. Para las recetas se le mandan los nombres de los productos
            que tenés en la despensa; nunca tu nombre, tu correo ni datos de tu cuenta.
          </Text>
          <Text style={styles.parrafo}>
            Ese uso queda sujeto a las políticas de Google. Fuera de eso,{' '}
            <Text style={styles.fuerte}>tus datos no se comparten, no se venden ni se usan para
            publicidad</Text>. Vesta no tiene anunciantes ni servicios de analítica de terceros.
          </Text>
        </Seccion>

        <Seccion titulo="Quién puede ver tus datos">
          <Text style={styles.parrafo}>
            Las personas que integran tu hogar ven la misma despensa, la misma lista de compras y
            las mismas recetas que vos. Es el sentido de compartir un hogar. Los datos de tu cuenta
            (correo, teléfono) no se muestran a otros hogares.
          </Text>
        </Seccion>

        <Seccion titulo="Dónde se guardan">
          <Text style={styles.parrafo}>
            En una base de datos en el servidor de Vesta. La sesión en tu teléfono se guarda en el
            almacenamiento seguro del sistema (Keychain en iOS, Keystore en Android).
          </Text>
        </Seccion>

        <Seccion titulo="Tus derechos">
          <Text style={styles.parrafo}>
            Podés pedir ver, corregir o borrar tus datos cuando quieras. Nombre, apellido y correo
            los podés editar vos desde tu perfil. Para borrar tu cuenta y todo lo asociado,
            escribinos y lo hacemos.
          </Text>
          <Text style={styles.parrafo}>
            Como Vesta se desarrolla en Argentina, aplica la Ley 25.326 de Protección de los Datos
            Personales. La Agencia de Acceso a la Información Pública atiende las denuncias de
            quienes consideren afectados sus derechos.
          </Text>
        </Seccion>

        <Seccion titulo="Menores de edad">
          <Text style={styles.parrafo}>
            Vesta no está dirigida a menores de 13 años y no se recolectan datos de forma
            deliberada de esa franja.
          </Text>
        </Seccion>

        <Seccion titulo="Cambios">
          <Text style={styles.parrafo}>
            Si algo de esto cambia, se actualiza la fecha de arriba. Si el cambio es importante, se
            avisa dentro de la app.
          </Text>
        </Seccion>

        <Seccion titulo="Contacto">
          <Text style={styles.parrafo}>
            Cualquier duda o pedido sobre tus datos:{' '}
            <Text style={styles.link} onPress={() => void Linking.openURL(`mailto:${EMAIL}`)}>
              {EMAIL}
            </Text>
          </Text>
        </Seccion>
      </ScrollView>
    </Screen>
  );
}

function Seccion({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <View style={styles.seccion}>
      <Text style={styles.tituloSeccion}>{titulo}</Text>
      {children}
    </View>
  );
}

function Punto({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <View style={styles.punto}>
      <Text style={styles.puntoTitulo}>{titulo}</Text>
      <Text style={styles.parrafo}>{children}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  contenido: {
    paddingHorizontal: spacing.screen,
    paddingTop: ALTO_HEADER + spacing.md,
    paddingBottom: spacing['5xl'] * 2,
    gap: spacing['4xl'],
  },
  actualizada: {
    fontFamily: fonts.bodyRegular,
    fontSize: fontSizes.badge,
    color: colors.textSubtle,
  },
  seccion: {
    gap: spacing.xl,
  },
  tituloSeccion: {
    fontFamily: fonts.headingBold,
    fontSize: fontSizes.md,
    color: colors.text,
  },
  punto: {
    gap: spacing.xs,
  },
  puntoTitulo: {
    fontFamily: fonts.bodySemibold,
    fontSize: fontSizes.sm,
    color: colors.text,
  },
  parrafo: {
    fontFamily: fonts.bodyRegular,
    fontSize: fontSizes.sm,
    lineHeight: fontSizes.sm * 1.55,
    color: colors.textMuted,
  },
  fuerte: {
    fontFamily: fonts.bodySemibold,
    color: colors.text,
  },
  link: {
    fontFamily: fonts.bodySemibold,
    color: colors.brand,
    textDecorationLine: 'underline',
  },
});
