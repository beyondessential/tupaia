import log from 'winston';

import { getSnapshotTableName, SYNC_SESSION_DIRECTION } from '@tupaia/sync';
import { type DatabaseModel, SqlQuery, type TupaiaDatabase } from '@tupaia/database';

import type { SyncServerConfig } from '../types';

type SnapshotOutgoingChangesResult = {
  maxId: string;
  count: string;
};

export const snapshotOutgoingChanges = async (
  database: TupaiaDatabase,
  models: DatabaseModel[],
  since: number,
  sessionId: string,
  deviceId: string,
  config: SyncServerConfig,
  includeProjectIds: string[],
  excludeProjectIds: string[] = [],
): Promise<number> => {
  let fromId = '';
  let totalCount = 0;
  const snapshotTableName = getSnapshotTableName(sessionId);
  const CHUNK_SIZE = config.maxRecordsPerSnapshotChunk;
  // Records this device pushed are skipped, as it already has them. Except in a full pull (since -1),
  // where the device has no data: it may have been wiped (e.g. on logging in as someone else) and
  // kept its device ID. Skipping them then would lose them, and fail the pull on other records that
  // reference them (TUP-3161)
  const avoidRepull = config.lookupTable.avoidRepull && Boolean(deviceId) && since !== -1;
  const recordTypes = models.map(m => m.databaseRecord);

  if (config.pauseSnapshotProcess) {
    await config.pauseSnapshotProcess();
  }

  // If there are excluded project ids, it means this is not an initial sync and just a new selected project
  // we don't have to resync the non-project data because they should have been synced in the initial sync
  const shouldSyncNonProjectData = excludeProjectIds.length === 0;

  while (fromId != null) {
    const [{ maxId, count }] = (await database.executeSql(
      `
      WITH inserted AS (
        INSERT INTO ${snapshotTableName} (
          sync_lookup_id,
          direction,
          record_type,
          record_id,
          saved_at_sync_tick,
          data,
          is_deleted
        )
        SELECT
          id,
          '${SYNC_SESSION_DIRECTION.OUTGOING}',
          record_type,
          record_id,
          updated_at_sync_tick,
          data,
          is_deleted
        FROM
          sync_lookup
        WHERE updated_at_sync_tick > ?
        ${fromId ? 'AND id > ?' : ''}
        AND (
          ${shouldSyncNonProjectData ? 'project_ids IS NULL OR' : ''}
          (
            (project_ids::text[] && ${SqlQuery.array(includeProjectIds)})

            -- excluded project ids are projects that have already been synced
            -- if a record belongs to both included and excluded project ids, it is already synced,
            -- so we don't need to resync it
            ${
              excludeProjectIds.length > 0
                ? `
              AND
              (NOT (project_ids::text[] && ${SqlQuery.array(excludeProjectIds)}))
            `
                : ''
            }

          )
        )
        AND record_type IN ${SqlQuery.record(recordTypes)}
        ${since === -1 ? 'AND is_deleted IS FALSE' : ''}
        ${
          avoidRepull
            ? 'AND (pushed_by_device_id <> ? OR pushed_by_device_id IS NULL)'
            : ''
        }
        ORDER BY id
        LIMIT ?
        RETURNING sync_lookup_id
      )
      SELECT
        MAX(sync_lookup_id) as "maxId",
        COUNT(*) as "count"
      FROM inserted;
    `,
      [
        since,
        ...(fromId ? [fromId] : []),
        ...includeProjectIds,
        ...(excludeProjectIds.length > 0 ? excludeProjectIds : []),
        ...recordTypes,
        ...(avoidRepull ? [deviceId] : []),
        CHUNK_SIZE,
      ],
    )) as SnapshotOutgoingChangesResult[];

    const chunkCount = parseInt(count, 10); // count should always default to '0'

    fromId = maxId;
    totalCount += chunkCount;
  }

  log.info('snapshotOutgoingChangesFromSyncLookup.countedAll', {
    count: totalCount,
    since,
    sessionId,
    deviceId,
  });

  return totalCount;
};
