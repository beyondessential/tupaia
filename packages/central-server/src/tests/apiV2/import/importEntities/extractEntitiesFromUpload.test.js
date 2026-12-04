import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, it, expect } from 'vitest';
import xlsx from '../../../../utilities/xlsx';

import { extractEntitiesFromUpload } from '../../../../apiV2/import/importEntities/extractEntitiesFromUpload';

const writeXlsx = rows => {
  const worksheet = xlsx.utils.json_to_sheet(rows);
  const workbook = xlsx.utils.book_new();
  xlsx.utils.book_append_sheet(workbook, worksheet, 'Entities');
  const filePath = path.join(os.tmpdir(), `extract-entities-test-${Date.now()}-${Math.random()}.xlsx`);
  xlsx.writeFile(workbook, filePath);
  return filePath;
};

describe('extractEntitiesFromUpload', () => {
  it('parses a key: value attributes cell into an object (round-trips the exporter format)', () => {
    // The exporter writes attributes as newline-separated `key: value` lines;
    // the importer reads them back with convertCellToJson (matching dev). Every
    // value stays a string.
    const filePath = writeXlsx([{ code: 'TEST_X', attributes: 'andrewtest: true\ncount: 5' }]);
    try {
      const [entity] = extractEntitiesFromUpload(filePath);
      expect(entity.attributes).to.deep.equal({ andrewtest: 'true', count: '5' });
    } finally {
      fs.unlinkSync(filePath);
    }
  });

  it('also parses a key: value data_service_entity cell', () => {
    const filePath = writeXlsx([{ code: 'TEST_X', data_service_entity: 'dhisId: abc' }]);
    try {
      const [entity] = extractEntitiesFromUpload(filePath);
      expect(entity.data_service_entity).to.deep.equal({ dhisId: 'abc' });
    } finally {
      fs.unlinkSync(filePath);
    }
  });

  it('leaves a blank attributes cell untouched', () => {
    const filePath = writeXlsx([{ code: 'TEST_X', name: 'No attrs' }]);
    try {
      const [entity] = extractEntitiesFromUpload(filePath);
      expect(entity.attributes).to.be.undefined;
    } finally {
      fs.unlinkSync(filePath);
    }
  });

  it('normalises an empty attributes cell to undefined, not an empty string', () => {
    // The exporter writes empty/`{}` attributes as a blank cell. When other rows
    // populate the column, the blank cell reads as "" — which must become
    // undefined (skipped) rather than reaching the jsonb column as an empty
    // string (invalid JSON).
    const filePath = writeXlsx([
      { code: 'HAS_ATTRS', attributes: 'x: 1' },
      { code: 'EMPTY_ATTRS', attributes: '' },
    ]);
    try {
      const entities = extractEntitiesFromUpload(filePath);
      const empty = entities.find(e => e.code === 'EMPTY_ATTRS');
      expect(empty.attributes).to.be.undefined;
    } finally {
      fs.unlinkSync(filePath);
    }
  });
});
