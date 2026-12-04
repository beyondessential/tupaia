/** @typedef {import('knex').Knex} Knex */

import { types as pgTypes } from 'pg';
import winston from 'winston';
import autobind from 'react-autobind';

import { Multilock } from '@tupaia/utils';

import { BaseDatabase } from '../core';
import { DatabaseChangeChannel } from './DatabaseChangeChannel';
import { getConnectionConfig } from './getConnectionConfig';

export class TupaiaDatabase extends BaseDatabase {
  static IS_CHANGE_HANDLER_SUPPORTED = true;

  /**
   * @privateRemarks
   * No math here, just hand-tuned to be as low as possible while keeping all the tests passing.
   */
  static #handlerDebounceDurationMs = 250;

  /**
   * @param {Knex.Transaction} [transactingConnection]
   * @param {DatabaseChangeChannel} [transactingChangeChannel]
   */
  constructor(transactingConnection, transactingChangeChannel) {
    super(transactingConnection, {
      client: 'pg',
      getConnectionConfig,
      // Knex defaults to { min: 2, max: 10 }. With several pools per server process, the min-2
      // floor holds dozens of idle connections open per app server (including old servers
      // mid-redeploy), so let idle pools drain to zero.
      pool: { min: 0, max: 10 },
    });

    autobind(this);

    this.changeHandlers = {};
    this.handlerLock = new Multilock();
    this.transactingChangeChannel = transactingChangeChannel;
    this.changeChannel = null; // changeChannel is lazily instantiated - not every database needs it
    this.changeChannelPromise = null;
  }

  /** @override */
  async setCustomTypeParsers() {
    // turn off parsing of timestamp (not timestamptz), so that it stays as a sort of "universal time"
    // string, independent of timezones, rather than being converted to local time
    pgTypes.setTypeParser(pgTypes.builtins.TIMESTAMP, val => val);
  }

  getHandlersForChange(change) {
    const { handler_key: specificHandlerKey, record_type: recordType } = change;
    const handlersForCollection = this.getChangeHandlersForCollection(recordType);
    if (specificHandlerKey) {
      return handlersForCollection[specificHandlerKey]
        ? [handlersForCollection[specificHandlerKey]]
        : [];
    }
    return Object.values(handlersForCollection);
  }

  async notifyChangeHandlers(change) {
    const unlock = this.handlerLock.createLock(change.record_id);
    const handlers = this.getHandlersForChange(change);
    const scheduledPromises = [];
    try {
      for (const handler of handlers) {
        try {
          const { scheduledPromise } = (await handler(change)) || {};
          if (scheduledPromise) {
            scheduledPromises.push(scheduledPromise);
          }
        } catch (e) {
          winston.error(e);
        }
      }
    } finally {
      // Don't await the scheduled promises, so that we don't block the change handler from completing
      Promise.all(scheduledPromises).finally(unlock);
    }
  }

  async waitForAllChangeHandlers() {
    return await this.handlerLock.waitWithDebounce(TupaiaDatabase.#handlerDebounceDurationMs);
  }

  getChangeHandlersForCollection(collectionName) {
    // Instantiate the array if no change handlers currently exist for the collection
    return (this.changeHandlers[collectionName] ??= {});
  }

  getOrCreateChangeChannel() {
    if (!this.changeChannel) {
      this.changeChannel = this.transactingChangeChannel || new DatabaseChangeChannel();
      // Arrow function needed because autobind (see constructor) only binds immediate prototype’s
      // methods, not inherited ones. Otherwise this fails in subclasses of TupaiaDatabase.
      this.changeChannel.addDataChangeHandler(change => this.notifyChangeHandlers(change));
      this.changeChannelPromise = this.changeChannel.ping(undefined, 0);
    }
    return this.changeChannel;
  }

  async waitUntilConnected() {
    await super.waitUntilConnected();
    if (this.changeChannel) {
      await this.waitForChangeChannel();
    }
  }

  async waitForChangeChannel() {
    this.getOrCreateChangeChannel();
    return await this.changeChannelPromise;
  }

  addChangeHandlerForCollection(collectionName, changeHandler, key = this.generateId()) {
    // if a change handler is being added, this db needs a change channel - make sure it's instantiated
    this.getOrCreateChangeChannel();
    this.getChangeHandlersForCollection(collectionName)[key] = changeHandler;
    return () => {
      delete this.getChangeHandlersForCollection(collectionName)[key];
    };
  }

  async closeConnections() {
    if (this.changeChannel) {
      await this.changeChannel.close();
    }
    return super.closeConnections();
  }

  addSchemaChangeHandler(handler) {
    const changeChannel = this.getOrCreateChangeChannel();
    return changeChannel.addSchemaChangeHandler(handler);
  }

  /**
   * @param {<T = unknown>(models: TupaiaDatabase) => Promise<T | void>} wrappedFunction
   * @param {Knex.TransactionConfig} [transactionConfig]
   * @returns {Promise<T>}
   */
  async wrapInTransaction(wrappedFunction, transactionConfig = {}) {
    return await this.connection.transaction(
      transaction => wrappedFunction(new TupaiaDatabase(transaction, this.changeChannel)),
      transactionConfig,
    );
  }

  /**
   * @param {Knex.TransactionConfig} [transactionConfig]
   * @returns {Promise<TupaiaDatabase>} TupaiaDatabase instance
   */
  async createTransaction(transactionConfig = {}) {
    const transaction = await this.connection.transaction(transactionConfig);
    return new TupaiaDatabase(transaction, this.changeChannel);
  }

  /**
   * Force a change to be recorded against the records matching the search criteria, and return
   * those records.
   */
  async markAsChanged(recordType, where, options) {
    const records = await this.find(recordType, where, options);
    await this.markRecordsAsChanged(recordType, records);
    return records;
  }

  async markRecordsAsChanged(recordType, records) {
    await this.getOrCreateChangeChannel().publishRecordUpdates(recordType, records);
  }
}
