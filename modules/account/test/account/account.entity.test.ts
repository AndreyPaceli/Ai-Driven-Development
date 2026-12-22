import { Account, AccountType } from '../../src/account';

const validProps = {
  userId: '11111111-1111-1111-1111-111111111111',
  name: 'Conta Corrente Nubank',
  type: AccountType.CHECKING,
};

describe('Account entity', () => {
  it('creates a valid account, active by default', () => {
    const result = Account.tryCreate(validProps);

    expect(result.isOk).toBe(true);
    const account = result.instance;
    expect(account.name).toBe('Conta Corrente Nubank');
    expect(account.userId).toBe(validProps.userId);
    expect(account.type).toBe(AccountType.CHECKING);
    expect(account.isActive).toBe(true);
    expect(account.id).toBeDefined();
  });

  it('accepts all optional attributes', () => {
    const result = Account.tryCreate({
      ...validProps,
      description: 'Conta usada para o dia a dia e pagamento de contas fixas.',
      accountNumber: '12345-6',
      agency: '0001',
      financialInstitution: 'Nubank',
      color: '#7C3AED',
      icon: 'wallet',
      isActive: false,
    });

    expect(result.isOk).toBe(true);
    const account = result.instance;
    expect(account.description).toBe('Conta usada para o dia a dia e pagamento de contas fixas.');
    expect(account.accountNumber).toBe('12345-6');
    expect(account.agency).toBe('0001');
    expect(account.financialInstitution).toBe('Nubank');
    expect(account.color).toBe('#7C3AED');
    expect(account.icon).toBe('wallet');
    expect(account.isActive).toBe(false);
  });

  it('fails when the name is empty', () => {
    const result = Account.tryCreate({ ...validProps, name: '' });

    expect(result.isFailure).toBe(true);
  });

  it('fails when the name is too long', () => {
    const result = Account.tryCreate({ ...validProps, name: 'a'.repeat(121) });

    expect(result.isFailure).toBe(true);
  });

  it('fails when the type is not a valid AccountType', () => {
    const result = Account.tryCreate({ ...validProps, type: 'INVALID' as AccountType });

    expect(result.isFailure).toBe(true);
  });

  it('fails when the color is not a valid hex value', () => {
    const result = Account.tryCreate({ ...validProps, color: 'not-a-color' });

    expect(result.isFailure).toBe(true);
  });

  it('fails when the userId is not a valid id', () => {
    const result = Account.tryCreate({ ...validProps, userId: 'not-an-id' });

    expect(result.isFailure).toBe(true);
  });

  it('create throws for invalid input', () => {
    expect(() => Account.create({ ...validProps, name: '' })).toThrow();
  });
});
