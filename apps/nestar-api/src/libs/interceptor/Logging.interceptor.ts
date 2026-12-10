import { Injectable, NestInterceptor, ExecutionContext, CallHandler, Logger } from '@nestjs/common';
import { GqlContextType, GqlExecutionContext } from '@nestjs/graphql';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';

@Injectable()
export class LoggingInterceptor implements NestInterceptor {
	private readonly logger: Logger = new Logger();

	intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
		const recordTime = Date.now();
		const requestType = context.getType<GqlContextType>();

		if (requestType === 'http') {
			/* Develop if needed! */
		} else if (requestType === 'graphql') {
			/** (1) Print Request **/
			console.log(' ');
			const gqlContext = GqlExecutionContext.create(context);
			process.stdout.write('\n');
			this.logger.verbose(`${this.stringify(gqlContext.getContext().req.body)} \n`, 'REQUEST');

			/* (2) Errors handling via GraphQL */
			/* (3) No Errors, giving Response below */
			return next.handle().pipe(
				tap((context) => {
					const responseTime = Date.now() - recordTime;
					process.stdout.write('\n');
					this.logger.verbose(`${this.stringify(context)} - ${responseTime}ms \n`, 'RESPONSE');
					process.stdout.write('>>>>>>>>>>>>>>>>>>>>>>\n');
				}),
			);
		}
		return next.handle();
	}

	private stringify(context: ExecutionContext): string {
		// context type of => Object
		return JSON.stringify(context).slice(0, 75);
	}
}

// Logging sistemasini hosil qilib beradi
// (Burakdagi morgan package kabi). Request va Response larni log qiladi.

// class + interface => implements
// class + class => extends
// interface + interface => extends

// implements => class ga type berish uchun ishlatiladi. (class ni interface bilan bog'laydi)

// stringify => kelayotgan body ni qisqartirib beradi. Chunki body juda katta bo'lishi mumkin.

/**
	1) PIPE | GUARD | INTERCEPTOR (req)
	2) API ishga tushadi
	3) INTERCEPTOR (res) || GRAPHQL ERROR Handling
**/
