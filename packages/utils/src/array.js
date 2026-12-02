import { compareAsc } from './compare';

export const min = array =>
  Array.isArray(array) && array.length > 0
    ? array.reduce((result, value) => (compareAsc(value, result) <= 0 ? value : result), array[0])
    : undefined;

export const max = array =>
  Array.isArray(array) && array.length > 0
    ? array.reduce((result, value) => (compareAsc(value, result) >= 0 ? value : result), array[0])
    : undefined;

export const toArray = input => (Array.isArray(input) ? input : [input]);

export const asyncFilter = async (array, predicate) =>
  Promise.all(array.map(predicate)).then(results => array.filter((_v, index) => results[index]));

// https://advancedweb.hu/how-to-use-async-functions-with-array-some-and-every-in-javascript/
export const asyncEvery = async (array, predicate) =>
  (await asyncFilter(array, predicate)).length === array.length;
