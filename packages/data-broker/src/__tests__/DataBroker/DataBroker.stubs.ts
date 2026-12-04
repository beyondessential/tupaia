import { vi } from 'vitest';
import { reduceToDictionary } from '@tupaia/utils';
import { createModelsStub as baseCreateModelsStub } from '@tupaia/database';
import * as CreateService from '../../services/createService';
import { Service } from '../../services/Service';
import type { DataBrokerModelRegistry, DataElement, DataGroup } from '../../types';
import {
  DATA_ELEMENT_DATA_SERVICES,
  DATA_ELEMENTS,
  DATA_GROUPS,
  ENTITIES,
  type MockServiceData,
} from './DataBroker.fixtures';

export const stubCreateService = (services: Record<string, Service>) =>
  vi.spyOn(CreateService, 'createService').mockImplementation((_, type) => {
    const service = services[type];
    if (!service) {
      throw new Error(`Invalid service type: ${type}`);
    }
    return service;
  });

export class MockService extends Service {
  private mockData: MockServiceData = {
    analytics: [],
    eventsByProgram: {},
    dataElements: [],
  };

  public constructor(models: DataBrokerModelRegistry) {
    super(models);
  }

  public setMockData(data: MockServiceData) {
    this.mockData = data;
    return this;
  }

  public pullAnalytics = vi
    .fn()
    .mockImplementation(
      (dataElements: DataElement[], options: { organisationUnitCodes?: string[] }) => {
        const { analytics, dataElements: availableDataElements } = this.mockData;
        const { organisationUnitCodes } = options;
        const dataElementCodes = dataElements.map(({ code }) => code);

        let results = analytics.filter(({ dataElement }) => dataElementCodes.includes(dataElement));
        if (organisationUnitCodes) {
          results = results.filter(({ organisationUnit }) =>
            organisationUnitCodes.includes(organisationUnit),
          );
        }
        const selectedDataElements = availableDataElements.filter(({ code }) =>
          dataElementCodes.includes(code),
        );
        const dataElementCodeToName = reduceToDictionary(selectedDataElements, 'code', 'name');

        return {
          results,
          metadata: {
            dataElementCodeToName,
          },
        };
      },
    );

  public pullEvents = vi.fn().mockImplementation((dataGroups: DataGroup[]) => {
    const { eventsByProgram } = this.mockData;
    const dataGroupCodes = dataGroups.map(({ code }) => code);

    return Object.entries(eventsByProgram)
      .filter(([program]) => dataGroupCodes.includes(program))
      .flatMap(([, events]) => events);
  });

  public push = vi.fn();

  public delete = vi.fn();

  public pullMetadata = vi.fn();
}

export const createModelsStub = () => {
  return baseCreateModelsStub({
    dataElement: {
      records: Object.values(DATA_ELEMENTS),
      extraMethods: {
        getTypes: () => ({
          DATA_ELEMENT: 'dataElement',
          DATA_GROUP: 'dataGroup',
        }),
      },
    },
    dataGroup: {
      records: Object.values(DATA_GROUPS),
      extraMethods: {
        getDataElementsInDataGroup: () => [],
      },
    },
    entity: {
      records: Object.values(ENTITIES),
    },
    dataElementDataService: {
      records: DATA_ELEMENT_DATA_SERVICES,
    },
  });
};
