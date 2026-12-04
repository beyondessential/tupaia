import {
  createServer,
  type IncomingHttpHeaders,
  type RequestListener,
  type Server,
} from 'node:http';
import { openAsBlob } from 'node:fs';
import { basename } from 'node:path';

type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

type FormPart = { name: string; value: string } | { name: string; filePath: string };

export interface TestResponseError extends Error {
  status: number;
  text: string;
  method: HttpMethod;
  path: string;
}

export interface TestResponse {
  status: number;
  /** Alias of `status` */
  statusCode: number;
  /** Whether the status is 2xx */
  ok: boolean;
  /** Lower-case header names. `set-cookie` is an array, with an item for each cookie. */
  headers: IncomingHttpHeaders;
  /** Media type, without parameters, e.g. `application/json` */
  type: string;
  /** Raw body, for JSON and text responses */
  text: string;
  /** Parsed JSON for JSON responses, a `Buffer` for binary ones, otherwise `{}` */
  body: any;
  /** Present for 4xx and 5xx responses */
  error: TestResponseError | false;
}

/**
 * Appends `value` under `key` the way `qs.stringify(value, { indices: false })` would: arrays
 * repeat the key, nested objects use `key[child]`, and `undefined` is skipped.
 */
const appendQueryParam = (searchParams: URLSearchParams, key: string, value: unknown): void => {
  if (value === undefined) return;
  if (value === null) {
    searchParams.append(key, '');
  } else if (Array.isArray(value)) {
    for (const item of value) appendQueryParam(searchParams, key, item);
  } else if (value instanceof Date) {
    searchParams.append(key, value.toISOString());
  } else if (typeof value === 'object') {
    for (const [childKey, childValue] of Object.entries(value)) {
      appendQueryParam(searchParams, `${key}[${childKey}]`, childValue);
    }
  } else {
    searchParams.append(key, String(value));
  }
};

const listen = (handler: RequestListener) =>
  new Promise<Server>((resolve, reject) => {
    const server = createServer(handler);
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => resolve(server));
  });

const close = (server: Server) =>
  new Promise<void>((resolve, reject) => {
    server.closeAllConnections();
    server.close(error => (error ? reject(error) : resolve()));
  });

const isJson = (type: string) => /[/+]json$/.test(type);
const isText = (type: string) =>
  type.startsWith('text/') || type === 'application/x-www-form-urlencoded';

/**
 * A request to an app, sent when awaited. A drop-in replacement for the subset of `supertest` that
 * our tests use: it starts the app on an ephemeral port, sends the request with `fetch` (without
 * following redirects) and stops the app again.
 *
 * @example
 * const response = await new TestRequest(app, 'POST', '/v1/login').set('Authorization', header).send(body);
 */
export class TestRequest implements PromiseLike<TestResponse> {
  private readonly headers = new Headers();
  private readonly searchParams = new URLSearchParams();
  private readonly formParts: FormPart[] = [];
  private body: unknown;
  private response?: Promise<TestResponse>;

  public constructor(
    private readonly app: RequestListener,
    private readonly method: HttpMethod,
    private readonly path: string,
  ) {}

  public set(name: string, value: string) {
    this.headers.set(name, value);
    return this;
  }

  public query(params: Record<string, unknown>) {
    for (const [key, value] of Object.entries(params)) {
      appendQueryParam(this.searchParams, key, value);
    }
    return this;
  }

  /** Sends `body` as JSON, unless it is a string, which is sent as is. */
  public send(body: unknown) {
    this.body = body;
    return this;
  }

  /** Adds a multipart form field. */
  public field(name: string, value: string) {
    this.formParts.push({ name, value });
    return this;
  }

  /** Adds a file from disk as a multipart form field. */
  public attach(name: string, filePath: string) {
    this.formParts.push({ name, filePath });
    return this;
  }

  public then<TResult1 = TestResponse, TResult2 = never>(
    onFulfilled?: ((value: TestResponse) => TResult1 | PromiseLike<TResult1>) | null,
    onRejected?: ((reason: unknown) => TResult2 | PromiseLike<TResult2>) | null,
  ): Promise<TResult1 | TResult2> {
    this.response ??= this.execute();
    return this.response.then(onFulfilled, onRejected);
  }

  private async buildBody(): Promise<RequestInit['body']> {
    if (this.formParts.length > 0) {
      const formData = new FormData();
      for (const part of this.formParts) {
        if ('value' in part) {
          formData.append(part.name, part.value);
        } else {
          formData.append(part.name, await openAsBlob(part.filePath), basename(part.filePath));
        }
      }
      return formData;
    }

    if (this.body === undefined) return undefined;
    if (typeof this.body === 'string') return this.body;
    if (!this.headers.has('Content-Type')) this.headers.set('Content-Type', 'application/json');
    return JSON.stringify(this.body);
  }

  private async execute(): Promise<TestResponse> {
    const body = await this.buildBody();
    const server = await listen(this.app);
    try {
      const { port } = server.address() as { port: number };
      const separator = this.path.includes('?') ? '&' : '?';
      const query = this.searchParams.size > 0 ? `${separator}${this.searchParams}` : '';
      const response = await fetch(`http://127.0.0.1:${port}${this.path}${query}`, {
        method: this.method,
        headers: this.headers,
        body,
        redirect: 'manual',
      });
      return await this.toTestResponse(response);
    } finally {
      await close(server);
    }
  }

  private async toTestResponse(response: Response): Promise<TestResponse> {
    const { status } = response;
    const type = response.headers.get('Content-Type')?.split(';')[0].trim().toLowerCase() ?? '';

    let text = '';
    let body: unknown = {};
    if (isJson(type)) {
      text = await response.text();
      body = text ? JSON.parse(text) : {};
    } else if (isText(type)) {
      text = await response.text();
    } else if (type) {
      body = Buffer.from(await response.arrayBuffer());
    }

    const headers: IncomingHttpHeaders = Object.fromEntries(response.headers);
    const cookies = response.headers.getSetCookie();
    if (cookies.length > 0) headers['set-cookie'] = cookies;

    const isError = status >= 400;
    const error = isError
      ? Object.assign(new Error(`cannot ${this.method} ${this.path} (${status})`), {
          status,
          text,
          method: this.method,
          path: this.path,
        })
      : false;

    return {
      status,
      statusCode: status,
      ok: status >= 200 && status < 300,
      headers,
      type,
      text,
      body,
      error,
    };
  }
}
