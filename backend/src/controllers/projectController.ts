import type { MediaType, ProjectFilter } from '@geocon/shared';
import type { RequestHandler } from 'express';
import * as mediaService from '../services/projectMediaService.js';
import * as projectService from '../services/projectService.js';
import { detectFileType } from '../utils/fileType.js';

/** `validate` ya convirtió la query al tipo del esquema. */
export const listPublic: RequestHandler = async (req, res) => {
  res.json(await projectService.listPublishedProjects(req.query as unknown as ProjectFilter));
};

export const getPublic: RequestHandler = async (req, res) => {
  res.json({ data: await projectService.getPublishedProject(String(req.params.slug)) });
};

export const list: RequestHandler = async (req, res) => {
  res.json(await projectService.listProjects(req.query as unknown as ProjectFilter));
};

export const get: RequestHandler = async (req, res) => {
  res.json({ data: await projectService.getProject(Number(req.params.id)) });
};

export const create: RequestHandler = async (req, res) => {
  res.status(201).json({ data: await projectService.createProject(req.body) });
};

export const update: RequestHandler = async (req, res) => {
  res.json({ data: await projectService.updateProject(Number(req.params.id), req.body) });
};

export const updateFlags: RequestHandler = async (req, res) => {
  res.json({ data: await projectService.updateProjectFlags(Number(req.params.id), req.body) });
};

export const remove: RequestHandler = async (req, res) => {
  await projectService.deleteProject(Number(req.params.id));
  res.status(204).end();
};

export const uploadMedia: RequestHandler = async (req, res) => {
  // El tipo ya lo verificó el middleware de subida.
  const files = (req.files as Express.Multer.File[]).map(({ buffer }) => ({
    buffer,
    type: detectFileType(buffer)!.type as MediaType,
  }));
  res.status(201).json({ data: await mediaService.uploadMedia(Number(req.params.id), files) });
};

export const addExternalMedia: RequestHandler = async (req, res) => {
  res
    .status(201)
    .json({ data: await mediaService.addExternalMedia(Number(req.params.id), req.body) });
};

export const updateMedia: RequestHandler = async (req, res) => {
  const { id, mediaId } = req.params;
  res.json({ data: await mediaService.updateMedia(Number(id), Number(mediaId), req.body) });
};

export const reorderMedia: RequestHandler = async (req, res) => {
  await mediaService.reorderMedia(Number(req.params.id), req.body.ids);
  res.status(204).end();
};

export const removeMedia: RequestHandler = async (req, res) => {
  const { id, mediaId } = req.params;
  await mediaService.deleteMedia(Number(id), Number(mediaId));
  res.status(204).end();
};
