import { parseResources } from '../../src/lib/catalog';

test('повторний id відхиляється', () => {
  expect(() =>
    parseResources([
      { id: 1, title: 'А', minutes: 10 },
      { id: 1, title: 'Б', minutes: 20 },
    ])
  ).toThrow();
});

test('назва очищується від крайових пробілів', () => {
  expect(parseResources([{ id: 2, title: '  Типи  ', minutes: 5 }])).toEqual([
    { id: 2, title: 'Типи', minutes: 5 },
  ]);
});
