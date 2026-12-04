import { describe, it, beforeEach, expect, vi } from 'vitest';
import { NextFunction } from 'express';
import { EntityDescendantsRoute } from '../routes';

const getDescendantsOfEntity = vi.fn().mockResolvedValue([]);
const fetchResources = vi.fn().mockResolvedValue([]);
const findById = vi.fn();

const makeMockRequest = (overwrites: any) => ({
  query: { filter: {} },
  session: undefined,
  models: {
    entity: { findById },
  },
  ctx: {
    services: {
      entity: { getDescendantsOfEntity },
      // Present so we can assert the parent lookup no longer routes through the
      // admin-panel-scoped central entities endpoint (the cause of the 500).
      central: { fetchResources },
    },
  },
  ...overwrites,
});

const mockResponse: any = { json: vi.fn(), status: vi.fn() };
const mockNext: NextFunction = vi.fn();

class TestableEntityDescendantsRoute extends EntityDescendantsRoute {
  public constructor(params: any) {
    const req = makeMockRequest(params);
    // @ts-ignore
    super(req, mockResponse, mockNext);
  }
}

describe('EntityDescendantsRoute', () => {
  beforeEach(() => vi.clearAllMocks());

  it('resolves parentId → code via the DB (not the admin-panel-scoped central endpoint) and filters to children', async () => {
    findById.mockResolvedValue({ id: 'parent-id', code: 'PARENT_CODE' });
    const route = new TestableEntityDescendantsRoute({
      query: { filter: { projectCode: 'explore', countryCode: 'DL', parentId: 'parent-id' } },
    });

    await route.buildResponse();

    expect(findById).toHaveBeenCalledWith('parent-id');
    expect(fetchResources).not.toHaveBeenCalled();
    expect(getDescendantsOfEntity).toHaveBeenCalledWith(
      'explore',
      'PARENT_CODE',
      expect.objectContaining({
        filter: expect.objectContaining({
          generational_distance: { comparator: '=', comparisonValue: 1 },
        }),
      }),
      false,
      true,
    );
  });

  it('resolves grandparentId → code and filters to grandchildren', async () => {
    findById.mockResolvedValue({ id: 'gp-id', code: 'GRANDPARENT_CODE' });
    const route = new TestableEntityDescendantsRoute({
      query: { filter: { projectCode: 'explore', countryCode: 'DL', grandparentId: 'gp-id' } },
    });

    await route.buildResponse();

    expect(findById).toHaveBeenCalledWith('gp-id');
    expect(getDescendantsOfEntity).toHaveBeenCalledWith(
      'explore',
      'GRANDPARENT_CODE',
      expect.objectContaining({
        filter: expect.objectContaining({
          generational_distance: { comparator: '=', comparisonValue: 2 },
        }),
      }),
      false,
      true,
    );
  });

  it('throws a clear error (not a cryptic destructure) when the parent id has no entity', async () => {
    findById.mockResolvedValue(null);
    const route = new TestableEntityDescendantsRoute({
      query: { filter: { projectCode: 'explore', countryCode: 'DL', parentId: 'missing-id' } },
    });

    await expect(route.buildResponse()).rejects.toThrow('No entity found with id missing-id');
  });

  it('falls back to a code lookup when a scanned id misses in-project (QR of a duplicated entity)', async () => {
    getDescendantsOfEntity
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([{ id: 'project-copy-id', code: 'SHARED', name: 'Shared Entity' }]);
    findById.mockResolvedValue({ id: 'old-canonical-id', code: 'SHARED' });
    const route = new TestableEntityDescendantsRoute({
      query: { filter: { projectCode: 'explore', countryCode: 'DL', id: 'old-canonical-id' } },
    });

    const result = await route.buildResponse();

    expect(findById).toHaveBeenCalledWith('old-canonical-id');
    expect(getDescendantsOfEntity).toHaveBeenCalledTimes(2);

    const [firstFilter] = getDescendantsOfEntity.mock.calls[0].slice(2);
    expect(firstFilter.filter).toEqual(expect.objectContaining({ id: 'old-canonical-id' }));

    const [secondFilter] = getDescendantsOfEntity.mock.calls[1].slice(2);
    expect(secondFilter.filter).toEqual(
      expect.objectContaining({ code: 'SHARED', country_code: 'DL' }),
    );
    expect(secondFilter.filter).not.toHaveProperty('id');

    expect(result).toEqual([
      expect.objectContaining({ id: 'project-copy-id', code: 'SHARED', name: 'Shared Entity' }),
    ]);
  });

  it('returns an empty result (no throw) when a scanned id resolves to no entity at all', async () => {
    getDescendantsOfEntity.mockResolvedValue([]);
    findById.mockResolvedValue(null);
    const route = new TestableEntityDescendantsRoute({
      query: { filter: { projectCode: 'explore', countryCode: 'DL', id: 'genuinely-missing' } },
    });

    await expect(route.buildResponse()).resolves.toEqual([]);
    expect(findById).toHaveBeenCalledWith('genuinely-missing');
    // Fallback skipped when the id resolves to no code, so no second query.
    expect(getDescendantsOfEntity).toHaveBeenCalledTimes(1);
  });

  it('does not fall back when a scanned id already resolves in-project', async () => {
    getDescendantsOfEntity.mockResolvedValue([
      { id: 'in-project-id', code: 'ASSET1', name: 'Tonga Asset' },
    ]);
    const route = new TestableEntityDescendantsRoute({
      query: { filter: { projectCode: 'explore', countryCode: 'DL', id: 'in-project-id' } },
    });

    const result = await route.buildResponse();

    expect(findById).not.toHaveBeenCalled();
    expect(getDescendantsOfEntity).toHaveBeenCalledTimes(1);
    expect(result).toEqual([
      expect.objectContaining({ id: 'in-project-id', code: 'ASSET1', name: 'Tonga Asset' }),
    ]);
  });

  it('does not trigger the scan fallback on the parentId flow (empty children stay empty)', async () => {
    getDescendantsOfEntity.mockResolvedValue([]);
    findById.mockResolvedValue({ id: 'parent-id', code: 'PARENT_CODE' });
    const route = new TestableEntityDescendantsRoute({
      query: { filter: { projectCode: 'explore', countryCode: 'DL', parentId: 'parent-id' } },
    });

    await route.buildResponse();

    // findById is called once to resolve the parent, NOT a second time for a fallback.
    expect(findById).toHaveBeenCalledTimes(1);
    expect(getDescendantsOfEntity).toHaveBeenCalledTimes(1);
  });

  it('falls back to code for a scan on a parent-constrained question, preserving generational_distance', async () => {
    // parentId resolves first, then the scanned id resolves during the fallback.
    findById
      .mockResolvedValueOnce({ id: 'parent-id', code: 'PARENT_CODE' })
      .mockResolvedValueOnce({ id: 'old-canonical-id', code: 'SHARED' });
    getDescendantsOfEntity
      .mockResolvedValueOnce([]) // children-of-parent filtered by the stale scanned id misses
      .mockResolvedValueOnce([{ id: 'project-copy-id', code: 'SHARED', name: 'Household' }]);
    const route = new TestableEntityDescendantsRoute({
      query: {
        filter: {
          projectCode: 'explore',
          countryCode: 'DL',
          parentId: 'parent-id',
          id: 'old-canonical-id',
        },
      },
    });

    const result = await route.buildResponse();

    expect(findById).toHaveBeenNthCalledWith(1, 'parent-id');
    expect(findById).toHaveBeenNthCalledWith(2, 'old-canonical-id');
    expect(getDescendantsOfEntity).toHaveBeenCalledTimes(2);

    // fallback still scopes to children of the parent (entityCode = PARENT_CODE) and swaps id → code
    const [, secondEntityCode, secondOptions] = getDescendantsOfEntity.mock.calls[1];
    expect(secondEntityCode).toBe('PARENT_CODE');
    expect(secondOptions.filter).toEqual(
      expect.objectContaining({
        code: 'SHARED',
        generational_distance: { comparator: '=', comparisonValue: 1 },
      }),
    );
    expect(secondOptions.filter).not.toHaveProperty('id');
    expect(result).toEqual([expect.objectContaining({ id: 'project-copy-id' })]);
  });
});
