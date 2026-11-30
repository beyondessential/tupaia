import { createServer } from 'node:http';

import { authenticateWithDhis } from '../authenticateWithDhis';

const SERVER_NAME = 'test';
const VARIABLE_NAMES = [
  'DHIS_CLIENT_ID',
  'DHIS_CLIENT_SECRET',
  'DHIS_USERNAME',
  'DHIS_PASSWORD',
  'DHIS_AUTH_TOKEN_HOST',
  'DHIS_AUTH_TOKEN_PATH',
];

const EXPIRES_IN_SECONDS = 3600;
const SUCCESS_RESPONSE = {
  status: 200,
  payload: { access_token: 'access-token', token_type: 'bearer', expires_in: EXPIRES_IN_SECONDS },
};

const createBasicHeader = (id, secret) =>
  `Basic ${Buffer.from(`${id}:${secret}`).toString('base64')}`;

describe('authenticateWithDhis', () => {
  const originalEnv = process.env;

  let server;
  let serverUrl;
  let requests;
  let response;

  beforeAll(async () => {
    server = createServer((req, res) => {
      let body = '';
      req.setEncoding('utf8');
      req.on('data', chunk => {
        body += chunk;
      });
      req.on('end', () => {
        requests.push({
          method: req.method,
          path: req.url,
          headers: req.headers,
          body: Object.fromEntries(new URLSearchParams(body)),
        });
        res.writeHead(response.status, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify(response.payload));
      });
    });
    await new Promise(resolve => {
      server.listen(0, '127.0.0.1', resolve);
    });
    serverUrl = `http://127.0.0.1:${server.address().port}`;
  });

  afterAll(async () => {
    server.closeAllConnections();
    await new Promise(resolve => {
      server.close(resolve);
    });
  });

  beforeEach(() => {
    requests = [];
    response = SUCCESS_RESPONSE;

    process.env = { ...originalEnv };
    for (const variableName of VARIABLE_NAMES) {
      delete process.env[variableName];
      delete process.env[`${SERVER_NAME.toUpperCase()}_${variableName}`];
    }
    process.env.DHIS_CLIENT_ID = 'client-id';
    process.env.DHIS_CLIENT_SECRET = 'client-secret';
    process.env.DHIS_USERNAME = 'username';
    process.env.DHIS_PASSWORD = 'password';
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  it('requests a token using the resource owner password grant', async () => {
    await authenticateWithDhis(SERVER_NAME, serverUrl);

    expect(requests).toHaveLength(1);
    const [request] = requests;
    expect(request.method).toBe('POST');
    expect(request.path).toBe('/uaa/oauth/token');
    expect(request.headers.authorization).toBe(createBasicHeader('client-id', 'client-secret'));
    expect(request.headers['content-type']).toBe('application/x-www-form-urlencoded');
    expect(request.body).toMatchObject({
      grant_type: 'password',
      username: 'username',
      password: 'password',
    });
  });

  it('resolves to an access token with an expiry date', async () => {
    const before = Date.now();
    const { token } = await authenticateWithDhis(SERVER_NAME, serverUrl);
    const after = Date.now();

    expect(token.access_token).toBe('access-token');
    expect(token.expires_at).toBeInstanceOf(Date);
    const expiry = token.expires_at.valueOf();
    expect(expiry).toBeGreaterThanOrEqual(before + EXPIRES_IN_SECONDS * 1000);
    expect(expiry).toBeLessThanOrEqual(after + EXPIRES_IN_SECONDS * 1000);
  });

  it('uses the token host and path from the environment when set', async () => {
    process.env.DHIS_AUTH_TOKEN_HOST = serverUrl;
    process.env.DHIS_AUTH_TOKEN_PATH = '/custom/token';

    await authenticateWithDhis(SERVER_NAME, 'http://dhis.invalid');

    expect(requests).toHaveLength(1);
    expect(requests[0].path).toBe('/custom/token');
  });

  it('prefers server-specific environment variables', async () => {
    process.env.TEST_DHIS_CLIENT_ID = 'test-client-id';
    process.env.TEST_DHIS_CLIENT_SECRET = 'test-client-secret';
    process.env.TEST_DHIS_USERNAME = 'test-username';
    process.env.TEST_DHIS_PASSWORD = 'test-password';

    await authenticateWithDhis(SERVER_NAME, serverUrl);

    const [request] = requests;
    expect(request.headers.authorization).toBe(
      createBasicHeader('test-client-id', 'test-client-secret'),
    );
    expect(request.body).toMatchObject({
      username: 'test-username',
      password: 'test-password',
    });
  });

  it('rejects when the server refuses the credentials', async () => {
    response = { status: 401, payload: { error: 'invalid_client' } };

    await expect(authenticateWithDhis(SERVER_NAME, serverUrl)).rejects.toThrow('401');
  });
});
