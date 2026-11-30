import { expect, vi } from 'vitest';
import { when } from '@tupaia/test-utilities';
import { createStubInstance } from '../../../testUtilities/createStubInstance';

import { DhisApi, DHIS2_RESOURCE_TYPES } from '@tupaia/dhis-api';
import { createModelsStub as baseCreateModelsStub } from '@tupaia/database';

const { ORGANISATION_UNIT, TRACKED_ENTITY_ATTRIBUTE, TRACKED_ENTITY_TYPE } = DHIS2_RESOURCE_TYPES;

export const createEntityStub = (
  id,
  { code, metadata, name, closestOrgUnit, setDhisTrackedEntityId, type } = {},
) => {
  const trackedEntityId = metadata && metadata.dhis && metadata.dhis.trackedEntityId;

  return {
    id,
    code,
    metadata,
    name,
    type,
    fetchNearestOrgUnitAncestor: () => closestOrgUnit,
    getDhisTrackedEntityId: () => trackedEntityId,
    hasDhisTrackedEntityId: () => !!trackedEntityId,
    setDhisTrackedEntityId: setDhisTrackedEntityId || vi.fn().mockImplementation(arg => arg),
    getData: () => ({ id, code, metadata, name, type }),
  };
};

export const createModelsStub = ({ entityRecords, dhisSyncLogRecords } = {}) => {
  return baseCreateModelsStub({
    entity: {
      records: entityRecords || [],
    },
    dhisSyncLog: {
      records: dhisSyncLogRecords || [],
    },
  });
};

export const createDhisApiStub = ({
  organisationUnit,
  entityType,
  entityAttributes,
  deleteRecordById,
  updateRecord,
}) => {
  const getRecordStub = vi.fn();
  stubOrganisationUnit(getRecordStub, organisationUnit);
  stubEntityAttributeResponse(getRecordStub, entityAttributes);

  const getRecordsStub = vi.fn();
  stubEntityTypeResponse(getRecordsStub, entityType);

  return createStubInstance(DhisApi, {
    getRecord: getRecordStub,
    getRecords: getRecordsStub,
    deleteRecordById,
    updateRecord,
  });
};

const stubOrganisationUnit = (stubMethod, organisationUnit) => {
  let result = null;
  let args = { type: ORGANISATION_UNIT };
  if (organisationUnit) {
    args = { ...args, code: organisationUnit.code };
    result = organisationUnit;
  }

  when(stubMethod).calledWith(expect.objectContaining(args)).mockReturnValue(result);
};

const stubEntityAttributeResponse = (stubMethod, entityAttributes = []) => {
  const typeArgs = { type: TRACKED_ENTITY_ATTRIBUTE };
  if (entityAttributes.length > 0) {
    entityAttributes.forEach(attribute => {
      const { code: attributeCode } = attribute;
      when(stubMethod)
        .calledWith(expect.objectContaining({ ...typeArgs, code: attributeCode }))
        .mockReturnValue(attribute);
    });
  } else {
    when(stubMethod).calledWith(expect.objectContaining(typeArgs)).mockReturnValue(null);
  }
};

const stubEntityTypeResponse = (stubMethod, entityType) => {
  const results = [];
  let args = { type: TRACKED_ENTITY_TYPE };
  if (entityType) {
    args = { ...args, filter: { displayName: entityType.displayName } };
    results.push(entityType);
  }

  when(stubMethod).calledWith(expect.objectContaining(args)).mockReturnValue(results);
};
