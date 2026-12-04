import { describe, it, expect } from 'vitest';

import { getDeDuplicatedFileName } from '../../../apiV2/utilities/getDeDuplicatedFileName';

describe('getDeDuplicatedFileName()', () => {
  it('appends a number to file names that clash with existing ones', () => {
    expect(getDeDuplicatedFileName('Certificate.pdf', [])).to.equal('Certificate.pdf');
    expect(getDeDuplicatedFileName('Certificate.pdf', ['Export.csv'])).to.equal('Certificate.pdf');
    expect(getDeDuplicatedFileName('Certificate.pdf', ['Certificate.pdf', 'Export.csv'])).to.equal(
      'Certificate(1).pdf',
    );
    expect(
      getDeDuplicatedFileName('Certificate.pdf', [
        'Certificate.pdf',
        'Certificate(1).pdf',
        'Export.csv',
      ]),
    ).to.equal('Certificate(2).pdf');
  });

  it('handles odd extensions', () => {
    expect(getDeDuplicatedFileName('Certificate', ['Certificate', 'Export.csv'])).to.equal(
      'Certificate(1)',
    );
    expect(getDeDuplicatedFileName('.Certificate', ['.Certificate', 'Export.csv'])).to.equal(
      '.Certificate(1)',
    );
    expect(
      getDeDuplicatedFileName('Certificate.final.pdf', ['Certificate.final.pdf', 'Export.csv']),
    ).to.equal('Certificate.final(1).pdf');
  });
});
