import { Request, Response } from 'express';
import { ParamsDictionary } from 'express-serve-static-core';
import {
  projectService,
  CreateProjectDTO,
  UpdateProjectDTO,
} from '../services/projectService';

/**
 * Refactored Projects Controller:
 * Pure presentation/HTTP handler adhering to SRP.
 * Business orchestration delegated to ProjectService.
 */
const getProjectsByOrgId = async (req: Request, res: Response) => {
  const { orgId } = req;
  const { userId } = req.query;

  if (!userId || typeof userId !== 'string') {
    return res.status(400).json({ message: 'Missing userId' });
  }

  if (!orgId) {
    return res.status(400).json({ message: 'Missing organization ID' });
  }

  try {
    const data = await projectService.getProjectsByOrgAndUser(orgId, userId);
    if (!data) {
      return res.status(404).json({ message: 'Organization not found' });
    }

    return res.json(data);
  } catch (err: any) {
    return res.status(400).json({ message: err.message || err });
  }
};

const createProject = async (
  req: Request<ParamsDictionary, any, CreateProjectDTO>,
  res: Response
) => {
  try {
    const populatedProject = await projectService.createProject(req.body);
    return res.status(201).json(populatedProject);
  } catch (err: any) {
    return res.status(400).json({ message: err.message || err });
  }
};

const getProjectById = async (req: Request, res: Response) => {
  const { userId } = req.query;
  if (!userId || typeof userId !== 'string') {
    return res.status(400).json({ message: 'Missing userId' });
  }

  try {
    const project = await projectService.getProjectById(
      req.params.projectId,
      userId
    );
    if (!project) {
      return res.status(404).json({ message: 'Project not found' });
    }
    return res.json(project);
  } catch (err: any) {
    return res.status(400).json({ message: err.message || err });
  }
};

const updateProject = async (
  req: Request<ParamsDictionary, any, UpdateProjectDTO>,
  res: Response
) => {
  const { projectId } = req.params;

  try {
    const updatedProject = await projectService.updateProject(
      projectId,
      req.body
    );
    if (!updatedProject) {
      return res.status(404).json({ message: 'Project not found' });
    }

    return res.json(updatedProject);
  } catch (err: any) {
    return res.status(400).json({ message: err.message || err });
  }
};

const deleteProject = async (req: Request, res: Response) => {
  const { projectId } = req.params;
  const { orgId } = req.query;

  if (!orgId || typeof orgId !== 'string') {
    return res.status(400).json({ message: 'Missing orgId' });
  }

  try {
    const project = await projectService.deleteProject(projectId, orgId);
    if (!project) {
      return res.status(404).json({ message: 'Project not found' });
    }

    return res.json(project);
  } catch (err: any) {
    return res.status(400).json({ message: err.message || err });
  }
};

export default {
  getProjectsByOrgId,
  createProject,
  getProjectById,
  updateProject,
  deleteProject,
};
