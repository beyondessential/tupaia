import { fetchWithTimeout, verifyResponseStatus, stringifyQuery } from '@tupaia/utils';

import type { QueryParameters, RequestBody } from '../types';
import type { AuthHandler } from './types';

type CustomHeaders = {
  'x-forwarded-for'?: string;
};

/**
 * @deprecated use @tupaia/api-client
 */
export class ApiConnection {
  public authHandler: AuthHandler;
  public baseUrl!: string;

  public constructor(authHandler: AuthHandler) {
    this.authHandler = authHandler;
  }

  protected async get<T = any>(endpoint: string, queryParameters: QueryParameters = {}) {
    return this.request<T>('GET', endpoint, queryParameters);
  }

  protected async post<T = any>(
    endpoint: string,
    queryParameters: QueryParameters,
    body: RequestBody,
    headers: CustomHeaders = {},
  ) {
    return this.request<T>('POST', endpoint, queryParameters, body, headers);
  }

  protected async put<T = any>(
    endpoint: string,
    queryParameters: QueryParameters,
    body: RequestBody,
  ) {
    return this.request<T>('PUT', endpoint, queryParameters, body);
  }

  protected async delete<T = any>(endpoint: string) {
    return this.request<T>('DELETE', endpoint);
  }

  private async request<T = any>(
    requestMethod: string,
    endpoint: string,
    queryParameters: QueryParameters = {},
    body?: RequestBody,
    headers: CustomHeaders = {},
  ): Promise<T> {
    const queryUrl = stringifyQuery(this.baseUrl, endpoint, queryParameters);
    const fetchConfig: RequestInit = {
      method: requestMethod || 'GET',
      headers: {
        Authorization: await this.authHandler.getAuthHeader(),
        'Content-Type': 'application/json',
        ...headers,
      },
    };
    if (body) {
      fetchConfig.body = JSON.stringify(body);
    }

    const response = await fetchWithTimeout(queryUrl, fetchConfig);
    await verifyResponseStatus(response);
    return response.json() as Promise<T>;
  }
}
