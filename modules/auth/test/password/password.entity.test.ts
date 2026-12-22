import { Password } from '../../src/password';

const VALID_HASH = '$2b$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy';

describe('Password entity', () => {
  it('creates a password from a valid encrypted hash', () => {
    const result = Password.tryCreate({ value: VALID_HASH });

    expect(result.isOk).toBe(true);
    expect(result.instance.value).toBe(VALID_HASH);
    expect(result.instance.id).toBeDefined();
  });

  it('fails when the value is not an encrypted hash (e.g. plain text)', () => {
    const result = Password.tryCreate({ value: '#Senha123' });

    expect(result.isFailure).toBe(true);
  });

  it('fails when the value is empty', () => {
    const result = Password.tryCreate({ value: '' });

    expect(result.isFailure).toBe(true);
  });

  it('create throws for an invalid value', () => {
    expect(() => Password.create({ value: 'not-a-hash' })).toThrow();
  });
});
