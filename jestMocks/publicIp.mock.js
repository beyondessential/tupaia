// public-ip v5+ is ESM-only, which Jest 29 can't load. Tests should never look up the real IP.
const fakeIpLookup = async () => '127.0.0.1';

module.exports = {
  publicIp: fakeIpLookup,
  publicIpv4: fakeIpLookup,
  publicIpv6: async () => '::1',
};
