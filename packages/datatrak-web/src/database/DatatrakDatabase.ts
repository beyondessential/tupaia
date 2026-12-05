import type { Knex } from 'knex';
import ClientPgLite from 'knex-pglite';

import { BaseDatabase } from '@tupaia/database';
import { getConnectionConfig } from './getConnectionConfig';

/**
 * Ideally this should stay in the database package, but it has to stay here to avoid build problems
 */
export class DatatrakDatabase extends BaseDatabase {
  constructor(transactingConnection?: Knex.Transaction) {
    super(transactingConnection, { client: ClientPgLite, getConnectionConfig });
  }

  /**
   * @override
   * Custom type parsers are set on the shared PGliteWorker instance when it is created (see
   * getConnectionConfig.ts), before any query can run.
   */
  async setCustomTypeParsers() {}

  async wrapInTransaction<T = unknown>(
    wrappedFunction: (db: DatatrakDatabase) => Promise<T>,
    transactionConfig?: Knex.TransactionConfig,
  ): Promise<T> {
    return await this.connection.transaction<T>(
      transaction => wrappedFunction(new DatatrakDatabase(transaction)),
      transactionConfig,
    );
  }
}
