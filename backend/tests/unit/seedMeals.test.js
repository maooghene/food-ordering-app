import { jest } from '@jest/globals';
import { seedMeals, SAMPLE_MEALS } from '../../scripts/seedMeals.js';

const fakeClient = (existingNames = []) => ({
  food: {
    findMany: jest.fn().mockResolvedValue(existingNames.map((name) => ({ name }))),
    create: jest.fn().mockResolvedValue({}),
  },
});

describe('seedMeals', () => {
  it('creates every sample meal on an empty menu', async () => {
    const prisma = fakeClient();
    const result = await seedMeals(prisma);

    expect(result).toEqual({ created: SAMPLE_MEALS.length, skipped: 0 });
    expect(prisma.food.create).toHaveBeenCalledTimes(SAMPLE_MEALS.length);
  });

  it('skips meals that already exist, so it is safe to run twice', async () => {
    const prisma = fakeClient(['Jollof Rice', 'Moi Moi']);
    const result = await seedMeals(prisma);

    expect(result).toEqual({ created: SAMPLE_MEALS.length - 2, skipped: 2 });
  });

  it('only uses prices the API itself would accept', () => {
    for (const { name, price } of SAMPLE_MEALS) {
      expect(`${price}`).toMatch(/^\d{1,8}(\.\d{1,2})?$/);
      expect(name.length).toBeGreaterThanOrEqual(2);
    }
  });
});
