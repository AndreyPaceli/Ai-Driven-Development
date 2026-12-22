import {
  BadRequestException,
  HttpException,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';

const DOMAIN_CODE = /^[\w.-]+$/;
const INFRASTRUCTURE_CODES = ['DATABASE_ERROR', 'RESULT_UNDEFINED'];

const logger = new Logger('UnexpectedFailure');

/**
 * Last step of every controller error mapping: validation codes become 400;
 * anything that is not a domain code is logged and answered as a generic 500.
 */
export function failureToException(errors: string[]): HttpException {
  const isValidation =
    errors.length > 0 &&
    errors.every(
      (error) =>
        DOMAIN_CODE.test(error) && !INFRASTRUCTURE_CODES.includes(error),
    );

  if (isValidation) {
    return new BadRequestException(errors);
  }

  logger.error(errors.join(', '));
  return new InternalServerErrorException(['DEFAULT_API_ERROR']);
}
