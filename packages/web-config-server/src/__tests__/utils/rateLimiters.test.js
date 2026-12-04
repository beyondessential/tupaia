import express from 'express';
import { afterEach, describe, expect, it } from 'vitest';

import {
  createRateLimiter,
  oneTimeLoginRateLimiter,
  resendEmailRateLimiter,
} from '../../utils/rateLimiters';

const startServer = (limiter, handler = (req, res) => res.sendStatus(200)) =>
  new Promise(resolve => {
    const app = express();
    app.get('/', limiter, handler);
    const server = app.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      resolve({ server, url: `http://127.0.0.1:${port}/` });
    });
  });

describe('createRateLimiter', () => {
  let server;

  afterEach(() => new Promise(resolve => server.close(resolve)));

  it('responds 429 once the limit is exceeded', async () => {
    let url;
    ({ server, url } = await startServer(createRateLimiter({ windowMs: 60_000, limit: 2 })));

    expect((await fetch(url)).status).toBe(200);
    expect((await fetch(url)).status).toBe(200);

    const limited = await fetch(url);
    expect(limited.status).toBe(429);
    expect(limited.headers.get('RateLimit')).toBeTruthy();
    expect(await limited.json()).toEqual({ error: expect.any(String) });
  });

  it('only counts failed requests when skipSuccessfulRequests is set', async () => {
    let shouldFail = false;
    let url;
    ({ server, url } = await startServer(
      createRateLimiter({ windowMs: 60_000, limit: 2, skipSuccessfulRequests: true }),
      (req, res) => res.sendStatus(shouldFail ? 401 : 200),
    ));

    for (let i = 0; i < 5; i++) {
      expect((await fetch(url)).status).toBe(200);
    }

    shouldFail = true;
    expect((await fetch(url)).status).toBe(401);
    expect((await fetch(url)).status).toBe(401);
    expect((await fetch(url)).status).toBe(429);
  });
});

describe('oneTimeLoginRateLimiter', () => {
  let server;

  afterEach(() => new Promise(resolve => server.close(resolve)));

  it('counts rejected attempts but not server errors', async () => {
    let status = 500;
    let url;
    ({ server, url } = await startServer(oneTimeLoginRateLimiter, (req, res) =>
      res.sendStatus(status),
    ));

    for (let i = 0; i < 15; i++) {
      expect((await fetch(url)).status).toBe(500);
    }

    status = 401;
    for (let i = 0; i < 30; i++) {
      expect((await fetch(url)).status).toBe(401);
    }
    expect((await fetch(url)).status).toBe(429);
  });
});

describe('resendEmailRateLimiter', () => {
  let server;

  afterEach(() => new Promise(resolve => server.close(resolve)));

  it('counts successful requests but not server errors', async () => {
    let status = 500;
    let url;
    ({ server, url } = await startServer(resendEmailRateLimiter, (req, res) =>
      res.sendStatus(status),
    ));

    for (let i = 0; i < 15; i++) {
      expect((await fetch(url)).status).toBe(500);
    }

    status = 200;
    for (let i = 0; i < 10; i++) {
      expect((await fetch(url)).status).toBe(200);
    }
    expect((await fetch(url)).status).toBe(429);
  });
});
