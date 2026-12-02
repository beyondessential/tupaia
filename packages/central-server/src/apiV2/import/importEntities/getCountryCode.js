import { getCode as getCountryIsoCode } from 'countrynames';

import { ImportValidationError } from '@tupaia/utils';

// We sometimes use non-official names for countries. The most obvious example is Demo Land, but
// also Laos instead of Laos People's Democratic Republic, etc.
const UNOFFICIAL_NAME_TO_CODE = new Map([
  ['demo land', 'DL'],
  ['congo (the)', 'CG'],
  ['laos', 'LA'],
  ["côte d'ivoire", 'CI'],
  ['federated states of micronesia', 'FM'],
  ['pitcairn islands', 'PI'],
]);

export const getCountryCode = countryName => {
  const countryCode =
    UNOFFICIAL_NAME_TO_CODE.get(countryName.toLowerCase()) ?? getCountryIsoCode(countryName);
  if (!countryCode) throw new ImportValidationError(`${countryName} is not a recognised country`);
  return countryCode;
};
