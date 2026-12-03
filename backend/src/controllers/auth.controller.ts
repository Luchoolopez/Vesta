import { asyncHandler } from '../utils/asyncHandler.js';
import * as authService from '../services/auth.service.js';

export const register = asyncHandler(async (req, res) => {
  const result = await authService.register(req.body);
  res.status(201).json(result);
});

export const login = asyncHandler(async (req, res) => {
  const result = await authService.login(req.body);
  res.json(result);
});

export const google = asyncHandler(async (req, res) => {
  const result = await authService.loginConGoogle(req.body.idToken);
  // 201 si se creó la cuenta recién, igual que el registro.
  res.status(result.nuevo ? 201 : 200).json(result);
});

export const refresh = asyncHandler(async (req, res) => {
  const result = await authService.refresh(req.body.refreshToken);
  res.json(result);
});

export const me = asyncHandler(async (req, res) => {
  res.json(await authService.me(req.auth!.userId));
});

export const updateMe = asyncHandler(async (req, res) => {
  res.json(await authService.updateMe(req.auth!.userId, req.body));
});

export const forgotPassword = asyncHandler(async (req, res) => {
  await authService.requestPasswordReset(req.body.email);
  // Siempre 200: la respuesta no debe delatar si el email tiene cuenta.
  res.json({ mensaje: 'Si esa dirección tiene cuenta, te llega un código en unos minutos.' });
});

export const resetPassword = asyncHandler(async (req, res) => {
  await authService.resetPassword(req.body);
  res.json({ mensaje: 'Contraseña actualizada' });
});

export const deleteAccount = asyncHandler(async (req, res) => {
  res.json(await authService.deleteAccount(req.auth!.userId, req.body));
});
