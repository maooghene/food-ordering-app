import { registerSchema, loginSchema } from '../../src/validations/authValidation.js';
import { createFoodSchema, updateFoodSchema, listFoodsSchema } from '../../src/validations/foodValidation.js';
import { addToCartSchema, updateCartItemSchema } from '../../src/validations/cartValidation.js';
import { listOrdersSchema, updateOrderStatusSchema } from '../../src/validations/orderValidation.js';

// Same as the validate middleware: each field is listed once
const fields = (result) => (result.success ? [] : [...new Set(result.error.issues.map((i) => i.path.join('.')))]);

describe('auth validation', () => {
  it('cleans the name and email', () => {
    const result = registerSchema.body.safeParse({ name: '  Mao ', email: ' Mao@Mail.COM ', password: 'Passw0rdOK' });
    expect(result.data).toMatchObject({ name: 'Mao', email: 'mao@mail.com' });
  });

  it('lists every bad field', () => {
    const result = registerSchema.body.safeParse({ name: 'M', email: 'nope', password: 'short' });
    expect(fields(result)).toEqual(['name', 'email', 'password']);
  });

  it('refuses a password with no number, or longer than 72 characters', () => {
    expect(registerSchema.body.safeParse({ name: 'Mao', email: 'a@b.co', password: 'onlyletters' }).success).toBe(false);
    expect(registerSchema.body.safeParse({ name: 'Mao', email: 'a@b.co', password: `a1${'x'.repeat(71)}` }).success).toBe(false);
  });

  it('does not let a client choose its own role', () => {
    const result = registerSchema.body.safeParse({ name: 'Mao', email: 'a@b.co', password: 'Passw0rdOK', role: 'ADMIN' });
    expect(result.data).not.toHaveProperty('role');
  });

  it('login needs an email and a password', () => {
    expect(fields(loginSchema.body.safeParse({}))).toEqual(['email', 'password']);
  });
});

describe('food validation', () => {
  it('accepts text numbers and booleans from form data', () => {
    const result = createFoodSchema.body.safeParse({ name: 'Rice', price: '2500.50', isAvailable: 'false' });
    expect(result.data).toMatchObject({ name: 'Rice', price: 2500.5, isAvailable: false });
  });

  it.each([0, -5, '12.345', 'abc', null, 123456789])('rejects the price %p', (price) => {
    expect(createFoodSchema.body.safeParse({ name: 'Rice', price }).success).toBe(false);
  });

  it('requires name and price on create, but not on update', () => {
    expect(fields(createFoodSchema.body.safeParse({}))).toEqual(['name', 'price']);
    expect(updateFoodSchema.body.safeParse({ price: 100 }).success).toBe(true);
  });

  it('refuses an empty update', () => {
    expect(updateFoodSchema.body.safeParse({}).success).toBe(false);
  });

  it('turns an empty description or image into null, so it can be cleared', () => {
    const result = updateFoodSchema.body.safeParse({ description: '  ', imageUrl: '' });
    expect(result.data).toEqual({ description: null, imageUrl: null });
  });

  it('refuses a bad image url', () => {
    expect(updateFoodSchema.body.safeParse({ imageUrl: 'ftp://x' }).success).toBe(false);
  });

  it('keeps list paging inside safe limits', () => {
    expect(listFoodsSchema.query.parse({ page: '-4', limit: '9999' })).toMatchObject({ page: 1, limit: 50 });
    expect(listFoodsSchema.query.parse({})).toMatchObject({ page: 1, limit: 10 });
  });

  it('refuses a price filter that is not a number', () => {
    expect(fields(listFoodsSchema.query.safeParse({ minPrice: 'cheap' }))).toEqual(['minPrice']);
  });
});

describe('cart validation', () => {
  it('defaults the quantity to 1', () => {
    expect(addToCartSchema.body.parse({ foodId: 'x' }).quantity).toBe(1);
  });

  it.each([0, 21, 1.5, 'two', null])('rejects the quantity %p', (quantity) => {
    expect(updateCartItemSchema.body.safeParse({ quantity }).success).toBe(false);
  });
});

describe('order validation', () => {
  it('only accepts known statuses', () => {
    expect(listOrdersSchema.query.safeParse({ status: 'PENDING' }).success).toBe(true);
    expect(listOrdersSchema.query.safeParse({ status: 'LOST' }).success).toBe(false);
    expect(updateOrderStatusSchema.body.safeParse({}).success).toBe(false);
  });
});
