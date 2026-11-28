import mongoose, { Types } from 'mongoose';
import { projectRepository } from '../repositories/projectRepository';
import ProjectHistory from '../models/projectHistory';
import User from '../models/users';
import { getIssuesLast7Days } from '../utils/getIssuesLast7Days';

export type CreateProjectDTO = {
  name: string;
  orgId: string;
  userId: string;
  description: string;
  category: 'business' | 'marketing' | 'software';
  isDemo?: boolean;
};

export type UpdateProjectDTO = {
  name: string;
  description: string;
  category: 'business' | 'marketing' | 'software';
};

export class ProjectService {
  public async getProjectsByOrgAndUser(orgId: string, userId: string) {
    const organization = await projectRepository.findOrganizationWithProjects(orgId);
    if (!organization) {
      return null;
    }

    const filteredProjects = organization.projects.filter((project) =>
      project.members.some((member) => member._id.toString() === userId)
    );

    const issuesLast7Days = getIssuesLast7Days(filteredProjects);
    return {
      projects: filteredProjects,
      createdIssuesLast7Days: issuesLast7Days.createdIssuesLast7Days,
      completedIssuesLast7Days: issuesLast7Days.completedIssuesLast7Days,
    };
  }

  public async createProject(dto: CreateProjectDTO) {
    const newProject = await projectRepository.createProject({
      name: dto.name,
      members: [new mongoose.Types.ObjectId(dto.userId)],
      description: dto.description,
      category: dto.category,
      expireAt: dto.isDemo ? new Date(Date.now() + 1000 * 60 * 60 * 12.5) : undefined,
    });

    // Initialize Project History
    const newProjectHistory = new ProjectHistory({
      projectId: newProject._id,
      history: [],
      expireAt: dto.isDemo ? new Date(Date.now() + 1000 * 60 * 60 * 12.5) : undefined,
    });
    await newProjectHistory.save();

    // Update user onboarding state
    await User.findOneAndUpdate({ _id: dto.userId }, { completedWelcome: true });

    // Link project to organization
    await projectRepository.linkProjectToOrganization(dto.orgId, newProject._id);

    return newProject.populate({
      path: 'members',
      select: '-password',
    });
  }

  public async getProjectById(projectId: string, userId: string) {
    return projectRepository.findProjectById(projectId, userId);
  }

  public async updateProject(projectId: string, dto: UpdateProjectDTO) {
    return projectRepository.updateProject(projectId, dto);
  }

  public async deleteProject(projectId: string, orgId: string) {
    const project = await projectRepository.deleteProjectById(projectId);
    if (!project) {
      return null;
    }

    await Promise.all([
      projectRepository.unlinkProjectFromOrganization(orgId, projectId),
      projectRepository.cascadeDeleteProjectDependencies(projectId),
    ]);

    return project;
  }
}

export const projectService = new ProjectService();
