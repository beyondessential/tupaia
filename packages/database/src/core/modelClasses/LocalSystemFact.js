/**
 * @typedef {import('@tupaia/constants').SyncFact} SyncFact
 * @typedef {import('@tupaia/types').Project} Project
 */

import { SyncFact, SyncDirections } from '@tupaia/constants';
import { DatabaseModel } from '../DatabaseModel';
import { DatabaseRecord } from '../DatabaseRecord';
import { RECORDS } from '../records';
import { generateId } from '../utilities';

export class LocalSystemFactRecord extends DatabaseRecord {
  static databaseRecord = RECORDS.LOCAL_SYSTEM_FACT;
}

export class LocalSystemFactModel extends DatabaseModel {
  static syncDirection = SyncDirections.DO_NOT_SYNC;

  get DatabaseRecordClass() {
    return LocalSystemFactRecord;
  }

  /**
   * @param {SyncFact} key
   * @returns {Promise<string | null | undefined>}
   */
  async get(key) {
    /** @type {LocalSystemFactRecord | null} */
    const result = await this.findOne({ key });
    return result?.value;
  }

  /**
   * @param {SyncFact} key
   * @param {string | null} value
   */
  async set(key, value) {
    await this.updateOrCreate({ key }, { value });
  }

  /**
   * @param {SyncFact} key
   * @param {number} amount
   * @returns {Promise<number | null>}
   */
  async incrementValue(key, amount = 1) {
    /** @type {{ value: number | null }[]} */
    const rowsAffected = await this.database.executeSql(
      `
        UPDATE
          local_system_fact
        SET
          value = value::INTEGER + ?
        WHERE
          key = ?
        RETURNING
          value::INTEGER;
      `,
      [amount, key],
    );

    if (rowsAffected.length === 0) {
      throw new Error(`The local system fact table does not include the fact ${key}`);
    }

    const fact = rowsAffected[0];
    return fact.value;
  }

  /** @param {Project['id']} projectId */
  async addProjectForSync(projectId) {
    if (!projectId) {
      throw new Error('Project ID is required');
    }

    // Add `projectId` to `projectsInSync` array, if not already in it (set semantics)
    await this.database.executeSql(
      `
        INSERT INTO local_system_fact AS fact (id, key, value)
          VALUES (?, ?, jsonb_build_array(?::text)::text)
        ON CONFLICT (key)
          DO UPDATE SET
            value = (
              CASE WHEN coalesce(NULLIF (fact.value, ''), '[]')::jsonb @> EXCLUDED.value::jsonb THEN
                coalesce(NULLIF (fact.value, ''), '[]')::jsonb
              ELSE
                coalesce(NULLIF (fact.value, ''), '[]')::jsonb || EXCLUDED.value::jsonb
              END)::text;
      `,
      [generateId(), SyncFact.PROJECTS_IN_SYNC, projectId],
    );
  }
}
