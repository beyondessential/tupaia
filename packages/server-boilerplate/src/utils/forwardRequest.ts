import type { NextFunction, Request, RequestHandler, Response } from 'express';
import type { IncomingMessage, ServerResponse } from 'http';
import { createProxyMiddleware, fixRequestBody, type Options } from 'http-proxy-middleware';
import winston from 'winston';

import type { AuthHandler } from '@tupaia/api-client';

import { RequiresSessionAuthHandler } from '../orchestrator';

type AuthHandlerProvider = (req: Request) => AuthHandler;

const defaultAuthHandlerProvider = (req: Request) => new RequiresSessionAuthHandler(req);

const stripVersionFromPath = (path: string) => {
  if (path.startsWith('/v')) {
    const secondSlashIndex = path.indexOf('/', 2);
    const version = parseFloat(path.substring(2, secondSlashIndex));
    return path.replace(`/v${version}`, '');
  }
  return path;
};

export const forwardRequest = (
  target: string,
  options: {
    authHandlerProvider?: AuthHandlerProvider;
  } = {},
): RequestHandler => {
  const { authHandlerProvider = defaultAuthHandlerProvider } = options;
  const proxyOptions: Options<Request, Response> = {
    target,
    changeOrigin: true,
    // `pathRewrite` receives the path relative to where this middleware is mounted (e.g. `/` when
    // mounted at `/v1/me`), so rewrite from the full original URL instead
    pathRewrite: (_path, req) => stripVersionFromPath(req.originalUrl),
    on: {
      proxyReq: fixRequestBody,
      proxyRes: (proxyRes: IncomingMessage, _req: IncomingMessage, res: ServerResponse) => {
        // To get around CORS because Admin Panel has credentials: true in fetch for session cookies
        const cors = res.getHeader('Access-Control-Allow-Origin');
        // eslint-disable-next-line no-param-reassign
        proxyRes.headers['Access-Control-Allow-Origin'] =
          typeof cors === 'number' ? undefined : cors;
      },
    },
  };

  const proxyMiddleware = createProxyMiddleware<Request, Response>(proxyOptions);
  return async (req: Request, res: Response, next: NextFunction) => {
    winston.info(`Forwarding ${req.method} ${req.originalUrl} to ${target}`);
    try {
      const authHandler = authHandlerProvider(req);
      req.headers.authorization = await authHandler.getAuthHeader();
      await proxyMiddleware(req, res, next);
    } catch (error) {
      next(error);
    }
  };
};
