import mongoose, { Types } from 'mongoose';
import ProjectHistory, { History } from '../models/projectHistory';
import { appEvents } from '../events/eventEmitter';
import {
  ISSUE_EVENTS,
  IssueCreatedPayload,
  IssueUpdatedPayload,
  IssueDeletedPayload,
  IssueStatusChangedPayload,
} from '../events/issueEvents';

/**
 * ProjectHistoryService acts as an Observer.
 * It listens to issue lifecycle events and asynchronously persists audit history.
 */
export class ProjectHistoryService {
  constructor() {
    this.registerEventListeners();
  }

  private registerEventListeners() {
    appEvents.on(ISSUE_EVENTS.CREATED, (payload: IssueCreatedPayload) => {
      this.handleIssueCreated(payload).catch((err) =>
        console.error('Error logging issue creation history:', err)
      );
    });

    appEvents.on(ISSUE_EVENTS.UPDATED, (payload: IssueUpdatedPayload) => {
      this.handleIssueUpdated(payload).catch((err) =>
        console.error('Error logging issue update history:', err)
      );
    });

    appEvents.on(ISSUE_EVENTS.DELETED, (payload: IssueDeletedPayload) => {
      this.handleIssueDeleted(payload).catch((err) =>
        console.error('Error logging issue deletion history:', err)
      );
    });

    appEvents.on(ISSUE_EVENTS.STATUS_CHANGED, (payload: IssueStatusChangedPayload) => {
      this.handleIssueStatusChanged(payload).catch((err) =>
        console.error('Error logging issue status change history:', err)
      );
    });
  }

  public async handleIssueCreated({ issue, userId }: IssueCreatedPayload) {
    const projectHistory = await ProjectHistory.findOne({
      projectId: issue.project,
    });
    if (!projectHistory) return;

    const historyEntry: History = {
      issueId: (issue as any)._id,
      issueTitle: issue.title,
      user: new mongoose.Types.ObjectId(userId),
      mutation: 'create',
      date: new Date(),
      isDeleted: false,
    };

    projectHistory.history = [historyEntry, ...projectHistory.history];
    await projectHistory.save();
  }

  public async handleIssueUpdated({ issue, userId, updatedFields }: IssueUpdatedPayload) {
    const projectHistory = await ProjectHistory.findOne({
      projectId: issue.project,
    });
    if (!projectHistory) return;

    const historyEntry: History = {
      issueId: (issue as any)._id,
      issueTitle: issue.title,
      user: new mongoose.Types.ObjectId(userId),
      mutation: 'update',
      updatedFields,
      date: new Date(),
      isDeleted: false,
    };

    projectHistory.history = [historyEntry, ...projectHistory.history];
    await projectHistory.save();
  }

  public async handleIssueStatusChanged({ issue, userId }: IssueStatusChangedPayload) {
    const projectHistory = await ProjectHistory.findOne({
      projectId: issue.project,
    });
    if (!projectHistory) return;

    const historyEntry: History = {
      issueId: (issue as any)._id,
      issueTitle: issue.title,
      user: new mongoose.Types.ObjectId(userId),
      mutation: 'update',
      updatedFields: ['status'],
      date: new Date(),
      isDeleted: false,
    };

    projectHistory.history = [historyEntry, ...projectHistory.history];
    await projectHistory.save();
  }

  public async handleIssueDeleted({
    issueId,
    issueTitle,
    projectId,
    userId,
  }: IssueDeletedPayload) {
    const projectHistory = await ProjectHistory.findOne({ projectId });
    if (!projectHistory) return;

    const historyEntry: History = {
      issueId,
      issueTitle,
      user: new mongoose.Types.ObjectId(userId),
      mutation: 'delete',
      date: new Date(),
      isDeleted: true,
    };

    projectHistory.history = [historyEntry, ...projectHistory.history].map((item) => {
      if (item.issueId.equals(issueId)) {
        return {
          ...item,
          isDeleted: true,
        };
      }
      return item;
    });

    await projectHistory.save();
  }
}

export const projectHistoryService = new ProjectHistoryService();
