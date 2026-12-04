import { expect, vi } from 'vitest';
import { ConfigImporter } from '../../../../../apiV2/import/importSurveys/ConfigImporter';
import { ConfigValidator } from '../../../../../apiV2/import/importSurveys/Validator/ConfigValidator';
import { QuestionConfigCellBuilder } from '../../../../../apiV2/export/exportSurveys/cellBuilders';

const addConfigToQuestion = (questions, questionCode, config) =>
  questions.map(question => (question.code === questionCode ? { ...question, config } : question));

/** Calls `implementation` if given an argument, otherwise returns `null` */
const withAnyArgument =
  implementation =>
  (...args) =>
    args.length > 0 ? implementation(...args) : null;

export const cellBuilderModelsStub = questions => {
  const findByIdStub = vi.fn(
    withAnyArgument(inputId => questions.find(({ id }) => id === inputId) || null),
  );

  const findIdByCodeStub = vi.fn(
    withAnyArgument(inputCodes =>
      questions
        .filter(({ code }) => inputCodes.includes(code))
        .reduce((acc, { code, id }) => ({ ...acc, [code]: id }), {}),
    ),
  );

  const findOneStub = vi.fn(
    withAnyArgument(({ code: searchCode }) => questions.find(({ code }) => searchCode === code)),
  );

  const findOneOrThrowStub = vi.fn(
    withAnyArgument(({ code: searchCode }) => {
      const result = questions.find(({ code }) => searchCode === code);
      if (!result) throw new Error(`No question found with code ${searchCode}`);
      return result;
    }),
  );

  return {
    question: {
      findById: findByIdStub,
      findIdByCode: findIdByCodeStub,
      findOne: findOneStub,
      findOneOrThrow: findOneOrThrowStub,
    },
    entity: {
      getEntityTypes: () => ['school', 'facility'],
    },
  };
};

const processAndBuildConfig = async (questions, questionCode, config) => {
  const questionsWithConfig = addConfigToQuestion(questions, questionCode, config);
  const models = cellBuilderModelsStub(questionsWithConfig);
  const questionIndex = questionsWithConfig.findIndex(({ code }) => code === questionCode);
  const questionType = questionsWithConfig.find(({ code }) => code === questionCode).type;
  const configValidator = new ConfigValidator(questionsWithConfig, models);
  const configImporter = new ConfigImporter(models, questionsWithConfig);
  const questionConfigCellBuilder = new QuestionConfigCellBuilder(models);

  await configValidator.validate(questionIndex); // Validate acceptable config
  const parsedConfig = configImporter.parse(config); // Parse from string to json
  const input = await configImporter.process(parsedConfig, questionType); // Convert from excel to db format
  const output = await questionConfigCellBuilder.build(questionType, input); // Convert from db format to excel

  return output;
};

export const assertCanProcessAndBuild = async (questions, questionCode, config) => {
  const output = await processAndBuildConfig(questions, questionCode, config);
  return expect(output).to.equal(config);
};

export const assertThrowsWhenBuilding = async (questions, questionCode, config, error) => {
  await expect(processAndBuildConfig(questions, questionCode, config)).rejects.toThrow(error);
};
