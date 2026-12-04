import { describe, it, expect, beforeEach, vi } from 'vitest';
import * as GetDhisApi from '../../../services/dhis/getDhisApi';
import {
  DATA_ELEMENTS,
  DATA_VALUES,
  DATA_GROUPS,
  DHIS_REFERENCE,
  SERVER_NAME,
  DEFAULT_DATA_SERVICE_MAPPING,
} from './DhisService.fixtures';
import { DhisService } from '../../../services/dhis';
import { createMockDhisApi, createModelsStub, stubGetDhisApi } from './DhisService.stubs';

const mockPullAnalytics = vi.fn();
const mockPullEvents = vi.fn();
const mockPullDeprecatedEvents = vi.fn();

vi.mock('../../../services/dhis/pullers', () => ({
  AnalyticsPuller: vi.fn().mockImplementation(function () {
    return {
      pull: mockPullAnalytics,
    };
  }),
  DataElementsMetadataPuller: vi.fn().mockImplementation(function () {
    return {
      pull: vi.fn(),
    };
  }),
  DataGroupMetadataPuller: vi.fn().mockImplementation(function () {
    return {
      pull: vi.fn(),
    };
  }),
  DeprecatedEventsPuller: vi.fn().mockImplementation(function () {
    return {
      pull: mockPullDeprecatedEvents,
    };
  }),
  EventsPuller: vi.fn().mockImplementation(function () {
    return {
      pull: mockPullEvents,
    };
  }),
}));

