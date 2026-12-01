import { groupBy } from 'es-toolkit';
import fs from 'node:fs';
import path from 'node:path';
import xlsx from 'xlsx';
import { convertCellToJson } from '../importSurveys/utilities';

/** Country names are used as keys of the plain object this module returns. */
const assertValidCountryName = countryName => {
  if (countryName === '__proto__') {
    throw new Error(`“${countryName}” is not a valid country name`);
  }
};

const geojsonParser = filePath => {
  const fileContents = fs.readFileSync(filePath, { encoding: 'utf-8' });
  const { features } = JSON.parse(fileContents);

  const entities = features.map(feature => {
    const { properties: entity, geometry, geojson } = feature;
    if (!entity) {
      throw new Error('Each feature must have a "properties" field');
    }
    if (!entity.country_name) {
      throw new Error(`Missing property "country_name" for feature with name ${entity.name}`);
    }
    assertValidCountryName(entity.country_name);

    if (geometry || geojson) {
      entity.geojson = geometry || geojson;
    }

    return entity;
  });

  return groupBy(entities, e => e.country_name);
};

const processXlsxRow = (row, { countryName }) => {
  const entity = { ...row, country_name: countryName };
  const { geojson, attributes, data_service_entity: dataServiceEntity } = row;
  if (geojson) {
    entity.geojson = JSON.parse(geojson);
  }
  if (attributes) {
    entity.attributes = convertCellToJson(attributes);
  }
  if (dataServiceEntity) {
    entity.data_service_entity = convertCellToJson(dataServiceEntity);
  }

  return entity;
};

/** @param {string} filePath */
const xlsxParser = filePath => {
  const workbook = xlsx.readFile(filePath, { raw: false });
  // Iterate `SheetNames` rather than `Sheets`: SheetJS builds `Sheets` by assignment, so a sheet
  // named `__proto__` is missing from its own keys and would otherwise be skipped without error
  return workbook.SheetNames.reduce((entitiesByCountry, countryName) => {
    assertValidCountryName(countryName);
    entitiesByCountry[countryName] = xlsx.utils
      .sheet_to_json(workbook.Sheets[countryName], { defval: null, raw: false })
      .filter(row => Object.values(row).some(value => value !== null))
      .map(row => processXlsxRow(row, { countryName }));
    return entitiesByCountry;
  }, {});
};

const EXTENSION_TO_FILE_PARSER = new Map([
  ['.geojson', geojsonParser],
  ['.xlsx', xlsxParser],
]);

/**
 * @param {string} filePath
 * @returns {Record<string, unknown[]>} Entities grouped by country name
 */
export const extractEntitiesByCountryName = filePath => {
  const extension = path.extname(filePath);
  const parseFile = EXTENSION_TO_FILE_PARSER.get(extension);
  if (parseFile === undefined) {
    throw new Error(`Unsupported file type: ${extension}`);
  }

  return parseFile(filePath);
};
