import * as yup from 'yup';

/**
 * Wrap a test function that throws an error upon failure for using in yup
 * @param {(...args: any[]) => any} testFunction
 * @param {string} [message]
 * @returns
 */
const yupTest =
  (testFunction, message) =>
  (...args) => {
    try {
      testFunction(...args);
    } catch (error) {
      return new yup.ValidationError(message || error.message);
    }

    return true;
  };

/**
 * Wrap a list of test functions that throws an error upon failure for using in yup
 * If any pass, the test passes
 * @param {((...args: any[]) => any)[]} testFunctions
 * @param {string} [message]
 * @returns
 */
const yupTestAny =
  (testFunctions, message) =>
  (...args) => {
    const testFailures = [];
    for (let i = 0; i < testFunctions.length; i++) {
      const testFunction = testFunctions[i];
      const testResult = yupTest(testFunction)(...args);
      if (testResult === true) {
        return true;
      }

      testFailures.push(testResult.message);
    }

    return new yup.ValidationError(message || testFailures.join(' or '));
  };

export const yupUtils = {
  yupTest,
  yupTestAny,
};

export * as yup from 'yup';
