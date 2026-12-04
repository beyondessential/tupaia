import { describe, it, expect } from 'vitest';
import express, { type Request, type Response } from 'express';
import { readFileSync } from 'node:fs';
import { TestRequest } from '../../testUtilities';

const echo = (req: Request, res: Response) => {
  let rawBody = '';
  req.setEncoding('latin1');
  req.on('data', chunk => {
    rawBody += chunk;
  });
  req.on('end', () => {
    res.json({
      method: req.method,
      path: req.path,
      query: req.query,
      headers: req.headers,
      rawBody,
    });
  });
};

const app = express();
app.get('/text', (_req, res) => {
  res.type('text/plain').send('plain text');
});
app.get('/binary', (_req, res) => {
  res.type('application/octet-stream').send(Buffer.from([1, 2, 3]));
});
app.get('/redirect', (_req, res) => {
  res.redirect('/elsewhere');
});
app.get('/cookies', (_req, res) => {
  res.cookie('first', '1', { expires: new Date(0) }).cookie('second', '2').json({});
});
app.get('/not-found', (_req, res) => {
  res.status(404).json({ error: 'Not found' });
});
app.all('/echo', echo);

describe('TestRequest', () => {
  it('sends the method and path, and parses a JSON response', async () => {
    const response = await new TestRequest(app, 'DELETE', '/echo');

    expect(response.status).toBe(200);
    expect(response.statusCode).toBe(200);
    expect(response.ok).toBe(true);
    expect(response.error).toBe(false);
    expect(response.type).toBe('application/json');
    expect(response.body).toMatchObject({ method: 'DELETE', path: '/echo' });
    expect(JSON.parse(response.text)).toEqual(response.body);
  });

  it('sends headers', async () => {
    const response = await new TestRequest(app, 'GET', '/echo').set('X-Test', 'value');

    expect(response.body.headers['x-test']).toBe('value');
  });

  it('encodes query parameters like qs.stringify(…, { indices: false })', async () => {
    const response = await new TestRequest(app, 'GET', '/echo').query({
      string: 'a b',
      number: 1,
      array: ['x', 'y'],
      object: { nested: 'value' },
      skipped: undefined,
    });

    expect(response.body.query).toEqual({
      string: 'a b',
      number: '1',
      array: ['x', 'y'],
      object: { nested: 'value' },
    });
  });

  it('appends query parameters to a query string in the path', async () => {
    const response = await new TestRequest(app, 'GET', '/echo?inPath=1').query({ added: 2 });

    expect(response.body.query).toEqual({ inPath: '1', added: '2' });
  });

  it('sends an object as JSON', async () => {
    const response = await new TestRequest(app, 'POST', '/echo').send({ key: 'value' });

    expect(response.body.headers['content-type']).toBe('application/json');
    expect(JSON.parse(response.body.rawBody)).toEqual({ key: 'value' });
  });

  it('sends multipart fields and files', async () => {
    const response = await new TestRequest(app, 'PUT', '/echo')
      .field('payload', '{"key":"value"}')
      .attach('file', __filename);

    const { headers, rawBody } = response.body;
    expect(headers['content-type']).toMatch(/^multipart\/form-data; boundary=/);
    expect(rawBody).toContain('name="payload"');
    expect(rawBody).toContain('{"key":"value"}');
    expect(rawBody).toContain('name="file"; filename="TestRequest.test.ts"');
    expect(rawBody).toContain(readFileSync(__filename, 'latin1'));
  });

  it('returns text responses as `text`, with an empty `body`', async () => {
    const response = await new TestRequest(app, 'GET', '/text');

    expect(response.text).toBe('plain text');
    expect(response.body).toEqual({});
  });

  it('returns binary responses as a Buffer `body`', async () => {
    const response = await new TestRequest(app, 'GET', '/binary');

    expect(response.body).toEqual(Buffer.from([1, 2, 3]));
  });

  it('does not follow redirects', async () => {
    const response = await new TestRequest(app, 'GET', '/redirect');

    expect(response.status).toBe(302);
    expect(response.headers.location).toBe('/elsewhere');
  });

  it('returns each cookie that the response sets', async () => {
    const response = await new TestRequest(app, 'GET', '/cookies');

    expect(response.headers['set-cookie']).toEqual([
      'first=1; Path=/; Expires=Thu, 01 Jan 1970 00:00:00 GMT',
      'second=2; Path=/',
    ]);
  });

  it('resolves for error statuses, with an `error`', async () => {
    const response = await new TestRequest(app, 'GET', '/not-found');

    expect(response.status).toBe(404);
    expect(response.ok).toBe(false);
    expect(response.body).toEqual({ error: 'Not found' });
    expect(response.error).toMatchObject({
      message: 'cannot GET /not-found (404)',
      status: 404,
      method: 'GET',
      path: '/not-found',
    });
  });
});
