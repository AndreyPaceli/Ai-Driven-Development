import { CreditCard, CreditCardBrand } from '../../src/credit-card';

const validProps = {
  userId: '11111111-1111-1111-1111-111111111111',
  name: 'Nubank Roxinho',
  brand: CreditCardBrand.MASTERCARD,
  closingDay: 10,
  dueDay: 17,
};

describe('CreditCard entity', () => {
  it('creates a valid credit card, active by default', () => {
    const result = CreditCard.tryCreate(validProps);

    expect(result.isOk).toBe(true);
    const creditCard = result.instance;
    expect(creditCard.name).toBe('Nubank Roxinho');
    expect(creditCard.userId).toBe(validProps.userId);
    expect(creditCard.brand).toBe(CreditCardBrand.MASTERCARD);
    expect(creditCard.closingDay).toBe(10);
    expect(creditCard.dueDay).toBe(17);
    expect(creditCard.isActive).toBe(true);
    expect(creditCard.id).toBeDefined();
  });

  it('accepts all optional attributes', () => {
    const result = CreditCard.tryCreate({
      ...validProps,
      description: 'Cartão usado para compras do dia a dia e assinaturas.',
      lastFourDigits: '1234',
      limit: 500000,
      color: '#7C3AED',
      icon: 'credit-card',
      isActive: false,
    });

    expect(result.isOk).toBe(true);
    const creditCard = result.instance;
    expect(creditCard.description).toBe('Cartão usado para compras do dia a dia e assinaturas.');
    expect(creditCard.lastFourDigits).toBe('1234');
    expect(creditCard.limit).toBe(500000);
    expect(creditCard.color).toBe('#7C3AED');
    expect(creditCard.icon).toBe('credit-card');
    expect(creditCard.isActive).toBe(false);
  });

  it('fails when the name is empty', () => {
    const result = CreditCard.tryCreate({ ...validProps, name: '' });

    expect(result.isFailure).toBe(true);
  });

  it('fails when the name is too long', () => {
    const result = CreditCard.tryCreate({ ...validProps, name: 'a'.repeat(121) });

    expect(result.isFailure).toBe(true);
  });

  it('fails when the brand is not a valid CreditCardBrand', () => {
    const result = CreditCard.tryCreate({ ...validProps, brand: 'INVALID' as CreditCardBrand });

    expect(result.isFailure).toBe(true);
  });

  it('fails when the color is not a valid hex value', () => {
    const result = CreditCard.tryCreate({ ...validProps, color: 'not-a-color' });

    expect(result.isFailure).toBe(true);
  });

  it('fails when closingDay is out of the 1-31 range', () => {
    const result = CreditCard.tryCreate({ ...validProps, closingDay: 32 });

    expect(result.isFailure).toBe(true);
  });

  it('fails when closingDay is below 1', () => {
    const result = CreditCard.tryCreate({ ...validProps, closingDay: 0 });

    expect(result.isFailure).toBe(true);
  });

  it('fails when dueDay is out of the 1-31 range', () => {
    const result = CreditCard.tryCreate({ ...validProps, dueDay: 32 });

    expect(result.isFailure).toBe(true);
  });

  it('fails when lastFourDigits is not exactly 4 numeric digits', () => {
    const result = CreditCard.tryCreate({ ...validProps, lastFourDigits: '12a4' });

    expect(result.isFailure).toBe(true);
  });

  it('fails when lastFourDigits has fewer than 4 digits', () => {
    const result = CreditCard.tryCreate({ ...validProps, lastFourDigits: '123' });

    expect(result.isFailure).toBe(true);
  });

  it('fails when limit is not a positive integer', () => {
    const result = CreditCard.tryCreate({ ...validProps, limit: -1 });

    expect(result.isFailure).toBe(true);
  });

  it('fails when the userId is not a valid id', () => {
    const result = CreditCard.tryCreate({ ...validProps, userId: 'not-an-id' });

    expect(result.isFailure).toBe(true);
  });

  it('create throws for invalid input', () => {
    expect(() => CreditCard.create({ ...validProps, name: '' })).toThrow();
  });
});
