import type {
  QuestionModel as BaseQuestionModel,
  QuestionRecord as BaseQuestionRecord,
} from '@tupaia/database';
import type { Question } from '@tupaia/types';
import type { Model } from './types';

export interface QuestionRecord extends Question, BaseQuestionRecord {}

export interface QuestionModel extends Model<BaseQuestionModel, Question, QuestionRecord> {}
