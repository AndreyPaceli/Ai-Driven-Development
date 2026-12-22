import { Email, Entity, EntityProps, Id, PersonName, Result, Url } from '@poupig/shared';

export interface UserProps extends EntityProps {
  name: string;
  email: string;
  avatarUrl?: string;
}

export class User extends Entity<User, UserProps> {
  private constructor(props: UserProps) {
    super(props);
  }

  static create(props: UserProps): User {
    const result = User.tryCreate(props);
    result.validator.throwsIfFailed();
    return result.instance;
  }

  static tryCreate(props: UserProps): Result<User> {
    const id = Id.tryCreate(props.id);
    const name = PersonName.tryCreate(props.name);
    const email = Email.tryCreate(props.email);

    const results: Result<unknown>[] = [id, name, email];

    const hasAvatarUrl =
      props.avatarUrl !== undefined && props.avatarUrl !== null && props.avatarUrl.trim() !== '';

    let avatarUrl: string | undefined;
    if (hasAvatarUrl) {
      const url = Url.tryCreate(props.avatarUrl!);
      results.push(url);
      if (url.isOk) {
        avatarUrl = url.instance.value;
      }
    }

    const attributes = Result.combine(results);
    if (attributes.isFailure) {
      return Result.fail(attributes.errors!);
    }

    return Result.ok(
      new User({
        ...props,
        id: id.instance.value,
        name: name.instance.value,
        email: email.instance.value,
        avatarUrl,
      }),
    );
  }

  get name(): string {
    return this.props.name;
  }

  get email(): string {
    return this.props.email;
  }

  get avatarUrl(): string | undefined {
    return this.props.avatarUrl;
  }

  get $name(): PersonName {
    return PersonName.create(this.props.name);
  }

  get $email(): Email {
    return Email.create(this.props.email);
  }
}
