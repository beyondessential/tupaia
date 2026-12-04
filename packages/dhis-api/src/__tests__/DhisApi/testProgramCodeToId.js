import { it, expect, vi } from 'vitest';
import { createDhisApi } from './helpers';

const PROGRAM = { code: 'PROGRAM_CODE', id: 'program_dhisId' };

const fetchStub = vi.fn(async () => ({ programs: [] }));
vi.when(fetchStub)
  .calledWith(
    'programs',
    {
      fields: expect.arrayContaining(['id']),
      filter: { code: PROGRAM.code },
    },
    undefined,
  )
  .thenResolve({ programs: [{ id: PROGRAM.id }] });

const dhisApi = createDhisApi({ fetch: fetchStub });

export const testProgramCodeToId = () => {
  it('non existing program', () =>
    expect(dhisApi.programCodeToId('NON_EXISTING_CODE')).rejects.toThrow('Program not found'));

  it('existing program', () =>
    expect(dhisApi.programCodeToId(PROGRAM.code)).resolves.toStrictEqual(PROGRAM.id));
};
