import { yup } from '@tupaia/utils';

/** A validator which signals failure by throwing. */
type ThrowingValidator = (...args: unknown[]) => unknown;

/**
 * Wraps a test function that throws an error upon failure for using in yup
 */
const yupTest =
  (testFunction: ThrowingValidator, message?: string) =>
  (...args: unknown[]): true | yup.ValidationError => {
    try {
      testFunction(...args);
    } catch (error) {
      return new yup.ValidationError(message || (error as Error).message);
    }

    return true;
  };

/**
 * Wraps a list of test functions that throw an error upon failure for using in yup.
 * If any pass, the test passes.
 */
export const yupTestAny =
  (testFunctions: ThrowingValidator[], message?: string) =>
  (...args: unknown[]): true | yup.ValidationError => {
    const testFailures: string[] = [];
    for (const testFunction of testFunctions) {
      const testResult = yupTest(testFunction)(...args);
      if (testResult === true) {
        return true;
      }

      testFailures.push(testResult.message);
    }

    return new yup.ValidationError(message || testFailures.join(' or '));
  };
