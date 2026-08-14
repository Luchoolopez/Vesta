import type { CorsOptions } from 'cors';
import { config } from './config.js';

/**
 * En dev permitimos cualquier origen (la app Expo se conecta desde la IP LAN
 * del celular, que cambia). En prod, restringir a CLIENT_URL.
 */
export const corsOptions: CorsOptions = {
  origin: config.clientUrl === '*' ? true : config.clientUrl.split(','),
  credentials: true,
};
