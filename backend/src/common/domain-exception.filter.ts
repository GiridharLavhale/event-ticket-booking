import { ArgumentsHost, Catch, ExceptionFilter, HttpStatus } from '@nestjs/common';
import { Response } from 'express';
import { DomainError, ErrorKind } from './errors';

const STATUS_BY_KIND: Record<ErrorKind, HttpStatus> = {
  validation: HttpStatus.BAD_REQUEST,
  unauthorized: HttpStatus.UNAUTHORIZED,
  forbidden: HttpStatus.FORBIDDEN,
  not_found: HttpStatus.NOT_FOUND,
  conflict: HttpStatus.CONFLICT,
};

/** The single place where domain errors are translated into HTTP responses. */
@Catch(DomainError)
export class DomainExceptionFilter implements ExceptionFilter {
  catch(error: DomainError, host: ArgumentsHost): void {
    const statusCode = STATUS_BY_KIND[error.kind];
    host.switchToHttp().getResponse<Response>().status(statusCode).json({
      statusCode,
      error: error.name,
      message: error.message,
    });
  }
}
