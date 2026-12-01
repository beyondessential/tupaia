import type {
  FeedItemModel as BaseFeedItemModel,
  FeedItemRecord as BaseFeedItemRecord,
} from '@tupaia/database';
import type { FeedItem, NullableKeysToOptional } from '@tupaia/types';
import type { Model } from './types';

export interface FeedItemRecord extends FeedItem, Omit<BaseFeedItemRecord, 'creation_date'> {
  getData: () => Promise<NullableKeysToOptional<FeedItem>>;
}

export interface FeedItemModel extends Model<BaseFeedItemModel, FeedItem, FeedItemRecord> {}
