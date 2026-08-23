import { Resend } from 'resend';
import { config, isDev } from '../config/config.js';

let cliente: Resend | null = null;

function getCliente(): Resend | null {
  if (!config.mail.apiKey) return null;
  cliente ??= new Resend(config.mail.apiKey);
  return cliente;
}

export interface MailAEnviar {
  para: string;
  asunto: string;
  html: string;
  texto: string;
}

/**
 * Manda un mail y devuelve si salió.
 *
 * **Nunca tira**: quien lo llama no debe cambiar su respuesta según si el mail
 * salió o no. En el flujo de recuperación eso es lo que evita que alguien
 * pueda averiguar qué direcciones tienen cuenta probando y mirando el error.
 *
 * ⚠️ Con el plan gratuito de Resend y **sin dominio verificado**, la API solo
 * acepta enviar a la casilla dueña de la cuenta. A cualquier otra dirección
 * responde 403 y el mail no llega. Por eso, cuando falla en desarrollo, el
 * contenido se escribe en la consola: es la única forma de seguir probando el
 * flujo hasta que haya un dominio.
 */
export async function enviarMail(mail: MailAEnviar): Promise<boolean> {
  const resend = getCliente();

  if (!resend) {
    console.warn('📭 Mail no enviado: falta RESEND_API_KEY');
    volcarEnConsola(mail, 'sin API key');
    return false;
  }

  try {
    const { error } = await resend.emails.send({
      from: config.mail.from,
      to: mail.para,
      subject: mail.asunto,
      html: mail.html,
      text: mail.texto,
    });

    if (error) {
      console.error(`📭 Resend rechazó el mail a ${mail.para}:`, error.message);
      volcarEnConsola(mail, error.message);
      return false;
    }

    return true;
  } catch (err) {
    console.error('📭 Error inesperado mandando mail:', err);
    volcarEnConsola(mail, 'excepción');
    return false;
  }
}

/**
 * Escribe el mail en la consola cuando no se pudo enviar.
 *
 * Solo en desarrollo: en producción esto filtraría códigos de recuperación a
 * los logs del servidor, que es exactamente lo que no queremos.
 */
function volcarEnConsola(mail: MailAEnviar, motivo: string): void {
  if (!isDev) return;

  console.log(
    [
      '',
      '──────────────────────────────────────────────',
      `📧 MAIL NO ENVIADO (${motivo}) — contenido para probar:`,
      `   Para: ${mail.para}`,
      `   Asunto: ${mail.asunto}`,
      '',
      mail.texto,
      '──────────────────────────────────────────────',
      '',
    ].join('\n'),
  );
}
