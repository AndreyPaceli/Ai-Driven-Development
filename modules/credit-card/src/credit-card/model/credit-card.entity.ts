import { Description, DayOfMonth, Entity, EntityProps, HexColor, Id, PositiveInteger, Result, Text } from '@poupig/shared';

export enum CreditCardBrand {
  VISA = 'VISA',
  MASTERCARD = 'MASTERCARD',
  ELO = 'ELO',
  AMEX = 'AMEX',
  HIPERCARD = 'HIPERCARD',
  DINERS = 'DINERS',
  OTHER = 'OTHER',
}

export interface CreditCardProps extends EntityProps {
  userId: string;
  name: string;
  description?: string;
  brand: CreditCardBrand;
  lastFourDigits?: string;
  closingDay: number;
  dueDay: number;
  limit?: number;
  color?: string;
  icon?: string;
  isActive?: boolean;
}

const NAME_CONFIG = { minLength: 1, maxLength: 120 };
const LAST_FOUR_DIGITS_REGEX = /^\d{4}$/;

export class CreditCard extends Entity<CreditCard, CreditCardProps> {
  protected static readonly INVALID_BRAND: string = 'CREDIT_CARD_BRAND_INVALID';
  protected static readonly INVALID_LAST_FOUR_DIGITS: string = 'CREDIT_CARD_LAST_FOUR_DIGITS_INVALID';

  private constructor(props: CreditCardProps) {
    super(props);
  }

  static create(props: CreditCardProps): CreditCard {
    const result = CreditCard.tryCreate(props);
    result.validator.throwsIfFailed();
    return result.instance;
  }

  static tryCreate(props: CreditCardProps): Result<CreditCard> {
    const id = Id.tryCreate(props.id);
    const userId = Id.tryCreate(props.userId);
    const name = Text.tryCreate(props.name, NAME_CONFIG);
    const brand = CreditCard.tryCreateBrand(props.brand);
    const closingDay = DayOfMonth.tryCreate(props.closingDay);
    const dueDay = DayOfMonth.tryCreate(props.dueDay);

    const results: Result<unknown>[] = [id, userId, name, brand, closingDay, dueDay];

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

    const hasLastFourDigits =
      props.lastFourDigits !== undefined && props.lastFourDigits !== null && props.lastFourDigits.trim() !== '';
    let lastFourDigits: string | undefined;
    if (hasLastFourDigits) {
      const lastFourDigitsResult = CreditCard.tryCreateLastFourDigits(props.lastFourDigits!);
      results.push(lastFourDigitsResult);
      if (lastFourDigitsResult.isOk) {
        lastFourDigits = lastFourDigitsResult.instance;
      }
    }

    const hasLimit = props.limit !== undefined && props.limit !== null;
    let limit: number | undefined;
    if (hasLimit) {
      const limitResult = PositiveInteger.tryCreate(props.limit!);
      results.push(limitResult);
      if (limitResult.isOk) {
        limit = limitResult.instance.value;
      }
    }

    const attributes = Result.combine(results);
    if (attributes.isFailure) {
      return Result.fail(attributes.errors!);
    }

    return Result.ok(
      new CreditCard({
        ...props,
        id: id.instance.value,
        userId: userId.instance.value,
        name: name.instance.value,
        description,
        brand: brand.instance,
        lastFourDigits,
        closingDay: closingDay.instance.value,
        dueDay: dueDay.instance.value,
        limit,
        color,
        icon: props.icon?.trim() || undefined,
        isActive: props.isActive ?? true,
      }),
    );
  }

  /**
   * `brand` is a closed TypeScript enum (1:1 with a native Prisma enum), not a shared
   * Value Object — validated here against the known `CreditCardBrand` values, same
   * treatment as `AccountType` in `account.entity.ts`.
   */
  private static tryCreateBrand(brand: CreditCardBrand): Result<CreditCardBrand> {
    if (!Object.values(CreditCardBrand).includes(brand)) {
      return Result.fail(CreditCard.INVALID_BRAND);
    }
    return Result.ok(brand);
  }

  /**
   * `lastFourDigits` has no generic shared Value Object equivalent (a very specific
   * format: exactly 4 numeric digits, not the full card number, no PCI-DSS concern here)
   * — validated here inline, same spirit as `tryCreateBrand` above.
   */
  private static tryCreateLastFourDigits(lastFourDigits: string): Result<string> {
    const value = lastFourDigits.trim();
    if (!LAST_FOUR_DIGITS_REGEX.test(value)) {
      return Result.fail(CreditCard.INVALID_LAST_FOUR_DIGITS);
    }
    return Result.ok(value);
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

  get brand(): CreditCardBrand {
    return this.props.brand;
  }

  get lastFourDigits(): string | undefined {
    return this.props.lastFourDigits;
  }

  get closingDay(): number {
    return this.props.closingDay;
  }

  get dueDay(): number {
    return this.props.dueDay;
  }

  get limit(): number | undefined {
    return this.props.limit;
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

  get $closingDay(): DayOfMonth {
    return DayOfMonth.create(this.props.closingDay);
  }

  get $dueDay(): DayOfMonth {
    return DayOfMonth.create(this.props.dueDay);
  }

  get $limit(): PositiveInteger | undefined {
    return this.props.limit !== undefined ? PositiveInteger.create(this.props.limit) : undefined;
  }
}
