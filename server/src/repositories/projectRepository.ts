import mongoose, { Types } from 'mongoose';
import Project, { IProject } from '../models/projects';
import Organization from '../models/organizations';
import Issue from '../models/issues';
import ProjectHistory from '../models/projectHistory';
import User from '../models/users';
import { PopulatedProject } from '../types/mongoose';

export class ProjectRepository {
  public async findProjectById(projectId: string | Types.ObjectId, memberUserId?: string) {
    const query: any = { _id: projectId };
    if (memberUserId) {
      query.members = memberUserId;
    }
    return Project.findOne(query)
      .populate({
        path: 'members',
        select: '-password',
      })
      .populate('todoIssues')
      .populate('inReviewIssues')
      .populate('inProgressIssues')
      .populate('completedIssues');
  }

  public async createProject(data: Partial<IProject>) {
    const project = new Project(data);
    return project.save();
  }

  public async updateProject(projectId: string | Types.ObjectId, updateData: any) {
    return Project.findOneAndUpdate({ _id: projectId }, updateData, {
      new: true,
      runValidators: true,
    })
      .populate({
        path: 'members',
        select: '-password',
      })
      .populate('todoIssues')
      .populate('inReviewIssues')
      .populate('inProgressIssues')
      .populate('completedIssues');
  }

  public async deleteProjectById(projectId: string | Types.ObjectId) {
    return Project.findByIdAndDelete(projectId);
  }

  public async addIssueToColumn(
    projectId: string | Types.ObjectId,
    columnName: string,
    issueId: Types.ObjectId,
    position?: number
  ) {
    if (position !== undefined && !isNaN(position)) {
      return Project.findOneAndUpdate(
        { _id: projectId },
        {
          $push: {
            [columnName]: {
              $each: [issueId],
              $position: Number(position),
            },
          },
        }
      );
    }

    return Project.findOneAndUpdate(
      { _id: projectId },
      {
        $push: {
          [columnName]: issueId,
        },
      }
    );
  }

  public async removeIssueFromAllColumns(
    projectId: string | Types.ObjectId,
    issueId: Types.ObjectId
  ) {
    return Project.findOneAndUpdate(
      { _id: projectId },
      {
        $pull: {
          todoIssues: issueId,
          inProgressIssues: issueId,
          inReviewIssues: issueId,
          completedIssues: issueId,
        },
      }
    );
  }

  public async removeIssueFromColumn(
    projectId: string | Types.ObjectId,
    columnName: string,
    issueId: Types.ObjectId
  ) {
    return Project.findOneAndUpdate(
      { _id: projectId },
      {
        $pull: {
          [columnName]: issueId,
        },
      }
    );
  }

  public async findOrganizationWithProjects(orgId: string | Types.ObjectId) {
    return Organization.findOne({ _id: orgId }).populate<{
      projects: PopulatedProject[];
    }>({
      path: 'projects',
      populate: [
        { path: 'members', select: '-password' },
        { path: 'todoIssues' },
        { path: 'inProgressIssues' },
        { path: 'inReviewIssues' },
        { path: 'completedIssues' },
      ],
    });
  }

  public async linkProjectToOrganization(orgId: string | Types.ObjectId, projectId: Types.ObjectId) {
    return Organization.findOneAndUpdate(
      { _id: orgId },
      {
        $push: {
          projects: projectId,
        },
      }
    );
  }

  public async unlinkProjectFromOrganization(orgId: string | Types.ObjectId, projectId: string | Types.ObjectId) {
    return Organization.updateOne(
      { _id: orgId },
      { $pull: { projects: projectId } }
    );
  }

  public async cascadeDeleteProjectDependencies(projectId: string | Types.ObjectId) {
    const p1 = Issue.deleteMany({ project: projectId });
    const p2 = ProjectHistory.findOneAndDelete({ projectId });
    return Promise.all([p1, p2]);
  }
}

export const projectRepository = new ProjectRepository();
