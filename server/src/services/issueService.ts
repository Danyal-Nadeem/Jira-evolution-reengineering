import mongoose, { Types } from 'mongoose';
import { IIssue } from '../models/issues';
import { issueRepository } from '../repositories/issueRepository';
import { projectRepository } from '../repositories/projectRepository';
import { IssueStatusStrategy, IssueStatusType, ProjectColumnType } from '../strategies/issueStatusStrategy';
import { appEvents } from '../events/eventEmitter';
import { ISSUE_EVENTS } from '../events/issueEvents';
import '../services/projectHistoryService'; // Ensures listeners are registered

export type CreateIssueDTO = {
  project: string;
  title: string;
  type: 'task' | 'story' | 'bug';
  priority: 'low' | 'medium' | 'high';
  status: IssueStatusType;
  reporter: string;
  isDemo?: boolean;
};

export type UpdateIssueDTO = {
  type: 'task' | 'story' | 'bug';
  priority: 'low' | 'medium' | 'high';
  status: IssueStatusType;
  title: string;
  description: string | undefined;
  reporter: string;
  assignee: string | undefined;
  dueDate: string | undefined;
  updatedFields: string[];
  userId: string;
};

export type UpdateIssueStatusDTO = {
  source: ProjectColumnType;
  destination: ProjectColumnType;
  destinationIndex: number;
  userId: string;
};

export class IssueService {
  public async createIssue(dto: CreateIssueDTO) {
    const column = IssueStatusStrategy.getColumnForStatus(dto.status);

    const issueData: Partial<IIssue> = {
      ...dto,
      project: new mongoose.Types.ObjectId(dto.project),
      reporter: new mongoose.Types.ObjectId(dto.reporter),
      completedAt: dto.status === 'done' ? new Date() : undefined,
      expireAt: dto.isDemo ? new Date(Date.now() + 1000 * 60 * 60 * 12.5) : undefined,
    };

    const savedIssue = await issueRepository.create(issueData);

    // Update parent project column
    await projectRepository.addIssueToColumn(dto.project, column, savedIssue._id);

    // Emit event for decoupled audit logging (Observer Pattern)
    appEvents.emit(ISSUE_EVENTS.CREATED, {
      issue: savedIssue,
      userId: dto.reporter,
    });

    return savedIssue;
  }

  public async getIssueById(issueId: string, projectId: string) {
    return issueRepository.findById(issueId, projectId);
  }

  public async deleteIssue(issueId: string, userId: string) {
    const issue = await issueRepository.deleteById(issueId);
    if (!issue) {
      return null;
    }

    // Remove issue from all project columns
    await projectRepository.removeIssueFromAllColumns(issue.project, issue._id);

    // Emit event for decoupled audit logging (Observer Pattern)
    appEvents.emit(ISSUE_EVENTS.DELETED, {
      issueId: issue._id,
      issueTitle: issue.title,
      projectId: issue.project,
      userId,
    });

    return issue;
  }

  public async updateIssue(issueId: string, dto: UpdateIssueDTO) {
    const issue = await issueRepository.findById(issueId);
    if (!issue) {
      return null;
    }

    const sourceStatus = issue.status;
    const destinationStatus = dto.status;

    // Apply mutation
    issue.type = dto.type;
    issue.priority = dto.priority;
    issue.status = dto.status;
    issue.title = dto.title;
    issue.description = dto.description;
    issue.reporter = new mongoose.Types.ObjectId(dto.reporter);
    issue.assignee = dto.assignee ? new mongoose.Types.ObjectId(dto.assignee) : undefined;
    issue.dueDate = dto.dueDate ? new Date(dto.dueDate) : undefined;

    // Lifecycle completion date calculation
    const completionChange = IssueStatusStrategy.calculateCompletionDate(
      sourceStatus,
      destinationStatus
    );
    if (completionChange !== null) {
      issue.completedAt = completionChange;
    }

    await issueRepository.save(issue);

    // Reorganize project columns if status changed
    if (sourceStatus !== destinationStatus) {
      const sourceCol = IssueStatusStrategy.getColumnForStatus(sourceStatus as IssueStatusType);
      const destCol = IssueStatusStrategy.getColumnForStatus(destinationStatus);

      await projectRepository.removeIssueFromColumn(issue.project, sourceCol, issue._id);
      await projectRepository.addIssueToColumn(issue.project, destCol, issue._id);
    }

    // Emit event for decoupled audit logging (Observer Pattern)
    appEvents.emit(ISSUE_EVENTS.UPDATED, {
      issue,
      userId: dto.userId,
      updatedFields: dto.updatedFields,
    });

    return issue;
  }

  public async updateIssueStatus(issueId: string, dto: UpdateIssueStatusDTO) {
    const issue = await issueRepository.findById(issueId);
    if (!issue) {
      return null;
    }

    const newStatus = IssueStatusStrategy.getStatusForColumn(dto.destination);
    const oldStatus = issue.status;

    issue.status = newStatus;

    // Lifecycle completion date calculation
    const completionChange = IssueStatusStrategy.calculateCompletionDate(dto.source, dto.destination);
    if (completionChange !== null) {
      issue.completedAt = completionChange;
    }

    await issueRepository.save(issue);

    // Reorder/move between columns in project
    await projectRepository.removeIssueFromColumn(issue.project, dto.source, issue._id);
    await projectRepository.addIssueToColumn(
      issue.project,
      dto.destination,
      issue._id,
      dto.destinationIndex
    );

    // Emit event for decoupled audit logging (Observer Pattern)
    appEvents.emit(ISSUE_EVENTS.STATUS_CHANGED, {
      issue,
      source: dto.source,
      destination: dto.destination,
      userId: dto.userId,
    });

    return issue;
  }

  public async getAllIssuesForUser(orgId: string, userId: string) {
    const organization = await projectRepository.findOrganizationWithProjects(orgId);
    if (!organization) {
      return null;
    }

    const filteredProjects = organization.projects.filter((project: any) =>
      project.members.some((memberId: any) => memberId.toString() === userId)
    );

    let allIssues: any[] = [];
    filteredProjects.forEach((project: any) => {
      allIssues = allIssues.concat(
        project.todoIssues,
        project.inProgressIssues,
        project.inReviewIssues,
        project.completedIssues
      );
    });

    return allIssues;
  }
}

export const issueService = new IssueService();
