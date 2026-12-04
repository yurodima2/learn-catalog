import type { Resource } from '../types';

export type Comparison = { first: Resource; second: Resource; diff: number };

export function compareResources(a: Resource, b: Resource): Comparison {
  return { first: a, second: b, diff: Math.abs(a.minutes - b.minutes) };
}
