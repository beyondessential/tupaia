import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { SyncFact } from '@tupaia/constants';
import { getTestModels } from '../../server/testUtilities';

// Not cleared by `clearTestData`, so this suite cleans up after itself
const TEST_KEYS = [SyncFact.DEVICE_ID, SyncFact.PROJECTS_IN_SYNC];

describe('LocalSystemFactModel', () => {
  const models = getTestModels();

  const resetTestData = async () => {
    await models.localSystemFact.delete({ key: TEST_KEYS });
  };

  beforeEach(resetTestData);
  afterAll(resetTestData);

  describe('set()', () => {
    it('creates the fact if it does not exist', async () => {
      await models.localSystemFact.set(SyncFact.DEVICE_ID, 'device-1');

      expect(await models.localSystemFact.get(SyncFact.DEVICE_ID)).toBe('device-1');
    });

    it('updates the fact in place if it already exists', async () => {
      await models.localSystemFact.set(SyncFact.DEVICE_ID, 'device-1');
      await models.localSystemFact.set(SyncFact.DEVICE_ID, 'device-2');

      const facts = await models.localSystemFact.find({ key: SyncFact.DEVICE_ID });
      expect(facts).toHaveLength(1);
      expect(facts[0].value).toBe('device-2');
    });

    it('does not throw when the same new fact is set concurrently', async () => {
      const values = ['device-1', 'device-2', 'device-3', 'device-4'];
      await Promise.all(values.map(value => models.localSystemFact.set(SyncFact.DEVICE_ID, value)));

      const facts = await models.localSystemFact.find({ key: SyncFact.DEVICE_ID });
      expect(facts).toHaveLength(1);
      expect(values).toContain(facts[0].value);
    });
  });

  describe('addProjectForSync()', () => {
    const getProjectsInSync = async () =>
      JSON.parse(await models.localSystemFact.get(SyncFact.PROJECTS_IN_SYNC));

    it('throws if no project ID is given', async () => {
      await expect(models.localSystemFact.addProjectForSync(undefined)).rejects.toThrow(
        'Project ID is required',
      );
    });

    it('creates the fact if it does not exist', async () => {
      await models.localSystemFact.addProjectForSync('project-1');

      expect(await getProjectsInSync()).toStrictEqual(['project-1']);
    });

    it('appends to the existing projects', async () => {
      await models.localSystemFact.set(SyncFact.PROJECTS_IN_SYNC, JSON.stringify(['project-1']));
      await models.localSystemFact.addProjectForSync('project-2');

      expect(await getProjectsInSync()).toStrictEqual(['project-1', 'project-2']);
    });

    it('does not add a project which is already in sync', async () => {
      await models.localSystemFact.addProjectForSync('project-1');
      await models.localSystemFact.addProjectForSync('project-2');
      await models.localSystemFact.addProjectForSync('project-1');

      expect(await getProjectsInSync()).toStrictEqual(['project-1', 'project-2']);
    });

    it.each([
      ['empty', ''],
      ['null', null],
    ])('treats an existing %s value as no projects', async (_description, existingValue) => {
      await models.localSystemFact.set(SyncFact.PROJECTS_IN_SYNC, existingValue);
      await models.localSystemFact.addProjectForSync('project-1');

      expect(await getProjectsInSync()).toStrictEqual(['project-1']);
    });

    it('keeps every project when added concurrently', async () => {
      const projectIds = ['project-1', 'project-2', 'project-3', 'project-4'];
      await Promise.all(
        projectIds.map(projectId => models.localSystemFact.addProjectForSync(projectId)),
      );

      const projectsInSync = await getProjectsInSync();
      expect(projectsInSync).toHaveLength(projectIds.length);
      expect(projectsInSync).toEqual(expect.arrayContaining(projectIds));
    });
  });
});