describe('DhisService', () => {
  const models = createModelsStub();
  const dhisService = new DhisService(models);
  const dhisApi = createMockDhisApi();
  stubGetDhisApi(dhisApi);

  describe('push()', () => {
    describe('push functionality', () => {
      describe('data element', () => {
        it('basic aggregate data element', async () => {
          await dhisService.push([DATA_ELEMENTS.POP01], DATA_VALUES.POP01, {
            type: 'dataElement',
            dataServiceMapping: DEFAULT_DATA_SERVICE_MAPPING,
          });
          expect(dhisApi.postDataValueSets).toHaveBeenCalledExactlyOnceWith([
            { dataElement: 'POP01', value: '1', orgUnit: 'TO', period: '20210101' },
          ]);
        });

        it('aggregate data element with a different dhis code', async () => {
          await dhisService.push([DATA_ELEMENTS.DIF01], DATA_VALUES.DIF01, {
            type: 'dataElement',
            dataServiceMapping: DEFAULT_DATA_SERVICE_MAPPING,
          });
          expect(dhisApi.postDataValueSets).toHaveBeenCalledExactlyOnceWith([
            { dataElement: 'DIF01_DHIS', value: '3', orgUnit: 'TO', period: '20210101' },
          ]);
        });
      });

      describe('data group', () => {
        it('event data group', async () => {
          const event = {
            event: 'eventId',
            eventDate: '2020-02-06T10:18:00.000',
            orgUnit: 'TO',
            orgUnitName: 'Tonga',
            otherField: 'otherValue',
            dataValues: [DATA_VALUES.POP01, DATA_VALUES.POP02],
          };

          await dhisService.push([DATA_GROUPS.POP01_GROUP], event, {
            type: 'dataGroup',
            dataServiceMapping: DEFAULT_DATA_SERVICE_MAPPING,
          });
          expect(dhisApi.postEvents).toHaveBeenCalledExactlyOnceWith([
            {
              ...event,
              dataValues: [
                { dataElement: 'id000POP01', value: '1' },
                { dataElement: 'id000POP02', value: '2' },
              ],
            },
          ]);
        });

        it('event data group with a different dhis code', async () => {
          const event = {
            event: 'eventId',
            eventDate: '2020-02-06T10:18:00.000',
            orgUnit: 'TO',
            orgUnitName: 'Tonga',
            otherField: 'otherValue',
            dataValues: [DATA_VALUES.POP01, DATA_VALUES.DIF01],
          };

          await dhisService.push([DATA_GROUPS.POP01_GROUP], event, {
            type: 'dataGroup',
            dataServiceMapping: DEFAULT_DATA_SERVICE_MAPPING,
          });
          expect(dhisApi.postEvents).toHaveBeenCalledExactlyOnceWith([
            {
              ...event,
              dataValues: [
                {
                  dataElement: 'id000POP01',
                  value: '1',
                },
                {
                  dataElement: 'id000DIF01_DHIS',
                  value: '3',
                },
              ],
            },
          ]);
        });
      });
    });

    describe('push api resolution', () => {
      const getApiForDataSourceSpy = vi.spyOn(GetDhisApi, 'getApiForDataSource');

      it('throws if data sources use different dhis instances', async () => {
        getApiForDataSourceSpy
          .mockResolvedValueOnce(createMockDhisApi({ serverName: 'myDhisApi1' }))
          .mockResolvedValueOnce(createMockDhisApi({ serverName: 'myDhisApi2' }));

        const run = async () =>
          dhisService.push(
            [DATA_ELEMENTS.POP01, DATA_ELEMENTS.POP02],
            [DATA_VALUES.POP01, DATA_VALUES.POP02],
            { type: 'dataElement', dataServiceMapping: DEFAULT_DATA_SERVICE_MAPPING },
          );

        return expect(run()).rejects.toThrow(
          'All data being pushed must be for the same DHIS2 instance',
        );
      });

      it('looks up the api from the given data source', async () => {
        getApiForDataSourceSpy.mockResolvedValue(createMockDhisApi());

        await dhisService.push([DATA_ELEMENTS.POP01], [DATA_VALUES.POP01], {
          type: 'dataElement',
          dataServiceMapping: DEFAULT_DATA_SERVICE_MAPPING,
        });

        // implementation calls getApiForDataSource multiple times, we don't test each one as args should be the same every time
        expect(getApiForDataSourceSpy).toHaveBeenLastCalledWith(
          expect.anything(),
          DATA_ELEMENTS.POP01,
          DEFAULT_DATA_SERVICE_MAPPING,
        );
      });
    });
  });

  describe('delete()', () => {
    describe('delete functionality', () => {
      describe('data element', () => {
        it('deletes a basic aggregate data element', async () => {
          await dhisService.delete(DATA_ELEMENTS.POP01, DATA_VALUES.POP01, {
            serverName: SERVER_NAME,
            type: 'dataElement',
            dataServiceMapping: DEFAULT_DATA_SERVICE_MAPPING,
          });
          expect(dhisApi.deleteDataValue).toHaveBeenCalledExactlyOnceWith({
            dataElement: 'POP01',
            value: '1',
            orgUnit: 'TO',
            period: '20210101',
          });
        });

        it('deletes an aggregate data element with a different dhis code', async () => {
          await dhisService.delete(DATA_ELEMENTS.DIF01, DATA_VALUES.DIF01, {
            serverName: SERVER_NAME,
            type: 'dataElement',
            dataServiceMapping: DEFAULT_DATA_SERVICE_MAPPING,
          });
          expect(dhisApi.deleteDataValue).toHaveBeenCalledExactlyOnceWith({
            dataElement: 'DIF01_DHIS',
            value: '3',
            orgUnit: 'TO',
            period: '20210101',
          });
        });
      });

      describe('data group', () => {
        it('deletes an event', async () => {
          const eventData = {
            dhisReference: DHIS_REFERENCE,
          };

          await dhisService.delete(DATA_GROUPS.POP01_GROUP, eventData, {
            serverName: SERVER_NAME,
            type: 'dataGroup',
            dataServiceMapping: DEFAULT_DATA_SERVICE_MAPPING,
          });
          expect(dhisApi.deleteEvent).toHaveBeenCalledExactlyOnceWith(DHIS_REFERENCE);
        });
      });
    });

    describe('delete api resolution', () => {
      const getApiForDataSourceSpy = vi.spyOn(GetDhisApi, 'getApiForDataSource');
      const getApiFromServerNameSpy = vi.spyOn(GetDhisApi, 'getApiFromServerName');

      it('allows specifying serverName', async () => {
        getApiFromServerNameSpy.mockResolvedValue(createMockDhisApi());

        await dhisService.delete(DATA_ELEMENTS.POP01, DATA_VALUES.POP01, {
          serverName: 'some server name',
          type: 'dataElement',
          dataServiceMapping: DEFAULT_DATA_SERVICE_MAPPING,
        });

        expect(getApiFromServerNameSpy).toHaveBeenCalledExactlyOnceWith(
          expect.anything(),
          'some server name',
        );
      });

      it('looks up the api from the given data source', async () => {
        getApiForDataSourceSpy.mockResolvedValue(createMockDhisApi());

        await dhisService.delete(DATA_ELEMENTS.POP01, DATA_VALUES.POP01, {
          type: 'dataElement',
          dataServiceMapping: DEFAULT_DATA_SERVICE_MAPPING,
        });

        expect(getApiForDataSourceSpy).toHaveBeenCalledExactlyOnceWith(
          expect.anything(),
          DATA_ELEMENTS.POP01,
          DEFAULT_DATA_SERVICE_MAPPING,
        );
      });
    });
  });

  describe('pullAnalytics()', () => {
    const getApisForDataSourcesSpy = vi.spyOn(GetDhisApi, 'getApisForDataSources');

    it('uses AnalyticsPuller to fetch data', async () => {
      await dhisService.pullAnalytics([DATA_ELEMENTS.POP01], {
        dataServiceMapping: DEFAULT_DATA_SERVICE_MAPPING,
      });

      getApisForDataSourcesSpy.mockResolvedValue([dhisApi]);

      expect(mockPullAnalytics).toHaveBeenCalledExactlyOnceWith([dhisApi], [DATA_ELEMENTS.POP01], {
        dataServiceMapping: DEFAULT_DATA_SERVICE_MAPPING,
      });
    });

    it('looks up the api from the given data element', async () => {
      const dataElements = [DATA_ELEMENTS.POP01];
      const options = {
        organisationUnitCodes: ['TO'],
        dataServiceMapping: DEFAULT_DATA_SERVICE_MAPPING,
      };

      const mockedDhisApi1 = createMockDhisApi({ serverName: 'myDhisApi1' });
      getApisForDataSourcesSpy.mockResolvedValue([mockedDhisApi1]);

      await dhisService.pullAnalytics(dataElements, options);

      // expect DhisService to ask for the apis for the given data elements
      expect(getApisForDataSourcesSpy).toHaveBeenCalledExactlyOnceWith(
        expect.anything(),
        dataElements,
        DEFAULT_DATA_SERVICE_MAPPING,
      );

      // expect those apis to be passed to pull
      expect(mockPullAnalytics).toHaveBeenCalledExactlyOnceWith(
        [mockedDhisApi1],
        expect.anything(),
        expect.anything(),
      );
    });

    it('ignores non-dhis data elements', async () => {
      const dataElements = [DATA_ELEMENTS.POP01, DATA_ELEMENTS.NON_DHIS_1];
      const options = {
        organisationUnitCodes: ['TO'],
        dataServiceMapping: DEFAULT_DATA_SERVICE_MAPPING,
      };

      const mockedDhisApi1 = createMockDhisApi({ serverName: 'myDhisApi1' });
      getApisForDataSourcesSpy.mockResolvedValue([mockedDhisApi1]);

      await dhisService.pullAnalytics(dataElements, options);

      // expect DhisService to ask for the apis for the given data elements, except non-DHIS ones
      expect(getApisForDataSourcesSpy).toHaveBeenCalledExactlyOnceWith(
        expect.anything(),
        [DATA_ELEMENTS.POP01],
        DEFAULT_DATA_SERVICE_MAPPING,
      );

      // expect pull to have been called with the given data elements, except non-DHIS ones
      expect(mockPullAnalytics).toHaveBeenCalledExactlyOnceWith(
        [mockedDhisApi1],
        [DATA_ELEMENTS.POP01],
        expect.anything(),
      );
    });
  });

  describe('pullEvents()', () => {
    const basicEventOptions = {
      dataServiceMapping: DEFAULT_DATA_SERVICE_MAPPING,
      organisationUnitCodes: ['TO'],
    };

    const getApisForDataSourcesSpy = vi.spyOn(GetDhisApi, 'getApisForDataSources');

    beforeEach(() => {
      getApisForDataSourcesSpy.mockClear();
    });

    it('uses EventsPuller to fetch data', async () => {
      const eventOptions = {
        ...basicEventOptions,
        dataServiceMapping: DEFAULT_DATA_SERVICE_MAPPING,
      };

      getApisForDataSourcesSpy.mockResolvedValue([dhisApi]);

      await dhisService.pullEvents([DATA_GROUPS.POP01_GROUP], eventOptions);
      expect(mockPullEvents).toHaveBeenCalledExactlyOnceWith(
        [dhisApi],
        [DATA_GROUPS.POP01_GROUP],
        eventOptions,
      );
    });

    it('uses the modern EventsPuller by default', async () => {
      await dhisService.pullEvents([DATA_GROUPS.POP01_GROUP], basicEventOptions);
      expect(mockPullEvents).toHaveBeenCalledTimes(1);
      expect(mockPullDeprecatedEvents).not.toHaveBeenCalled();
    });

    it('uses the deprecated EventsPuller if flag passed', async () => {
      await dhisService.pullEvents([DATA_GROUPS.POP01_GROUP], {
        ...basicEventOptions,
        useDeprecatedApi: true,
      });
      expect(mockPullEvents).not.toHaveBeenCalled();
      expect(mockPullDeprecatedEvents).toHaveBeenCalledTimes(1);
    });

    it('looks up the api from the given data element', async () => {
      const dataGroups = [DATA_GROUPS.POP01_GROUP];
      const options = {
        organisationUnitCodes: ['TO'],
        dataServiceMapping: DEFAULT_DATA_SERVICE_MAPPING,
      };

      const mockedDhisApi1 = createMockDhisApi({ serverName: 'myDhisApi1' });
      getApisForDataSourcesSpy.mockResolvedValue([mockedDhisApi1]);

      await dhisService.pullEvents(dataGroups, options);

      // expect DhisService to ask for the apis for the given data elements
      expect(getApisForDataSourcesSpy).toHaveBeenCalledExactlyOnceWith(
        expect.anything(),
        dataGroups,
        DEFAULT_DATA_SERVICE_MAPPING,
      );

      // expect those apis to be passed to pull
      expect(mockPullEvents).toHaveBeenCalledExactlyOnceWith(
        [mockedDhisApi1],
        expect.anything(),
        expect.anything(),
      );
    });

    it('ignores non-dhis data groups', async () => {
      const dataGroups = [DATA_GROUPS.POP01_GROUP, DATA_GROUPS.NON_DHIS_2];
      const options = {
        organisationUnitCodes: ['TO'],
        dataServiceMapping: DEFAULT_DATA_SERVICE_MAPPING,
      };

      const mockedDhisApi1 = createMockDhisApi({ serverName: 'myDhisApi1' });
      getApisForDataSourcesSpy.mockResolvedValue([mockedDhisApi1]);

      await dhisService.pullEvents(dataGroups, options);

      // expect DhisService to ask for the apis for the given data elements, except non-DHIS ones
      expect(getApisForDataSourcesSpy).toHaveBeenCalledExactlyOnceWith(
        expect.anything(),
        [DATA_GROUPS.POP01_GROUP],
        DEFAULT_DATA_SERVICE_MAPPING,
      );

      // expect pull to have been called with the given data elements, except non-DHIS ones
      expect(mockPullEvents).toHaveBeenCalledExactlyOnceWith(
        [mockedDhisApi1],
        [DATA_GROUPS.POP01_GROUP],
        expect.anything(),
      );
    });
  });
});
