import { compareResources } from '../../src/lib/compare';

const a = { id: 1, title: 'А', minutes: 15 };
const b = { id: 2, title: 'Б', minutes: 20 };

test('різниця 5 хв', () => {
  expect(compareResources(a, b).diff).toBe(5);
});

test('різниця не залежить від порядку вибору', () => {
  expect(compareResources(b, a).diff).toBe(5);
});
