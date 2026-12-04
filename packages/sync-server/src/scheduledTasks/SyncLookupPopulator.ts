import log from 'winston';

import { ScheduledTask } from '@tupaia/server-utils';
import type { CentralSyncManager } from '../sync';
import type { SyncServerModelRegistry } from '../types';

export class SyncLookupPopulator extends ScheduledTask {
  private syncManager: CentralSyncManager;

  constructor(models: SyncServerModelRegistry, syncManager: CentralSyncManager) {
    super(models, 'SyncLookupPopulator', '*/20 * * * * *');
    this.syncManager = syncManager;
  }

  async run() {
    log.info('SyncLookupPopulator.run(): updating lookup table');
    await this.syncManager.updateLookupTable();
  }
}
