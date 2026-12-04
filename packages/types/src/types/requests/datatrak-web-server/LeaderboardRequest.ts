import type { KeysToCamelCase } from '../../../utils/casing';
import type { LeaderboardItem } from '../../models-extra';

export type Params = Record<string, never>;

export type ResBody = KeysToCamelCase<LeaderboardItem>[];
export type ReqBody = Record<string, never>;
export type ReqQuery = {
  projectId?: string;
};
