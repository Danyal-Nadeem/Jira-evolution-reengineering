import { Types } from 'mongoose';
import { IIssue } from '../models/issues';

export const ISSUE_EVENTS = {
  CREATED: 'issue:created',
  UPDATED: 'issue:updated',
  DELETED: 'issue:deleted',
  STATUS_CHANGED: 'issue:status_changed',
} as const;

export type IssueCreatedPayload = {
  issue: IIssue;
  userId: string | Types.ObjectId;
};

export type IssueUpdatedPayload = {
  issue: IIssue;
  userId: string | Types.ObjectId;
  updatedFields?: string[];
};

export type IssueDeletedPayload = {
  issueId: Types.ObjectId;
  issueTitle: string;
  projectId: Types.ObjectId;
  userId: string | Types.ObjectId;
};

export type IssueStatusChangedPayload = {
  issue: IIssue;
  source: string;
  destination: string;
  userId: string | Types.ObjectId;
};
