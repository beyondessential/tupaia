import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { extractEntitiesByCountryName } from '../../../../apiV2/import/importEntities/extractEntitiesByCountryName';
import xlsx from '../../../../utilities/xlsx';

describe('extractEntitiesByCountryName()', () => {
  let tempDir;

  beforeAll(() => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'extractEntitiesByCountryName-'));
  });

  afterAll(() => {
    fs.rmSync(tempDir, { recursive: true, force: true });
  });

  const writeGeojson = (fileName, features) => {
    const filePath = path.join(tempDir, fileName);
    fs.writeFileSync(filePath, JSON.stringify({ type: 'FeatureCollection', features }));
    return filePath;
  };

  /** @param {Record<string, unknown[][]>} rowsBySheetName First row of each sheet is the header */
  const writeXlsx = (fileName, rowsBySheetName) => {
    const workbook = xlsx.utils.book_new();
    for (const [sheetName, rows] of Object.entries(rowsBySheetName)) {
      xlsx.utils.book_append_sheet(workbook, xlsx.utils.aoa_to_sheet(rows), sheetName);
    }
    const filePath = path.join(tempDir, fileName);
    xlsx.writeFile(workbook, filePath);
    return filePath;
  };

  const point = coordinates => ({ type: 'Point', coordinates });

  describe('.geojson', () => {
    it('groups entities by country_name, keeping each feature’s properties', () => {
      const filePath = writeGeojson('grouping.geojson', [
        { properties: { code: 'TO_A', name: 'A', country_name: 'Tonga' } },
        { properties: { code: 'FJ_B', name: 'B', country_name: 'Fiji' } },
        { properties: { code: 'TO_C', name: 'C', country_name: 'Tonga' } },
      ]);

      const result = extractEntitiesByCountryName(filePath);

      expect(result).to.be.an.instanceOf(Map);
      expect([...result.keys()]).to.deep.equal(['Tonga', 'Fiji']);
      expect(result.get('Tonga')).to.deep.equal([
        { code: 'TO_A', name: 'A', country_name: 'Tonga' },
        { code: 'TO_C', name: 'C', country_name: 'Tonga' },
      ]);
      expect(result.get('Fiji')).to.deep.equal([{ code: 'FJ_B', name: 'B', country_name: 'Fiji' }]);
    });

    it('sets geojson from the feature’s geometry', () => {
      const geometry = point([175.2, -21.1]);
      const filePath = writeGeojson('geometry.geojson', [
        { geometry, properties: { code: 'TO_A', country_name: 'Tonga' } },
      ]);

      const [entity] = extractEntitiesByCountryName(filePath).get('Tonga');

      expect(entity.geojson).to.deep.equal(geometry);
    });

    it('falls back to a feature-level geojson field when there is no geometry', () => {
      const geojson = point([175.2, -21.1]);
      const filePath = writeGeojson('geojsonField.geojson', [
        { geojson, properties: { code: 'TO_A', country_name: 'Tonga' } },
      ]);

      const [entity] = extractEntitiesByCountryName(filePath).get('Tonga');

      expect(entity.geojson).to.deep.equal(geojson);
    });

    it('prefers geometry over a feature-level geojson field', () => {
      const geometry = point([175.2, -21.1]);
      const filePath = writeGeojson('both.geojson', [
        {
          geometry,
          geojson: point([0, 0]),
          properties: { code: 'TO_A', country_name: 'Tonga' },
        },
      ]);

      const [entity] = extractEntitiesByCountryName(filePath).get('Tonga');

      expect(entity.geojson).to.deep.equal(geometry);
    });

    it('leaves geojson unset when the feature has neither geometry nor geojson', () => {
      const filePath = writeGeojson('noGeometry.geojson', [
        { geometry: null, properties: { code: 'TO_A', country_name: 'Tonga' } },
      ]);

      const [entity] = extractEntitiesByCountryName(filePath).get('Tonga');

      expect(entity).to.not.have.property('geojson');
    });

    it('throws when a feature has no properties', () => {
      const filePath = writeGeojson('noProperties.geojson', [{ geometry: point([0, 0]) }]);

      expect(() => extractEntitiesByCountryName(filePath)).to.throw(
        'Each feature must have a "properties" field',
      );
    });

    it('throws when a feature has no country_name, naming the feature', () => {
      const filePath = writeGeojson('noCountryName.geojson', [
        { properties: { code: 'TO_A', name: 'Nuku’alofa' } },
      ]);

      expect(() => extractEntitiesByCountryName(filePath)).to.throw(
        'Missing property "country_name" for feature with name Nuku’alofa',
      );
    });

    it('returns an empty map when there are no features', () => {
      const filePath = writeGeojson('empty.geojson', []);

      expect(extractEntitiesByCountryName(filePath).size).to.equal(0);
    });
  });

  describe('.xlsx', () => {
    it('groups entities by sheet name, setting country_name from the sheet name', () => {
      const filePath = writeXlsx('grouping.xlsx', {
        Tonga: [
          ['code', 'name'],
          ['TO_A', 'A'],
          ['TO_C', 'C'],
        ],
        Fiji: [
          ['code', 'name'],
          ['FJ_B', 'B'],
        ],
      });

      const result = extractEntitiesByCountryName(filePath);

      expect(result).to.be.an.instanceOf(Map);
      expect([...result.keys()]).to.deep.equal(['Tonga', 'Fiji']);
      expect(result.get('Tonga')).to.deep.equal([
        { code: 'TO_A', name: 'A', country_name: 'Tonga' },
        { code: 'TO_C', name: 'C', country_name: 'Tonga' },
      ]);
      expect(result.get('Fiji')).to.deep.equal([{ code: 'FJ_B', name: 'B', country_name: 'Fiji' }]);
    });

    it('uses the sheet name over any country_name column', () => {
      const filePath = writeXlsx('countryNameColumn.xlsx', {
        Tonga: [
          ['code', 'country_name'],
          ['TO_A', 'Fiji'],
        ],
      });

      const [entity] = extractEntitiesByCountryName(filePath).get('Tonga');

      expect(entity.country_name).to.equal('Tonga');
    });

    it('returns cell values as formatted text and empty cells as null', () => {
      const filePath = writeXlsx('cellValues.xlsx', {
        Tonga: [
          ['code', 'latitude', 'type'],
          ['TO_A', -21.1, null],
        ],
      });

      const [entity] = extractEntitiesByCountryName(filePath).get('Tonga');

      expect(entity).to.deep.equal({
        code: 'TO_A',
        latitude: '-21.1',
        type: null,
        country_name: 'Tonga',
      });
    });

    it('skips rows where every cell is empty', () => {
      const filePath = writeXlsx('emptyRows.xlsx', {
        Tonga: [
          ['code', 'name'],
          ['TO_A', 'A'],
          [null, null],
          ['TO_C', 'C'],
        ],
      });

      const entities = extractEntitiesByCountryName(filePath).get('Tonga');

      expect(entities.map(e => e.code)).to.deep.equal(['TO_A', 'TO_C']);
    });

    it('returns an empty list for a sheet with only a header row', () => {
      const filePath = writeXlsx('headerOnly.xlsx', { Tonga: [['code', 'name']] });

      const result = extractEntitiesByCountryName(filePath);

      expect(result.get('Tonga')).to.deep.equal([]);
    });

    it('parses the geojson column as JSON', () => {
      const geojson = point([175.2, -21.1]);
      const filePath = writeXlsx('geojson.xlsx', {
        Tonga: [
          ['code', 'geojson'],
          ['TO_A', JSON.stringify(geojson)],
        ],
      });

      const [entity] = extractEntitiesByCountryName(filePath).get('Tonga');

      expect(entity.geojson).to.deep.equal(geojson);
    });

    it('throws when the geojson column is not valid JSON', () => {
      const filePath = writeXlsx('invalidGeojson.xlsx', {
        Tonga: [
          ['code', 'geojson'],
          ['TO_A', '{not json'],
        ],
      });

      expect(() => extractEntitiesByCountryName(filePath)).to.throw(SyntaxError);
    });

    it('parses the attributes and data_service_entity columns as key: value lines', () => {
      const filePath = writeXlsx('keyValueColumns.xlsx', {
        Tonga: [
          ['code', 'attributes', 'data_service_entity'],
          ['TO_A', 'type: clinic\nbeds: 12', 'dhis_id: abc123'],
        ],
      });

      const [entity] = extractEntitiesByCountryName(filePath).get('Tonga');

      expect(entity.attributes).to.deep.equal({ type: 'clinic', beds: '12' });
      expect(entity.data_service_entity).to.deep.equal({ dhis_id: 'abc123' });
    });

    it('leaves empty geojson, attributes and data_service_entity cells as null', () => {
      const filePath = writeXlsx('emptySpecialColumns.xlsx', {
        Tonga: [
          ['code', 'geojson', 'attributes', 'data_service_entity'],
          ['TO_A', null, null, null],
        ],
      });

      const [entity] = extractEntitiesByCountryName(filePath).get('Tonga');

      expect(entity).to.include({ geojson: null, attributes: null, data_service_entity: null });
    });
  });

  describe('unsupported file types', () => {
    it('throws for an extension with no parser', () => {
      const filePath = path.join(tempDir, 'entities.csv');
      fs.writeFileSync(filePath, 'code,name\nTO_A,A\n');

      expect(() => extractEntitiesByCountryName(filePath)).to.throw('Unsupported file type: .csv');
    });

    it('throws for a file with no extension', () => {
      expect(() => extractEntitiesByCountryName(path.join(tempDir, 'entities'))).to.throw(
        'Unsupported file type: ',
      );
    });
  });
});
