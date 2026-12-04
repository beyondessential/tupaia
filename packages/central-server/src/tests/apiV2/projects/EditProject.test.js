import { describe, it, beforeAll, afterAll, beforeEach, afterEach, expect, vi } from 'vitest';
import { generateId, findOrCreateDummyRecord } from '@tupaia/database';
import { BES_ADMIN_PERMISSION_GROUP } from '../../../permissions';
import { TestableApp } from '../../testUtilities';
import * as UploadImage from '../../../apiV2/utilities/uploadImage';

const rollbackRecords = async (models, projectCode) => {
  const project = await models.project.findOne({ code: projectCode });
  if (project) {
    await models.projectCountry.delete({ project_id: project.id });
  }
  await models.project.delete({ code: projectCode });
  await models.dashboard.delete({ root_entity_code: projectCode });
  const projectEntity = await models.entity.findOne({ code: projectCode, type: 'project' });
  if (projectEntity !== null) {
    await models.entity.delete({ id: projectEntity.id });
  }
};

describe('Editing a project', async () => {
  let uploadImageStub;
  const BES_ADMIN_POLICY = {
    DL: [BES_ADMIN_PERMISSION_GROUP],
  };

  const EXAMPLE_UPLOADED_IMAGE_URL = 'https://example.com/image.jpg';

  const TEST_PROJECT_INPUT = {
    id: generateId(),
    image_url: 'www.image.com',
    logo_url: 'www.image.com',
    description: 'old description',
    code: 'test_existing_project',
    sort_order: 1,
  };
  const ENCODED_IMAGE =
    'data:image/gif;base64,R0lGODdh4AHwANUAAKqqqgAAAO7u7ru7u+Xl5czMzN3d3cPDw7KystTU1H9/fxcXF1VVVXJych0dHRkZGS4uLo+Pjzc3N5SUlMHBwSwsLGpqahUVFSoqKklJScjIyBgYGLm5uTk5OW9vbzAwMKurqxYWFqWlpaOjoxwcHEJCQp+fn3d3d0ZGRhoaGpubm4WFhV1dXVlZWT8/P4qKimFhYTMzM25ubtDQ0ExMTAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACwAAAAA4AHwAAAG/kCAcEgsGo/IpHLJbDqf0Kh0Sq1ar9isdsvter/gsHhMLpvP6LR6zW673/C4fE6v2+/4vH7P7/v/gIGCg4SFhoeIiYqLjI2Oj5CRkpOUlZaXmJmam5ydnp+goaKjpKWmp6ipqqusra6vsLGys7S1tre4ubq7vL2+v8DBwsPExcbHyMnKy8zNzs/Q0dLT1NXW19jZ2tvc3d7f4OHi4+Tl5ufo6err7O3u7/Dx8vP09fb3+Pn6+/z9/v8AAwocSLCgwYMIEypcyLChw4cQI0qcSLGixYsYM2rcyLGjx48gQ4ocSbKkyZMoU6pcybKly5cwY8qcSbOmzZs4c+rcybOn/s+fQIMKHUq0qNGjSJMqXcq0qdOnUKNKnUq1qtWrWLNq3cq1q9evYMOKHUu2rNmzaNOqXcu2rdu3cOPKnUu3rt27ePPq3cu3r9+/gAMLHky4sOHDiBMrXsyYmIIAQyxcCIBBAREFky9YmKIAQ4AADJA8HoI5gObGlhZABmAhgwYBFCBsBjBhAQgBIAJYjoJCxowZNGYXUS2k9u3cu1FHYtDAgZANHBAAQEBhg5ASDQYAGHAChZQEBRAgSGC9CHPnALBr5+5dOSQFDwqs7uBhiIcOQlJIF4IghREXySngQhITkFAEfPLlt990/rn3CAQRALBadQxMwMAHFAgRwIIq/qxGRAIQTEAbBAkk4UFoREAooYYceujgIgxIcMCK04HwQAgBiLCfiwi4OIQIFUxQQYZJQEdEjDOuxqOPLx4ywQNErqbAAhoQUNtsAYg4BJPbvRDACwsawQADCz4ZpYZaatjkIhV85uZntkl3AAjlObDCEBOgZwQMLWSQBHwcENHmm5/Ziaeeax5igACMChAAowGMMMQIBgLAAAtDtIDigTEkYEFyRBgX5qKNPirApZlumugiqwkp4gQlgCCECboBAKgRtWVYQIhGVBCBdkmsRqtlt67KyGoHiIBjCCYAO0BtAcRpRAkR7CdCCUV49iYSqz2rmrTGLiLAEAMQIAABwMAKcYC56B6RwIxCDFAiEaQ2isS46rKbbrj89uvvvwAHLPDABBds8MEIJ6zwwgw37PDDEEcs8cQUV2zxxRhnrPHGHHfs8ccghyzyyCSXbPLJKKes8sost+zyyzDHLPPMNNds880456zzzjz37PPPQAct9NBEF2300UgnrfTSTDft9NNQRy311FRXbfXVWGet9dZcd+3112CHLfbYZJdt9tlop6322my37fbbcMct99x012333XjnrffefPft98pBAAA7';

  const app = new TestableApp();
  const { models } = app;

  beforeAll(() => {
    uploadImageStub = vi
      .spyOn(UploadImage, 'uploadImage')
      .mockResolvedValue(EXAMPLE_UPLOADED_IMAGE_URL);
  });

  beforeEach(async () => {
    await findOrCreateDummyRecord(models.project, TEST_PROJECT_INPUT);
  });

  afterEach(async () => {
    await rollbackRecords(models, TEST_PROJECT_INPUT.code);
    app.revokeAccess();
  });

  afterAll(() => {
    uploadImageStub.mockRestore();
  });

  describe('PUT /projects', async () => {
    it('updates a project record', async () => {
      await app.grantAccess(BES_ADMIN_POLICY);

      await app.put(`projects/${TEST_PROJECT_INPUT.id}`, {
        body: {
          ...TEST_PROJECT_INPUT,
          description: 'the updated description',
        },
      });

      const result = await models.project.find({
        id: TEST_PROJECT_INPUT.id,
      });
      expect(result.length).to.equal(1);
      expect(result[0].description).to.equal('the updated description');
    });

    it('updates sort_order to be null if an empty string is passed in', async () => {
      await app.grantAccess(BES_ADMIN_POLICY);

      await app.put(`projects/${TEST_PROJECT_INPUT.id}`, {
        body: {
          ...TEST_PROJECT_INPUT,
          sort_order: '',
        },
      });

      const result = await models.project.find({
        id: TEST_PROJECT_INPUT.id,
      });
      expect(result.length).to.equal(1);
      expect(result[0].sort_order).to.equal(null);
    });

    it('uploads the value of image_url if it has changed', async () => {
      await app.grantAccess(BES_ADMIN_POLICY);

      await app.put(`projects/${TEST_PROJECT_INPUT.id}`, {
        body: {
          ...TEST_PROJECT_INPUT,
          image_url: ENCODED_IMAGE,
        },
      });

      const result = await models.project.find({
        id: TEST_PROJECT_INPUT.id,
      });

      expect(result.length).to.equal(1);
      expect(result[0].image_url).to.equal(EXAMPLE_UPLOADED_IMAGE_URL);
    });

    it('uploads the value of logo_url if it has changed', async () => {
      await app.grantAccess(BES_ADMIN_POLICY);

      await app.put(`projects/${TEST_PROJECT_INPUT.id}`, {
        body: {
          ...TEST_PROJECT_INPUT,
          logo_url: ENCODED_IMAGE,
        },
      });

      const result = await models.project.find({
        id: TEST_PROJECT_INPUT.id,
      });

      expect(result.length).to.equal(1);
      expect(result[0].logo_url).to.equal(EXAMPLE_UPLOADED_IMAGE_URL);
    });

    it('does not upload a new image_url or logo_url if they have not changed', async () => {
      await app.grantAccess(BES_ADMIN_POLICY);

      await app.put(`projects/${TEST_PROJECT_INPUT.id}`, {
        body: {
          ...TEST_PROJECT_INPUT,
          image_url: undefined,
          logo_url: undefined,
        },
      });

      const result = await models.project.find({
        id: TEST_PROJECT_INPUT.id,
      });

      expect(result.length).to.equal(1);
      expect(result[0].image_url).to.equal(TEST_PROJECT_INPUT.image_url);
      expect(result[0].logo_url).to.equal(TEST_PROJECT_INPUT.logo_url);
    });
  });

  describe('PUT /projects — country reconciliation (TUP-3181)', () => {
    let kiCountryId;
    let vuCountryId;

    const countryEntityId = async code =>
      (await models.entity.findOne({ code, type: 'country' })).id;

    beforeAll(async () => {
      const ki = await findOrCreateDummyRecord(models.country, { code: 'KI', name: 'Kiribati' });
      const vu = await findOrCreateDummyRecord(models.country, { code: 'VU', name: 'Vanuatu' });
      kiCountryId = ki.id;
      vuCountryId = vu.id;
      await findOrCreateDummyRecord(models.entity, { code: 'KI', type: 'country', country_code: 'KI' });
      await findOrCreateDummyRecord(models.entity, { code: 'VU', type: 'country', country_code: 'VU' });
    });

    it('adds project_country links for newly selected countries', async () => {
      await app.grantAccess(BES_ADMIN_POLICY);
      await app.put(`projects/${TEST_PROJECT_INPUT.id}`, {
        body: { description: 'with countries', countries: [kiCountryId, vuCountryId] },
      });

      const links = await models.projectCountry.find({ project_id: TEST_PROJECT_INPUT.id });
      const linkedEntityIds = links.map(link => link.country_id);
      expect(linkedEntityIds).to.include(await countryEntityId('KI'));
      expect(linkedEntityIds).to.include(await countryEntityId('VU'));
    });

    it('removes deselected countries', async () => {
      await app.grantAccess(BES_ADMIN_POLICY);
      await app.put(`projects/${TEST_PROJECT_INPUT.id}`, {
        body: { description: 'both', countries: [kiCountryId, vuCountryId] },
      });
      await app.put(`projects/${TEST_PROJECT_INPUT.id}`, {
        body: { description: 'just KI', countries: [kiCountryId] },
      });

      const links = await models.projectCountry.find({ project_id: TEST_PROJECT_INPUT.id });
      const linkedEntityIds = links.map(link => link.country_id);
      expect(linkedEntityIds).to.include(await countryEntityId('KI'));
      expect(linkedEntityIds).to.not.include(await countryEntityId('VU'));
    });
  });
});
