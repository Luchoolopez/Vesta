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
