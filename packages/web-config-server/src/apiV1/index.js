import { Router } from 'express';
import { emailAfterTimeout } from '@tupaia/server-boilerplate';
import { constructExportEmail } from '@tupaia/server-utils';
import { appRequestCountryAccess, appResendEmail, appVerifyEmail } from '../appServer';
import { oneTimeLogin } from '../authSession';
import {
  ExportSurveyDataHandler,
  ExportSurveyResponsesHandler,
  exportChartHandler,
} from '../export';
import {
  exportRateLimiter,
  oneTimeLoginRateLimiter,
  requestCountryAccessRateLimiter,
  resendEmailRateLimiter,
  verifyEmailRateLimiter,
} from '../utils';
import DashboardsHandler from './dashboards';
import { getUser } from './getUser';
import { getLandingPage } from './landingPages';
import MeasuresDataHandler from './measureData';
import MeasuresHandler from './measures';
import { getProject, getProjects } from './projects';
import { ReportHandler } from './report';

const handleWith = Handler =>
  catchAsyncErrors((...params) => new Handler(...params).handleRequest());

export const getRoutesForApiV1 = () => {
  const api = Router();
  // mount the routes
  api.get('/getUser', catchAsyncErrors(getUser()));
  api.post('/login/oneTimeLogin', oneTimeLoginRateLimiter, catchAsyncErrors(oneTimeLogin));
  api.post(
    '/requestCountryAccess',
    requestCountryAccessRateLimiter,
    catchAsyncErrors(appRequestCountryAccess()),
  );
  api.get('/verifyEmail', verifyEmailRateLimiter, catchAsyncErrors(appVerifyEmail()));
  api.post('/resendEmail', resendEmailRateLimiter, catchAsyncErrors(appResendEmail()));
  api.get('/export/chart', exportRateLimiter, catchAsyncErrors(exportChartHandler));
  api.get(
    '/export/surveyDataDownload',
    exportRateLimiter,
    emailAfterTimeout(constructExportEmail),
    handleWith(ExportSurveyDataHandler),
  );
  api.get('/export/surveyResponses', exportRateLimiter, handleWith(ExportSurveyResponsesHandler));
  api.get('/measures', handleWith(MeasuresHandler));
  api.get('/measureData', handleWith(MeasuresDataHandler));
  api.get('/projects', catchAsyncErrors(getProjects));
  api.get('/project/:projectCode', catchAsyncErrors(getProject));
  api.get('/dashboards', handleWith(DashboardsHandler)); // New style dashboards
  api.get('/report/:reportCode', handleWith(ReportHandler));
  api.get('/landingPage/:landingPageUrl', catchAsyncErrors(getLandingPage));

  return api;
};

/**
 * All async routes need to be wrapped with an error catcher that simply passes the error to the
 * next() function, causing error handling middleware to be fired. Otherwise, async errors will be
 * swallowed.
 * @see https://expressjs.com/en/4x/guide/error-handling/#catching-errors
 */
const catchAsyncErrors = routeHandler => (req, res, next) => {
  // oxlint-disable-next-line promise/no-callback-in-promise
  Promise.resolve(routeHandler(req, res, next)).catch(next);
};
