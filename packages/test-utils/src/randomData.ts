import Chance from 'chance';

const chance = new Chance();

export function randomEmail(): string {
  return chance.email({ domain: 'tupaia.org' });
}

export function randomString(length = 10): string {
  return chance.string({ length });
}

export function randomIntBetween(min: number, max: number): number {
  return chance.integer({ min, max });
}
