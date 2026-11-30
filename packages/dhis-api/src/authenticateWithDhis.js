import { ResourceOwnerPassword } from 'simple-oauth2';

export const authenticateWithDhis = async (serverName, serverUrl) => {
  const getServerVariable = variableName =>
    process.env[`${serverName.toUpperCase()}_${variableName}`] || process.env[variableName];
  const clientId = getServerVariable('DHIS_CLIENT_ID');
  const clientSecret = getServerVariable('DHIS_CLIENT_SECRET');
  const username = getServerVariable('DHIS_USERNAME');
  const password = getServerVariable('DHIS_PASSWORD');

  const tokenHost = getServerVariable('DHIS_AUTH_TOKEN_HOST') || serverUrl;
  const tokenPath = getServerVariable('DHIS_AUTH_TOKEN_PATH') || '/uaa/oauth/token';

  const client = new ResourceOwnerPassword({
    client: {
      id: clientId,
      secret: clientSecret,
    },
    auth: {
      tokenHost,
      tokenPath,
    },
  });

  return await client.getToken({ username, password });
};
