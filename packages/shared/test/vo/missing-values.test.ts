import { Email, PersonName, StrongPassword } from '../../src';

const missing = undefined as unknown as string;

describe('missing values', () => {
  it.each([
    ['Email', Email.tryCreate(missing), 'INVALID_EMAIL'],
    ['PersonName', PersonName.tryCreate(missing), 'NAME_TOO_SHORT'],
    ['StrongPassword', StrongPassword.tryCreate(missing), 'WEAK_PASSWORD'],
  ])('%s fails with a domain code instead of a runtime message', (_name, result, code) => {
    expect(result.errors).toEqual([code]);
  });
});
