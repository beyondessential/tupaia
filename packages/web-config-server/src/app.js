import bodyParser from 'body-parser';
import compression from 'compression';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import http from 'http';
import morgan from 'morgan';
import os from 'node:os';
import { publicIpv4 } from 'public-ip';
import winston from 'winston';

import { Authenticator } from '@tupaia/auth';
import { ModelRegistry, TupaiaDatabase } from '@tupaia/database';
import { getRoutesForApiV1 } from './apiV1';
import { bindUserSessions } from './authSession';
import { configureEnv } from './configureEnv';
import './log';
import { modelClasses } from './models';
import { handleError, logApiRequest } from './utils';

configureEnv();

const TRUSTED_PROXIES_INTERVAL_MS = 60_000;

/**
 * Trust proxies so that `req.ip` is the client's IP address (needed for rate limiting). Requests
 * arrive via nginx on loopback, or from orchestration servers via the public URL, in which case the
 * server's own public IP appears in X-Forwarded-For.
 *
 * The server's own interface addresses are trusted without a lookup, so requests that egress via
 * them (e.g. IPv6) aren't all attributed to one IP. A NATed public IPv4 address isn't on any
 * interface, so it relies on the lookup, or on `TRUSTED_PROXY_IPS` if the lookup can fail.
 */
const getOwnInterfaceIPs = () =>
  Object.values(os.networkInterfaces())
    .flat()
    .filter(({ internal }) => !internal)
    .map(({ address }) => address);

async function setTrustedProxies(app) {
  const trustedProxyIPs = [
    ...(process.env.TRUSTED_PROXY_IPS
      ? process.env.TRUSTED_PROXY_IPS.split(',').map(ip => ip.trim())
      : []),
    ...getOwnInterfaceIPs(),
  ];

  // Set before awaiting, so requests aren't handled untrusted before the public IP resolves
  if (!app.get('trust proxy')) {
    app.set('trust proxy', ['loopback', ...trustedProxyIPs]);
  }

  try {
    const publicIp = await publicIpv4();
    app.set('trust proxy', ['loopback', ...trustedProxyIPs, publicIp]);
  } catch (err) {
    winston.error('Error fetching public IP:', err);
  }
}

export async function createApp() {
  const app = express();

  app.server = http.createServer(app);

  setTrustedProxies(app);
  setInterval(() => setTrustedProxies(app), TRUSTED_PROXIES_INTERVAL_MS).unref();

  /**
   * Access logs
   */
  if (process.env.NODE_ENV !== 'production') {
    app.use(morgan(':method :url :status :req[Authorization]'));
  }

  app.use(compression());

  // Allow all origins
  app.use(
    cors({
      origin: true,
      credentials: true,
      optionsSuccessStatus: 200, // Some legacy browsers (IE11, various SmartTVs) choke on 204
    }),
  );

  app.disable('etag');

  // Limit max
  app.use(
    bodyParser.json({
      limit: '100kb',
    }),
  );
  app.use(cookieParser());

  // Connect to db
  const database = new TupaiaDatabase();

  // Attach model registry to req, along with the authenticator
  const modelRegistry = new ModelRegistry(database, modelClasses);
  const authenticator = new Authenticator(modelRegistry);
  app.use((req, res, next) => {
    req.models = modelRegistry;
    req.authenticator = authenticator;
    next();
  });

  // Initialise sessions
  bindUserSessions(app);

  // Log api requests
  app.use(logApiRequest(modelRegistry, 'tupaia', 1));

  // API router
  app.use('/api/v1', getRoutesForApiV1());

  // Handle errors
  app.use(handleError);

  return app;
}
