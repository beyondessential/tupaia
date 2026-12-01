import type { MeditrakAppServerModelRegistry } from '../../../types';

// Required for backwards compatibility for meditrak instances
// that use clinic_id against SurveyResponse
export async function getEntityIdFromClinicId(
  models: MeditrakAppServerModelRegistry,
  clinicId: string,
) {
  if (!clinicId) {
    return null;
  }
  const clinic = await models.facility.findByIdOrThrow(clinicId);
  const entity = await models.entity.findOne({ code: clinic.code });
  if (!entity) {
    throw new Error(`Entity could not be found for clinic with code ${clinic.code}.`);
  }

  return entity.id;
}
