import { generateId } from '../../utilities';

/**
 * @template {string} T
 * @param {T} originalFileName
 * @returns {`${string}_${T}`} unique file name
 */
export const getUniqueSurveyQuestionFileName = originalFileName => {
  return `${generateId()}_${originalFileName}`;
};
