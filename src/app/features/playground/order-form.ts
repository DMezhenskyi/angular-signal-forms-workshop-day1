import { Component, computed, inject, input, linkedSignal, output, resource, Signal } from '@angular/core';
import { disabled, email, form, FormField, max, min, required, provideSignalFormsConfig, applyEach, maxLength, hidden, pattern, validate, validateTree, validateHttp, validateAsync } from '@angular/forms/signals';
import { inspectFormState } from '@features/form-inspector/form-connector';

import { Attendee, EmailCheckResult, INITIAL_ORDER_VALUES, Order, TAX_ID_RULES } from './order';
import { OrderApi } from './order-api';
import { EMAIL_SIMULATION_MODE } from '@core/http/simulation-mode';
import { HttpContext } from '@angular/common/http';

@Component({
  selector: 'df-order-form',
  styleUrls: ['./order-form.scss', './form-core.scss'],
  templateUrl: './order-form.html',
  imports: [FormField],
  providers: [
    provideSignalFormsConfig({
      classes: {
        'invalid': ({ state }) => state().touched() && state().invalid(), 
      },
    }),
  ],
})
export class OrderForm {
  readonly order = input<Order>();
  readonly submitted = output<Order>();

  #orderApi = inject(OrderApi);

  #model = linkedSignal(
    () => this.order() ?? structuredClone(INITIAL_ORDER_VALUES)
  );

  protected readonly form = form(
    this.#model, (path) => {
      required(path.customer.firstName, { message: `This field is required`});
      required(path.customer.lastName, { message: `This field is required`});
      required(path.customer.email, { message: `This field is required`});
      email(path.customer.email, { message: `Please enter a valid email address` });
      required(path.attendees.count, { message: `This field is required` });
      min(path.attendees.count, 1, { message: (ctx) => `Minimum ${ctx.state.min?.()} attendee` });
      max(path.attendees.count, 10, {
        message: ({ value, state }) => `${value()} attendees? We only have ${state.max?.()} seats`,
      });
      disabled(path.company.taxId, {
        when: ({ valueOf }) => {
          const country = valueOf(path.company.country);
          return country === 'OTHER' ? `B2B purchase isn't available for other countries` : false;
        }
      });
      hidden(path.company.taxId, {
        when: ({ valueOf }) => valueOf(path.company.country) === '',
      });
      applyEach(path.attendees.list, (attendeePath) => {
        required(attendeePath.email, { message: `Attendee email is required` });
        email(attendeePath.email, { message: `Enter a valid email address` });
      })
      maxLength(
        path.attendees.list,
        ({ valueOf }) => valueOf(path.attendees.count) ?? undefined,
        {
          message: ({ state }) => `You can only add ${state.maxLength?.()} attendees`,
        }
      ),
      required(path.company.name,
        {
          when: ({ valueOf }) => valueOf(path.businessPurchase),
          message: `This field is required`
        }
      );
      hidden(path.company, {
        when: ({ valueOf }) => !valueOf(path.businessPurchase),
      });
      pattern(path.company.taxId, ({valueOf}) => {
        const country = valueOf(path.company.country);
        const TAX_ID_KEY = ['AT', 'DE', 'CH'].includes(country) ? 'EU_VAT' : country;
        return TAX_ID_RULES[TAX_ID_KEY]?.pattern;
      }, {
        message: `Doesn't match the format`,
      }),
      validate(path.company.taxId, (ctx) => {
        const countryPrefix = ctx.valueOf(path.company.country);

        // Not an EU/VAT country, no need to validate
        if (!['AT', 'DE', 'CH'].includes(countryPrefix)) {
          return;
        }
        // Empty value is the job of required(), not of this validator
        if (!ctx.value()) {
          return;
        }
        // VAT starts with a proper country ISO code -> exit validation with success
        if (ctx.value().toUpperCase().startsWith(countryPrefix)) {
          return;
        }
        
        return {
          kind: 'vat-starts-with',
          message: `VAT should start with country ISO code ${countryPrefix}`,
        }
      }),
      validateTree(path.attendees.list, (ctx) => {
        const duplicatedEmailIndexes = findDuplicateEmails(ctx.value());
        
        // No duplicates found, exit validation with success
        if (duplicatedEmailIndexes.length === 0) {
          return;
        }

        const duplicatedEmailErrors = duplicatedEmailIndexes
          .map((index) => ({
            kind: 'duplicated-attendee',
            message: `This attendee is already added`,
            fieldTree: ctx.fieldTree[index]?.email,
        }));
        
        return [
          ...duplicatedEmailErrors,
          {
            kind: 'duplicates-in-list',
            message: `The list contains duplicated emails`,
            fieldTree: ctx.fieldTree,
          }
        ];
      }),
      validateHttp<string, EmailCheckResult>(path.customer.email, {
        request: (ctx) => ({
          url: `/user/email/check?email=${ctx.value()}`,
          context: new HttpContext().set(EMAIL_SIMULATION_MODE, 'taken')
        }),
        onSuccess: (result, ctx) => {
          if (!result.allowed) {
            return ({
              kind: 'email-taken',
              message: result.reason ?? `This email is already taken`,
            });
          }
          return;
        },
        onError: () => {
          return ({
            kind: 'email-taken-network-error',
            message: `Network error while checking email availability`,
          })
          
        }
      }),
      /*
        TODO: Task 1: Verify the Tax ID on the server (~8 min)

        Problem: any well-formatted Tax ID is accepted — nobody asks the registry
        if the company really exists.

        Your job:
          - Build the request from the live field values:
            `/company/tax/verify?country=XX&taxId=YYYY`.
          - Put the `VAT_SIMULATION_MODE` token into the request `HttpContext` so
            you can switch the server answer between 'valid', 'invalid' and
            'server-error'.
          - In `onSuccess`, return an error when the server says the ID is not valid.
          - In `onError`, return an error when the request fails.

        NOTE: the response type `VatCheckResult` is ready in `order.ts`. Import
        `VAT_SIMULATION_MODE` from `@core/http/simulation-mode`.

        Check: tick "Business Purchase", pick Germany, type `DE123456789`, click
        outside. With mode 'invalid' the server message shows under the field;
        with 'server-error' your network message shows.

        Next: Task 2 in `order-form.html`.

        References:
          - https://angular.dev/guide/forms/signals/async-operations#http-validation-with-validatehttp
          - https://angular.dev/guide/forms/signals/async-operations#request-function
          - https://angular.dev/guide/forms/signals/async-operations#success-and-error-handlers
      */
      validateHttp(path.company.taxId, {
        /*
          TODO: Task 3: Stop the useless requests (~4 min)

          Problem: two calls that should never happen. Pick a country and watch
          the Network tab — a request goes out for an empty Tax ID. Pick Canada
          and type `123456789` — a request goes out to a registry that does not
          know Canada.

          Your job:
            - Send no request while the Tax ID field is empty.
            - Send the request only for the countries the registry covers:
              'AT', 'DE', 'CH'.

          NOTE: the customer email field never had the empty problem. Why not? (Q&A.)

          Check: Germany + empty Tax ID → no `/company/tax/verify` call. Type
          `DE123456789` → the call appears. Switch to Canada, type `123456789`
          → no call.

          Next: Task 4 below.

          References:
            - https://angular.dev/guide/forms/signals/async-operations#skip-validation-when-appropriate
        */
        request: () => {},
        onError: () => {},
        onSuccess: () => {},
        /*
          TODO: Task 4: Debounce the check (~4 min)

          Problem: every keystroke sends a request. Typing `DE123456789` fires a
          call after almost every letter.

          Your job:
            - Find ways to reduce amount or frequency of requests. Think about pros and cons of each approach.

          TIP explore the validateHttp options as well as different debounce field strategies.

          Next: done — this is the last task of the lab.

          References:
            - https://angular.dev/guide/forms/signals/async-operations#debouncing-a-single-async-validator
            - https://angular.dev/guide/forms/signals/form-logic#delay-input-operations-with-debounce
        */
      })
    }
  );

  protected readonly buttonText = computed(() => `Submit`);

  constructor() {
    inspectFormState(this.form);
  }

  protected addAttendee() {
    this.form.attendees.list().value.update(
      (list) => [...list, { email: '', level: 'junior' }]
    );
  }

  protected removeAttendee(index: number) {
    this.form.attendees.list().value.update(
      (list) => list.filter((_, i) => i !== index)
    );
  }
}

export function findDuplicateEmails(attendees: Attendee[]): number[] {
  const emails = attendees.map((a) => a.email.toLowerCase());
  const duplicates: number[] = [];

  emails.forEach((email, index) => {
    if (email && emails.indexOf(email) !== index) {
      duplicates.push(index);
    }
  });

  return duplicates;
}