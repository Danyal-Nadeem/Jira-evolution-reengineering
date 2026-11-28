import mongoose, { Types } from 'mongoose';
import Issue, { IIssue } from '../models/issues';

export class IssueRepository {
  public async create(issueData: Partial<IIssue>): Promise<IIssue & { _id: Types.ObjectId }> {
    const newIssue = new Issue(issueData);
    return (await newIssue.save()) as IIssue & { _id: Types.ObjectId };
  }

  public async findById(id: string | Types.ObjectId, projectId?: string | Types.ObjectId) {
    const query: Record<string, any> = { _id: id };
    if (projectId) {
      query.project = projectId;
    }
    return Issue.findOne(query);
  }

  public async deleteById(id: string | Types.ObjectId) {
    return Issue.findByIdAndDelete(id);
  }

  public async save(issueDocument: any) {
    return issueDocument.save();
  }
}

export const issueRepository = new IssueRepository();
