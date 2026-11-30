// http-proxy-middleware v4 is ESM-only, which Jest 29 can't load. No test proxies for real.
const passThrough = (_req, _res, next) => next?.();

module.exports = {
  createProxyMiddleware: () => passThrough,
  fixRequestBody: () => {},
};
