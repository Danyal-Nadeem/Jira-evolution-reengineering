export type IssueStatusType = 'to do' | 'in progress' | 'in review' | 'done';
export type ProjectColumnType =
  | 'todoIssues'
  | 'inProgressIssues'
  | 'inReviewIssues'
  | 'completedIssues';

export class IssueStatusStrategy {
  private static readonly STATUS_TO_COLUMN_MAP: Record<
    IssueStatusType,
    ProjectColumnType
  > = {
    'to do': 'todoIssues',
    'in progress': 'inProgressIssues',
    'in review': 'inReviewIssues',
    done: 'completedIssues',
  };

  private static readonly COLUMN_TO_STATUS_MAP: Record<
    ProjectColumnType,
    IssueStatusType
  > = {
    todoIssues: 'to do',
    inProgressIssues: 'in progress',
    inReviewIssues: 'in review',
    completedIssues: 'done',
  };

  public static getColumnForStatus(status: IssueStatusType): ProjectColumnType {
    const column = this.STATUS_TO_COLUMN_MAP[status];
    if (!column) {
      throw new Error(`Invalid issue status: ${status}`);
    }
    return column;
  }

  public static getStatusForColumn(column: ProjectColumnType): IssueStatusType {
    const status = this.COLUMN_TO_STATUS_MAP[column];
    if (!status) {
      throw new Error(`Invalid project column: ${column}`);
    }
    return status;
  }

  /**
   * Applies state transition rules for completedAt timestamp.
   * If transitioning TO done/completedIssues, sets completedAt = new Date().
   * If transitioning AWAY from done/completedIssues, clears completedAt = undefined.
   */
  public static calculateCompletionDate(
    sourceStatus: string,
    destinationStatus: string
  ): Date | undefined | null {
    const isDestDone = destinationStatus === 'done' || destinationStatus === 'completedIssues';
    const isSourceDone = sourceStatus === 'done' || sourceStatus === 'completedIssues';

    if (isDestDone && !isSourceDone) {
      return new Date();
    }
    if (!isDestDone && isSourceDone) {
      return undefined;
    }
    return null; // No change needed
  }
}
