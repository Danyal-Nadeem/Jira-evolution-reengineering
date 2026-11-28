import { Request, Response } from 'express';
import { ParamsDictionary } from 'express-serve-static-core';
import {
  issueService,
  CreateIssueDTO,
  UpdateIssueDTO,
  UpdateIssueStatusDTO,
} from '../services/issueService';

/**
 * Clean & Refactored Controller:
 * Adheres strictly to the Single Responsibility Principle (SRP).
 * Only handles HTTP request parsing, status codes, and delegation to the Service Layer.
 */
const createIssue = async (
  req: Request<ParamsDictionary, any, CreateIssueDTO>,
  res: Response
) => {
  try {
    const savedIssue = await issueService.createIssue(req.body);
    return res.status(201).json(savedIssue);
  } catch (err: any) {
    return res.status(400).json({ message: err.message || err });
  }
};

const getIssueById = async (req: Request, res: Response) => {
  try {
    const { projectId } = req.query;
    if (!projectId || typeof projectId !== 'string') {
      return res.status(400).json({ message: 'Missing projectId' });
    }

    const issue = await issueService.getIssueById(req.params.issueId, projectId);
    if (!issue) {
      return res.status(404).json({ message: 'Issue not found' });
    }
    return res.json(issue);
  } catch (err: any) {
    return res.status(400).json({ message: err.message || err });
  }
};

const deleteIssue = async (req: Request, res: Response) => {
  try {
    const { userId } = req.query;
    if (!userId || typeof userId !== 'string') {
      return res.status(400).json({ message: 'Missing userId' });
    }

    const deletedIssue = await issueService.deleteIssue(req.params.issueId, userId);
    if (!deletedIssue) {
      return res.status(404).json({ message: 'Issue not found' });
    }

    return res.json(deletedIssue);
  } catch (err: any) {
    return res.status(400).json({ message: err.message || err });
  }
};

const updateIssue = async (
  req: Request<ParamsDictionary, any, UpdateIssueDTO>,
  res: Response
) => {
  try {
    const updatedIssue = await issueService.updateIssue(req.params.issueId, req.body);
    if (!updatedIssue) {
      return res.status(404).json({ message: 'Issue not found' });
    }

    return res.json(updatedIssue);
  } catch (err: any) {
    return res.status(400).json({ message: err.message || err });
  }
};

const updateIssueStatus = async (
  req: Request<ParamsDictionary, any, UpdateIssueStatusDTO>,
  res: Response
) => {
  try {
    const updatedIssue = await issueService.updateIssueStatus(
      req.params.issueId,
      req.body
    );
    if (!updatedIssue) {
      return res.status(404).json({ message: 'Issue not found' });
    }

    return res.json(updatedIssue);
  } catch (err: any) {
    return res.status(400).json({ message: err.message || err });
  }
};

const getAllIssues = async (req: Request, res: Response) => {
  const { orgId, userId } = req.query;

  if (!orgId || typeof orgId !== 'string') {
    return res.status(400).json({ message: 'Missing orgId' });
  }

  if (!userId || typeof userId !== 'string') {
    return res.status(400).json({ message: 'Missing userId' });
  }

  try {
    const allIssues = await issueService.getAllIssuesForUser(orgId, userId);
    if (!allIssues) {
      return res.status(404).json({ message: 'Organization not found' });
    }

    return res.json(allIssues);
  } catch (err: any) {
    return res.status(400).json({ message: err.message || err });
  }
};

export default {
  createIssue,
  getIssueById,
  deleteIssue,
  updateIssue,
  updateIssueStatus,
  getAllIssues,
};
