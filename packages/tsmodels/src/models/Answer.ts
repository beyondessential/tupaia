import type { AnswerModel as BaseAnswerModel, AnswerRecord as BaseAnswerRecord } from '@tupaia/database';
import type { Answer } from '@tupaia/types';
import type { Model } from './types';

export interface AnswerRecord extends Answer, BaseAnswerRecord {}

export interface AnswerModel extends Model<BaseAnswerModel, Answer, AnswerRecord> {}
