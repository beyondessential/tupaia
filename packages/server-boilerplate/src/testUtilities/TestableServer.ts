import type { Express } from 'express';
import { TestRequest } from './TestRequest';

type RequestOptions = { headers?: Record<string, string>; query?: Record<string, any>; body?: any };

export class TestableServer {
  private readonly app: Express;
  private readonly version: number;
  private readonly defaultHeaders: Record<string, string>;
  private readonly defaultQuery: Record<string, string>;

  public constructor(app: Express, version = 1) {
    this.app = app;
    this.version = version;
    this.defaultHeaders = {};
    this.defaultQuery = {};
  }

  private getVersionedEndpoint = (endpoint: string) => `/v${this.version}/${endpoint}`;

  public get(endpoint: string, options: RequestOptions = {}) {
    return this.request('GET', endpoint, options);
  }

  public post(endpoint: string, options: RequestOptions = {}) {
    return this.request('POST', endpoint, options);
  }

  public put(endpoint: string, options: RequestOptions = {}) {
    return this.request('PUT', endpoint, options);
  }

  public delete(endpoint: string, options: RequestOptions = {}) {
    return this.request('DELETE', endpoint, options);
  }

  public setDefaultHeader(name: string, value: string) {
    this.defaultHeaders[name] = value;
  }

  public setDefaultQueryParam(name: string, value: string) {
    this.defaultQuery[name] = value;
  }

  private request(
    method: ConstructorParameters<typeof TestRequest>[1],
    endpoint: string,
    options: RequestOptions,
  ) {
    const { headers, query, body } = options;
    const request = new TestRequest(this.app, method, this.getVersionedEndpoint(endpoint));

    for (const [key, value] of Object.entries({ ...this.defaultHeaders, ...headers })) {
      request.set(key, value);
    }

    request.query({ ...this.defaultQuery, ...query });

    if (body) {
      request.send(body);
    }
    return request;
  }
}
