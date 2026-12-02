import type { Response as ExpressResponse } from 'express';
import { pipeline } from 'node:stream/promises';
import type { ReadableStream as NodeReadableStream } from 'node:stream/web';
import { stringify } from 'qs';

import { CustomError } from '@tupaia/utils';
import type { AuthHandler, QueryParameters } from '../types';

export type RequestBody = Record<string, unknown> | Record<string, unknown>[];

interface FetchConfig extends RequestInit {
  headers: {
    Authorization: string;
    'Content-Type'?: string;
    'X-Client-Version'?: string;
  };
}

const DEFAULT_MAX_WAIT_TIME = 120_000; // 120 seconds

export interface ApiConnectionOptions {
  /** Optional headers to send with every API request */
  headers?: { 'X-Client-Version'?: string };
  /** Max time (ms) to wait for response headers. Does not limit how long the body takes */
  timeout?: number;
}

export class ApiConnection {
  private readonly authHandler: AuthHandler;

  private readonly baseUrl: string;

  private readonly headerOverrides?: ApiConnectionOptions['headers'];

  private readonly timeout: number;

  public constructor(
    authHandler: AuthHandler,
    baseUrl: string,
    options: ApiConnectionOptions = {},
  ) {
    this.authHandler = authHandler;
    this.baseUrl = baseUrl;
    this.headerOverrides = options.headers;
    this.timeout = options.timeout ?? DEFAULT_MAX_WAIT_TIME;
  }

  public async get<T = any>(endpoint: string, queryParameters?: QueryParameters | null) {
    return this.request<T>('GET', endpoint, queryParameters);
  }

  public async post<T = any>(
    endpoint: string,
    queryParameters?: QueryParameters | null,
    body?: RequestBody | null,
  ) {
    return this.request<T>('POST', endpoint, queryParameters, body);
  }

  public async put<T = any>(
    endpoint: string,
    queryParameters?: QueryParameters | null,
    body?: RequestBody | null,
  ) {
    return this.request<T>('PUT', endpoint, queryParameters, body);
  }

  public async delete<T = any>(endpoint: string, queryParameters?: QueryParameters | null) {
    return this.request<T>('DELETE', endpoint, queryParameters);
  }

  public async pipeStream(
    response: ExpressResponse,
    endpoint: string,
    queryParameters?: QueryParameters | null,
  ) {
    const fetchedResponse = await this.fetchResponse('GET', endpoint, queryParameters);
    if (!fetchedResponse.body) {
      throw new Error(`No response body to stream from ${endpoint}`);
    }
    await pipeline(fetchedResponse.body as NodeReadableStream, response);
  }

  private async fetchResponse(
    requestMethod: string,
    endpoint: string,
    queryParameters?: QueryParameters | null,
    body?: RequestBody | null,
  ) {
    const queryUrl = this.stringifyQuery(this.baseUrl, endpoint, queryParameters || {});
    const fetchConfig: FetchConfig = {
      method: requestMethod || 'GET',
      headers: {
        Authorization: await this.authHandler.getAuthHeader(),
        'Content-Type': 'application/json',
        ...this.headerOverrides,
      },
    };
    if (body) {
      fetchConfig.body = JSON.stringify(body);
    }

    return this.fetchWithTimeout(queryUrl, fetchConfig);
  }

  private async request<T = any>(
    requestMethod: string,
    endpoint: string,
    queryParameters?: QueryParameters | null,
    body?: RequestBody | null,
  ): Promise<T> {
    const response = await this.fetchResponse(requestMethod, endpoint, queryParameters, body);

    await this.verifyResponse(response);

    const contentType = response.headers.get('content-type');
    if (contentType?.startsWith('application/json')) {
      return response.json() as Promise<T>;
    }
    // If the content isn't json we expect the receiving code to parse it

    return response as T;
  }

  private async fetchWithTimeout(url: string, config: RequestInit): Promise<Response> {
    // Not simply passing `signal: AbortSignal.timeout(timeout)` to `fetch`. Only time out waiting
    // for response headers. Once headers arrive, let the body take as long as it needs.
    // (e.g. Streamed sync pulls, large exports.)
    const controller = new AbortController();
    const timer = setTimeout(
      () =>
        controller.abort(
          new DOMException(
            `${config.method || 'GET'} ${url} timed out after ${this.timeout.toLocaleString()}ms`,
            'TimeoutError',
          ),
        ),
      this.timeout,
    );
    try {
      return await fetch(url, { ...config, signal: controller.signal });
    } finally {
      clearTimeout(timer);
    }
  }

  private async verifyResponse(response: Response): Promise<void> {
    if (response.ok) return;

    const contentType = response.headers.get('content-type');
    if (contentType?.startsWith('application/json')) {
      const responseJson = (await response.json()) as { error?: string; message?: string };
      throw new CustomError(
        {
          responseText: `API error ${response.status}: ${
            responseJson.error || responseJson.message
          }`,
          responseStatus: response.status,
        },
        {},
      );
    }
    if (contentType?.startsWith('text/html')) {
      throw new CustomError(
        {
          responseStatus: response.status,
          responseText: `${response.statusText}: Expected application/json but got ${contentType}`,
        },
        { responseBody: await response.text() },
      );
    }
  }

  private stringifyQuery(baseUrl = '', endpoint: string, queryParams: QueryParameters): string {
    const urlAndEndpoint = baseUrl ? `${baseUrl}/${endpoint}` : endpoint;

    const queryString = stringify(queryParams);

    return queryString ? `${urlAndEndpoint}?${queryString}` : `${urlAndEndpoint}`;
  }
}
