import { Description, Entity, EntityProps, HexColor, Id, Result, Text } from '@poupig/shared';

export enum AccountType {
  CHECKING = 'CHECKING',
  SAVINGS = 'SAVINGS',
  CASH = 'CASH',
  INVESTMENT = 'INVESTMENT',
  OTHER = 'OTHER',
}

export interface AccountProps extends EntityProps {
  userId: string;
  name: string;
  description?: string;
  type: AccountType;
  accountNumber?: string;
  agency?: string;
  financialInstitution?: string;
  color?: string;
  icon?: string;
  isActive?: boolean;
}

const NAME_CONFIG = { minLength: 1, maxLength: 120 };

export class Account extends Entity<Account, AccountProps> {
  protected static readonly INVALID_TYPE: string = 'ACCOUNT_TYPE_INVALID';

  private constructor(props: AccountProps) {
    super(props);
  }

  static create(props: AccountProps): Account {
    const result = Account.tryCreate(props);
    result.validator.throwsIfFailed();
    return result.instance;
  }

  static tryCreate(props: AccountProps): Result<Account> {
    const id = Id.tryCreate(props.id);
    const userId = Id.tryCreate(props.userId);
    const name = Text.tryCreate(props.name, NAME_CONFIG);
    const type = Account.tryCreateType(props.type);

    const results: Result<unknown>[] = [id, userId, name, type];

    const hasDescription =
      props.description !== undefined && props.description !== null && props.description.trim() !== '';
    let description: string | undefined;
    if (hasDescription) {
      const descriptionResult = Description.tryCreate(props.description!);
      results.push(descriptionResult);
      if (descriptionResult.isOk) {
        description = descriptionResult.instance.value;
      }
    }

    const hasColor = props.color !== undefined && props.color !== null && props.color.trim() !== '';
    let color: string | undefined;
    if (hasColor) {
      const colorResult = HexColor.tryCreate(props.color!);
      results.push(colorResult);
      if (colorResult.isOk) {
        color = colorResult.instance.value;
      }
    }

    const attributes = Result.combine(results);
    if (attributes.isFailure) {
      return Result.fail(attributes.errors!);
    }

    return Result.ok(
      new Account({
        ...props,
        id: id.instance.value,
        userId: userId.instance.value,
        name: name.instance.value,
        description,
        type: type.instance,
        accountNumber: props.accountNumber?.trim() || undefined,
        agency: props.agency?.trim() || undefined,
        financialInstitution: props.financialInstitution?.trim() || undefined,
        color,
        icon: props.icon?.trim() || undefined,
        isActive: props.isActive ?? true,
      }),
    );
  }

  /**
   * `type` is a closed TypeScript enum (1:1 with a native Prisma enum), not a shared
   * Value Object — it is validated here against the known `AccountType` values.
   */
  private static tryCreateType(type: AccountType): Result<AccountType> {
    if (!Object.values(AccountType).includes(type)) {
      return Result.fail(Account.INVALID_TYPE);
    }
    return Result.ok(type);
  }

  get userId(): string {
    return this.props.userId;
  }

  get name(): string {
    return this.props.name;
  }

  get description(): string | undefined {
    return this.props.description;
  }

  get type(): AccountType {
    return this.props.type;
  }

  get accountNumber(): string | undefined {
    return this.props.accountNumber;
  }

  get agency(): string | undefined {
    return this.props.agency;
  }

  get financialInstitution(): string | undefined {
    return this.props.financialInstitution;
  }

  get color(): string | undefined {
    return this.props.color;
  }

  get icon(): string | undefined {
    return this.props.icon;
  }

  get isActive(): boolean {
    return this.props.isActive ?? true;
  }

  get $userId(): Id {
    return Id.create(this.props.userId);
  }

  get $name(): Text {
    return Text.create(this.props.name, NAME_CONFIG);
  }

  get $description(): Description | undefined {
    return this.props.description !== undefined ? Description.create(this.props.description) : undefined;
  }

  get $color(): HexColor | undefined {
    return this.props.color !== undefined ? HexColor.create(this.props.color) : undefined;
  }
}
