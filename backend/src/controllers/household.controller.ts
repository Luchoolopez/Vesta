import { asyncHandler } from '../utils/asyncHandler.js';
import * as householdService from '../services/household.service.js';

export const getMine = asyncHandler(async (req, res) => {
  const household = await householdService.getWithMembers(req.auth!.householdId);
  res.json(household);
});

export const invite = asyncHandler(async (req, res) => {
  const invitacion = await householdService.invite(
    req.auth!.householdId,
    req.auth!.userId,
    req.body,
  );
  res.status(201).json(invitacion);
});

export const listInvitations = asyncHandler(async (req, res) => {
  res.json(await householdService.listInvitations(req.auth!.householdId));
});

export const cancelInvitation = asyncHandler(async (req, res) => {
  const invitacion = await householdService.cancelInvitation(
    req.auth!.householdId,
    Number(req.params.id),
  );
  res.json(invitacion);
});

export const acceptInvitation = asyncHandler(async (req, res) => {
  const household = await householdService.acceptInvitation(req.auth!.userId, req.body.codigo);
  res.json(household);
});

export const previewInvitation = asyncHandler(async (req, res) => {
  res.json(await householdService.previewInvitation(req.auth!.userId, String(req.query.codigo)));
});

export const rejectInvitation = asyncHandler(async (req, res) => {
  res.json(await householdService.rejectInvitation(req.body.codigo));
});

export const myInvitations = asyncHandler(async (req, res) => {
  res.json(await householdService.myInvitations(req.auth!.userId));
});

export const removeMember = asyncHandler(async (req, res) => {
  const hogar = await householdService.removeMember(
    req.auth!.householdId,
    req.auth!.userId,
    Number(req.params.id),
  );
  res.json(hogar);
});

export const leaveHousehold = asyncHandler(async (req, res) => {
  res.json(await householdService.leaveHousehold(req.auth!.userId));
});
