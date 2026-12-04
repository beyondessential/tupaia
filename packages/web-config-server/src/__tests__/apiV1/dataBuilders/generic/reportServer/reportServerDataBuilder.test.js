import { describe, it, expect } from 'vitest';
import { ReportServerBuilder } from '../../../../../apiV1/dataBuilders/generic/reportServer/reportServerDataBuilder';

const reportRequestKey = (reportCode, query = {}, body = {}) =>
  `reportCode:${reportCode},${Object.entries(query)
    .map(entry => entry.join(':'))
    .join(',')},${Object.entries(body)
    .map(entry => entry.join(':'))
    .join(',')}`;

const REPORT_SERVER_RESPONSES = {
  [reportRequestKey('1', { organisationUnitCodes: 'TO', hierarchy: 'psss' })]: {
    results: [
      { period: '2018', organisationUnit: 'TO', dataElement: 'AGGR01', value: 1 },
      { period: '2019', organisationUnit: 'TO', dataElement: 'AGGR02', value: 3 },
      { period: '2020', organisationUnit: 'TO', dataElement: 'AGGR01', value: 4 },
      { period: '2021', organisationUnit: 'TO', dataElement: 'AGGR02', value: 5 },
    ],
  },
  [reportRequestKey('1', {
    organisationUnitCodes: 'TO',
    hierarchy: 'psss',
    startDate: '2020-01-01',
    endDate: '2021-01-01',
  })]: {
    results: [
      { period: '2020', organisationUnit: 'TO', dataElement: 'AGGR01', value: 4 },
      { period: '2021', organisationUnit: 'TO', dataElement: 'AGGR02', value: 5 },
    ],
  },
  [reportRequestKey('2', {
    organisationUnitCodes: 'PG',
    hierarchy: 'strive',
    startDate: '2020-01-01',
  })]: {
    results: [
      { period: '2020', organisationUnit: 'PG', dataElement: 'PSSS01', value: 4 },
      { period: '2021', organisationUnit: 'PG', dataElement: 'PSSS02', value: 5 },
    ],
  },
};

// The "hierarchy" name passed through to report-server is now the project code itself.
const PROJECTS = [
  { id: '1', code: 'psss' },
  { id: '2', code: 'strive' },
];

const req = { session: { userJson: { userName: 'test' } } };

const fetchReport = (reportCode, query, body) =>
  REPORT_SERVER_RESPONSES[reportRequestKey(reportCode, query, body)];

const findProject = filter => {
  if ('code' in filter) {
    // Real query.projectCode looks up the report's owning project; tests use the
    // project code that matches REPORT_SERVER_RESPONSES["hierarchy"], so just match
    // either side.
    return PROJECTS.find(p => p.code === filter.code || p.id === filter.code);
  }
  return undefined;
};
const findProjectById = id => PROJECTS.find(p => p.id === id);

const reportConnection = { fetchReport };
const models = {
  project: { findOne: findProject, findById: findProjectById },
};

describe('ReportServerDataBuilder', () => {
  it('should request correct report', async () => {
    const config = { reportCode: '1' };
    const query = { projectCode: 'psss' };
    const entity = { code: 'TO' };
    const dataBuilder = new ReportServerBuilder(req, models, config, query, entity);
    dataBuilder.reportConnection = reportConnection;

    const response = await dataBuilder.build();
    expect(response).toStrictEqual({
      data: [
        { period: '2018', organisationUnit: 'TO', dataElement: 'AGGR01', value: 1 },
        { period: '2019', organisationUnit: 'TO', dataElement: 'AGGR02', value: 3 },
        { period: '2020', organisationUnit: 'TO', dataElement: 'AGGR01', value: 4 },
        { period: '2021', organisationUnit: 'TO', dataElement: 'AGGR02', value: 5 },
      ],
    });
  });

  it('should request for correct start/end date', async () => {
    const config = { reportCode: '1' };
    const query = {
      projectCode: 'psss',
      startDate: '2020-01-01',
      endDate: '2021-01-01',
    };
    const entity = { code: 'TO' };
    const dataBuilder = new ReportServerBuilder(req, models, config, query, entity);
    dataBuilder.reportConnection = reportConnection;

    const response = await dataBuilder.build();
    expect(response).toStrictEqual({
      data: [
        { period: '2020', organisationUnit: 'TO', dataElement: 'AGGR01', value: 4 },
        { period: '2021', organisationUnit: 'TO', dataElement: 'AGGR02', value: 5 },
      ],
    });
  });

  it('should request for correct entity hierarchy', async () => {
    const config = { reportCode: '2' };
    const query = {
      projectCode: 'strive',
      startDate: '2020-01-01',
    };
    const entity = { code: 'PG' };
    const dataBuilder = new ReportServerBuilder(req, models, config, query, entity);
    dataBuilder.reportConnection = reportConnection;

    const response = await dataBuilder.build();
    expect(response).toStrictEqual({
      data: [
        { period: '2020', organisationUnit: 'PG', dataElement: 'PSSS01', value: 4 },
        { period: '2021', organisationUnit: 'PG', dataElement: 'PSSS02', value: 5 },
      ],
    });
  });
});
