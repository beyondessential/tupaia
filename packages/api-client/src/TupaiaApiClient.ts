import type { AuthHandler } from './types';
import {
  ApiConnection,
  AuthApi,
  CentralApi,
  DataTableApi,
  EntityApi,
  ReportApi,
  WebConfigApi,
  type AuthApiInterface,
  type CentralApiInterface,
  type DataTableApiInterface,
  type EntityApiInterface,
  type ReportApiInterface,
  type WebConfigApiInterface,
  type ApiConnectionOptions,
} from './connections';
import { PRODUCTION_BASE_URLS, type ServiceBaseUrlSet } from './constants';
import { SyncApi, type SyncApiInterface } from './connections/SyncApi';

export class TupaiaApiClient {
  public readonly entity: EntityApiInterface;
  public readonly central: CentralApiInterface;
  public readonly dataTable: DataTableApiInterface;
  public readonly auth: AuthApiInterface;
  public readonly report: ReportApiInterface;
  public readonly webConfig: WebConfigApiInterface;
  public readonly sync: SyncApiInterface;

  public constructor(
    authHandler: AuthHandler,
    baseUrls: ServiceBaseUrlSet = PRODUCTION_BASE_URLS,
    options?: ApiConnectionOptions,
  ) {
    this.auth = new AuthApi(new ApiConnection(authHandler, baseUrls.auth, options));
    this.entity = new EntityApi(new ApiConnection(authHandler, baseUrls.entity, options));
    this.central = new CentralApi(new ApiConnection(authHandler, baseUrls.central, options));
    this.report = new ReportApi(new ApiConnection(authHandler, baseUrls.report, options));
    this.dataTable = new DataTableApi(new ApiConnection(authHandler, baseUrls.dataTable, options));
    this.webConfig = new WebConfigApi(new ApiConnection(authHandler, baseUrls.webConfig, options));
    this.sync = new SyncApi(new ApiConnection(authHandler, baseUrls.sync, options));
  }
}
