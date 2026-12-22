import { User } from '../../src/user';

const validProps = {
  name: 'Ada Lovelace',
  email: 'ada@poupig.dev',
};

describe('User entity', () => {
  it('creates a valid user and normalizes the email', () => {
    const result = User.tryCreate({ name: 'Ada Lovelace', email: 'Ada@Poupig.DEV' });

    expect(result.isOk).toBe(true);
    const user = result.instance;
    expect(user.name).toBe('Ada Lovelace');
    expect(user.email).toBe('ada@poupig.dev');
    expect(user.avatarUrl).toBeUndefined();
    expect(user.id).toBeDefined();
  });

  it('accepts an optional valid avatarUrl', () => {
    const result = User.tryCreate({
      ...validProps,
      avatarUrl: 'https://cdn.poupig.dev/avatar.png',
    });

    expect(result.isOk).toBe(true);
    expect(result.instance.avatarUrl).toBe('https://cdn.poupig.dev/avatar.png');
  });

  it('treats an empty avatarUrl as absent', () => {
    const result = User.tryCreate({ ...validProps, avatarUrl: '   ' });

    expect(result.isOk).toBe(true);
    expect(result.instance.avatarUrl).toBeUndefined();
  });

  it('fails when the name is not a valid person name', () => {
    const result = User.tryCreate({ ...validProps, name: 'Ada' });

    expect(result.isFailure).toBe(true);
  });

  it('fails when the email is invalid', () => {
    const result = User.tryCreate({ ...validProps, email: 'not-an-email' });

    expect(result.isFailure).toBe(true);
  });

  it('fails when the avatarUrl is invalid', () => {
    const result = User.tryCreate({ ...validProps, avatarUrl: 'ftp://nope' });

    expect(result.isFailure).toBe(true);
  });

  it('create throws for invalid input', () => {
    expect(() => User.create({ ...validProps, email: 'bad' })).toThrow();
  });

  it('compares equality by id', () => {
    const a = User.create({ ...validProps, id: '11111111-1111-1111-1111-111111111111' });
    const b = User.create({ ...validProps, id: '11111111-1111-1111-1111-111111111111' });
    const c = User.create({ ...validProps, id: '22222222-2222-2222-2222-222222222222' });

    expect(a.equals(b)).toBe(true);
    expect(a.notEquals(c)).toBe(true);
  });
});
