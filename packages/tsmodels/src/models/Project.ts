import type { AccessPolicy } from '@tupaia/access-policy';
import type { Project } from '@tupaia/types';
import type {
  ProjectModel as BaseProjectModel,
  ProjectRecord as BaseProjectRecord,
} from '@tupaia/database';
import type { Model } from './types';

export interface ProjectRecord extends Project, BaseProjectRecord {}

export interface ProjectModel extends Model<BaseProjectModel, Project, ProjectRecord> {
  getAccessibleProjects: (accessPolicy: AccessPolicy) => Promise<ProjectRecord[]>;
}
