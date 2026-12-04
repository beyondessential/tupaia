import type { Express } from 'express';
import os from 'node:os';
import { publicIpv4 } from 'public-ip';
import winston from 'winston';

const REFRESH_INTERVAL_MS = 60_000;

/**
 * The server’s own interface addresses are trusted without a lookup, so requests that egress via
 * them (e.g. IPv6) aren't all attributed to one IP. A NATed public IPv4 address isn't on any
 * interface, so it relies on the lookup, or on `TRUSTED_PROXY_IPS` if the lookup can fail.
 *
 * This extends trust to no one new: only this host can connect from its own addresses, and it can
 * already connect via loopback, which is trusted.
 */
const getOwnInterfaceIPs = () =>
  Object.values(os.networkInterfaces())
    .flatMap(networkInterfaces => networkInterfaces ?? [])
    .filter(networkInterface => !networkInterface.internal)
    .map(networkInterface => networkInterface.address);

const setTrustedProxies = async (app: Express) => {
  const trustedProxyIPs = [
    ...(process.env.TRUSTED_PROXY_IPS
      ? process.env.TRUSTED_PROXY_IPS.split(',').map(ip => ip.trim())
      : []),
    ...getOwnInterfaceIPs(),
  ];

  // Set before awaiting, so requests aren't handled untrusted before the public IP resolves
  if (!app.get('trust proxy')) {
    app.set('trust proxy', ['loopback', ...trustedProxyIPs]);
  }

  try {
    const publicIp = await publicIpv4();
    app.set('trust proxy', ['loopback', ...trustedProxyIPs, publicIp]);
  } catch (err) {
    winston.error('Error fetching public IP:', err);
  }
};

/**
 * Trust proxies so that `req.ip` is the client's IP address (needed for rate limiting). Requests
 * arrive via nginx on loopback, or from other servers via the public URL, in which case the
 * server's own public IP appears in X-Forwarded-For.
 *
 * Refreshed periodically, because the server's IP address can change while it is running.
 */
export const trustProxies = (app: Express) => {
  void setTrustedProxies(app);
  setInterval(() => setTrustedProxies(app), REFRESH_INTERVAL_MS).unref();
};
