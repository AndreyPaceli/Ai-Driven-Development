import { EncryptedPassword, Entity, EntityProps, Id, Result } from '@poupig/shared';

export interface PasswordProps extends EntityProps {
  value: string;
}

/**
 * Password aggregate root. The stored `value` is always an encrypted hash
 * (never a plain-text password). The strong-password policy is enforced on the
 * plain password inside the CreateUserUseCase, before encryption. This entity
 * therefore validates that its value is a valid encrypted password hash.
 */
export class Password extends Entity<Password, PasswordProps> {
  private constructor(props: PasswordProps) {
    super(props);
  }

  static create(props: PasswordProps): Password {
    const result = Password.tryCreate(props);
    result.validator.throwsIfFailed();
    return result.instance;
  }

  static tryCreate(props: PasswordProps): Result<Password> {
    const id = Id.tryCreate(props.id);
    const value = EncryptedPassword.tryCreate(props.value);

    const attributes = Result.combine([id, value]);
    if (attributes.isFailure) {
      return Result.fail(attributes.errors!);
    }

    return Result.ok(
      new Password({
        ...props,
        id: id.instance.value,
        value: value.instance.value!,
      }),
    );
  }

  get value(): string {
    return this.props.value;
  }
}
