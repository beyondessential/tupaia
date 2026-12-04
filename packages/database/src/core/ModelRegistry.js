/**
 * @typedef {import('knex').Knex} Knex
 * @typedef {import('../server/TupaiaDatabase').TupaiaDatabase} TupaiaDatabase
 * @typedef {import('./BaseDatabase').BaseDatabase} BaseDatabase
 * @typedef {import('./DatabaseModel').DatabaseModel} DatabaseModel
 */

import { lowerFirst } from 'es-toolkit/string';
import { modelClasses as baseModelClasses } from './modelClasses';

const MAX_APP_VERSION = '999.999.999';

export class ModelRegistry {
  /**
   * @param {BaseDatabase} database
   * @param {Record<PublicSchemaRecordName, typeof DatabaseModel>} [extraModelClasses]
   */
  constructor(database, extraModelClasses, useNotifiers = false, schemata = null) {
    this.database = database;

    /** @type {Record<PublicSchemaRecordName, typeof DatabaseModel>} */
    this.modelClasses = {
      ...baseModelClasses,
      ...extraModelClasses,
    };

    this.generateModels(schemata);
    if (useNotifiers) {
      this.initialiseNotifiers();
    }
  }

  async closeDatabaseConnections() {
    if (this.database.isSingleton) {
      await this.database.closeConnections();
    }
  }

  generateModels(schemata) {
    // Add models
    for (const [modelName, ModelClass] of Object.entries(this.modelClasses)) {
      // Create a singleton instance of each model, passing through the change handler if there is
      // one statically defined on the ModelClass and this is the singleton (non transacting)
      // database instance
      const modelKey = lowerFirst(modelName);
      const schema = schemata?.[modelKey];
      this[modelKey] = new ModelClass(this.database, schema);
    }
    // Inject other models into each model
    for (const modelName of Object.keys(this.modelClasses)) {
      const modelKey = lowerFirst(modelName);
      for (const otherModelName of Object.keys(this.modelClasses)) {
        const otherModelKey = lowerFirst(otherModelName);
        this[modelKey].otherModels[otherModelKey] = this[otherModelKey];
      }
    }
  }

  /**
   * @param {string} databaseRecord
   * @returns {DatabaseModel}
   */
  getModelForDatabaseRecord(databaseRecord) {
    return Object.values(this).find(model => model.databaseRecord === databaseRecord);
  }

  /**
   * @returns {(DatabaseModel)[]}
   */
  getModels() {
    return Object.values(this).filter(model => Boolean(model.databaseRecord));
  }

  /**
   * @param {string} databaseRecord
   * @returns {string | undefined} modelName
   */
  getModelNameForDatabaseRecord(databaseRecord) {
    const modelEntry = Object.entries(this).find(
      ([, model]) => model.databaseRecord === databaseRecord,
    );
    return modelEntry?.[0];
  }

  addChangeHandlerForCollection(...args) {
    return this.database.addChangeHandlerForCollection(...args);
  }

  /**
   * @param {<ReturnT = unknown, ModelRegistryT extends ModelRegistry = ModelRegistry>(models: ModelRegistryT) => Promise<ReturnT>} wrappedFunction
   * @param {Knex.TransactionConfig} [transactionConfig]
   * @returns {Promise<ReturnT>}
   */
  async wrapInTransaction(wrappedFunction, transactionConfig = {}) {
    return await this.database.wrapInTransaction(async transactingDatabase => {
      const schemata = {};
      await Promise.all(
        Object.keys(this.modelClasses).map(async modelName => {
          const modelKey = lowerFirst(modelName);
          schemata[modelKey] = await this[modelKey].fetchSchema();
        }),
      );
      const transactingModelRegistry = new ModelRegistry(
        transactingDatabase,
        this.modelClasses,
        false,
        schemata,
      );
      return await wrappedFunction(transactingModelRegistry);
    }, transactionConfig);
  }

  /**
   * @param {<ReturnT = unknown, ModelRegistryT extends ModelRegistry = ModelRegistry>(models: ModelRegistryT) => Promise<ReturnT>} wrappedFunction
   * @param {Omit<Knex.TransactionConfig, 'readOnly'>} [transactionConfig]
   * @returns {Promise<ReturnT>}
   */
  async wrapInReadOnlyTransaction(wrappedFunction, transactionConfig = {}) {
    return await this.wrapInTransaction(wrappedFunction, { ...transactionConfig, readOnly: true });
  }

  /**
   * @param {<ReturnT = unknown, ModelRegistryT extends ModelRegistry = ModelRegistry>(models: ModelRegistryT) => Promise<ReturnT>} wrappedFunction
   * @param {Omit<Knex.TransactionConfig, 'isolationLevel'>} [transactionConfig]
   * @returns {Promise<ReturnT>}
   */
  async wrapInRepeatableReadTransaction(wrappedFunction, transactionConfig = {}) {
    return await this.wrapInTransaction(wrappedFunction, {
      ...transactionConfig,
      isolationLevel: 'repeatable read',
    });
  }

  getTypesToSyncWithMeditrak() {
    return Object.values(this)
      .filter(({ meditrakConfig }) => meditrakConfig)
      .map(({ databaseRecord }) => databaseRecord);
  }

  getMinAppVersionByType() {
    return Object.values(this).reduce((result, model) => {
      const { databaseRecord, meditrakConfig } = model;
      const { minAppVersion = MAX_APP_VERSION } = meditrakConfig || {};

      return { ...result, [databaseRecord]: minAppVersion };
    }, {});
  }

  initialiseNotifiers() {
    for (const { databaseRecord, notifiers = [] } of Object.values(this)) {
      for (const notifier of notifiers) {
        this.addChangeHandlerForCollection(databaseRecord, (...args) => notifier(...args, this));
      }
    }
  }

  clearCache() {
    const models = this.getModels();
    for (const model of models) model.clearCache();
  }
}
