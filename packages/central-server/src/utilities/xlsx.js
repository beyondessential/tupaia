import * as fs from 'node:fs';
import xlsx from 'xlsx';

xlsx.set_fs(fs);

/**
 * SheetJS with an `fs` instance set, for NodeJS ESM support for {@link xlsx.readFile} and
 * {@link xlsx.writeFile}.
 * @see https://docs.sheetjs.com/docs/api/#esm-helpers
 */
export default xlsx;
