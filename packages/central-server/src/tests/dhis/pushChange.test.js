import { describe, it, beforeEach, afterEach, expect, onTestFinished, vi } from 'vitest';
import winston from 'winston';

import { pushChange } from '../../dhis/pushChange';
import { AggregateDataPusher, EventPusher } from '../../dhis/pushers';
import * as GetPusherForEntity from '../../dhis/pushers/entity/getPusherForEntity';
import { TestableApp } from '../testUtilities';

const app = new TestableApp();
const { models } = app;

const ANSWER = models.answer.databaseRecord;
const ENTITY = models.entity.databaseRecord;
const SURVEY_RESPONSE = models.surveyResponse.databaseRecord;

describe('pushChange()', () => {
  describe('Push Handler selection', () => {
    beforeEach(() => {
      vi.spyOn(AggregateDataPusher.prototype, 'push').mockReturnValue(undefined);
      vi.spyOn(EventPusher.prototype, 'push').mockReturnValue(undefined);
      vi.spyOn(GetPusherForEntity, 'getPusherForEntity').mockReturnValue(undefined);
    });

    afterEach(() => {
      AggregateDataPusher.prototype.push.mockRestore();
      EventPusher.prototype.push.mockRestore();
      GetPusherForEntity.getPusherForEntity.mockRestore();
    });

    it('should use an event push handler for an event based survey response', async () => {
      const stub = vi.spyOn(models.surveyResponse, 'checkIsEventBased').mockReturnValue(true);
      onTestFinished(() => stub.mockRestore());

      await pushChange(models, { record_type: SURVEY_RESPONSE });
      expect(EventPusher.prototype.push).to.have.callCount(1);
    });

    it('should use an entity push handler for an entity', async () => {
      await pushChange(models, { record_type: ENTITY });
      expect(GetPusherForEntity.getPusherForEntity).to.have.callCount(1);
    });

    it('should use a data value push handler for a non event based survey response', async () => {
      const stub = vi.spyOn(models.surveyResponse, 'checkIsEventBased').mockReturnValue(false);
      onTestFinished(() => stub.mockRestore());

      await pushChange(models, { record_type: SURVEY_RESPONSE });
      expect(AggregateDataPusher.prototype.push).to.have.callCount(1);
    });

    it('should use a data value push handler for an answer', async () => {
      await pushChange(models, { record_type: ANSWER });
      expect(AggregateDataPusher.prototype.push).to.have.callCount(1);
    });

    it('should return false and log an error if the record type is invalid', async () => {
      const stub = vi.spyOn(winston, 'error').mockImplementation(error => error);
      onTestFinished(() => stub.mockRestore());

      const result = await pushChange(models, { record_type: 'otherType' });
      expect(result).to.be.false;
      expect(winston.error).to.have.callCount(1);
    });
  });
});
