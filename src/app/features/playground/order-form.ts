import { Component, computed, inject, input, linkedSignal, output, resource, Signal } from '@angular/core';
import { disabled, email, form, FormField, max, min, required, provideSignalFormsConfig, applyEach, maxLength, hidden, pattern, validate, validateTree, validateHttp, validateAsync, debounce, FormRoot } from '@angular/forms/signals';
import { inspectFormState } from '@features/form-inspector/form-connector';

import { Attendee, EmailCheckResult, INITIAL_ORDER_VALUES, Order, TAX_ID_RULES, VatCheckResult } from './order';
import { OrderApi } from './order-api';
import { EMAIL_SIMULATION_MODE, VAT_SIMULATION_MODE } from '@core/http/simulation-mode';
import { HttpContext } from '@angular/common/http';

@Component({
  selector: 'df-order-form',
  styleUrls: ['./order-form.scss', './form-core.scss'],
  templateUrl: './order-form.html',
  imports: [FormField, FormRoot],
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
          context: new HttpContext().set(EMAIL_SIMULATION_MODE, 'allowed')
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
      debounce(path.company.taxId, 'blur'),
      validateHttp<string, VatCheckResult>(path.company.taxId, {
        request: (ctx) => {
          return ({
            url: `/company/tax/verify?country=${ctx.valueOf(path.company.country)}&taxId=${ctx.value()}`,
            context: new HttpContext().set(VAT_SIMULATION_MODE, 'valid')
          })
        },
        onSuccess: (result) => {
          if (!result.valid) {
            return ({
              kind: 'tax-registry-not-found',
              message: result.reason ?? `No such Tax ID in the registry`,
            });
          }
          return;
        },
        onError: () => {
          return ({
            kind: 'tax-registry-network-error',
            message: `Network error while checking the Tax ID registry`,
          })
        },
        when: (ctx) => !!ctx.value() && ['AT', 'DE', 'CH'].includes(ctx.valueOf(path.company.country))
      })
    }, {
      submission: {
        action: async (form) => {
          /*
            TODO: Task 2: Handle a failed submission (~6 min)

            Problem: the server can fail. Today the request just throws, the order is
            never saved, and the user is not told anything.

            Your job:
              - Make the fake backend fail: pass 'server-error' as the second argument
                of `save()`.
              - Catch the error and return it as a form error object ({ kind, message })
                instead of letting it throw.
              - Emit `submitted` and reset the form only when the form is successfully submitted.

            TIP: the rejected value is an `HttpErrorResponse`. Its
            `error` property is an `ApiError` (see `@core/http/model`) with a `message`.
            Returning nothing from the action means "success".

            How to Check: click Submit on a valid form. The Form Inspector flips the root form
            to INVALID and the console no longer logs `Order submitted:`. The message
            itself goes on screen in Task 3.

            Next: order-form.html, the top of the <form> (Task 3).

            References:
              - https://angular.dev/guide/forms/signals/form-submission#server-errors
              - https://angular.dev/guide/forms/signals/form-submission#errors-on-the-submitted-field
          */
          const result = await this.#orderApi.save(form().value(), 'server-error');
          this.submitted.emit(result);
          form().reset();
        },
        /*
          TODO: Task 4: Jump to the first invalid field (~4 min)

          Problem: on a long form Submit marks every field as touched, but the first
          error can be far off screen. The page looks frozen.

          Your job:
            - Find the first error of the whole form and move the focus to the field
              that owns it.

          TIP (read only if stuck): every error carries the `fieldTree` it belongs to,
          and a field state can focus its bound control.
          NOTE: `onInvalid` runs instead of `action`, after all interactive fields are
          already marked as touched.

          How to Check:: reload the page, turn on "Business Purchase", scroll to the bottom and
          click Submit. The page jumps back up and First Name gets the focus.

          Next: done — last task of Lab 7 and of the workshop 🎉

          References:
            - https://angular.dev/guide/forms/signals/form-submission#handling-invalid-submissions-with-oninvalid
            - https://angular.dev/guide/forms/signals/field-state-management#focusing-the-first-invalid-field-on-submission
        */
        onInvalid: (form) => {
        },
      }
    }
  );
  /*
    TODO: Task 1: Show that the form is being submitted (~3 min)

    Problem: after you click Submit nothing happens for a few seconds, and you can
    keep clicking the button and send the order again.

    Your job:
      - Return "Submitting..." from `buttonText` while the form is being submitted.
      - Disable the submit button while the form is being submitted
        (order-form.html, the button in the `.actions` section).

    TIP (read only if stuck): the root field state has its own `submitting()` signal.
    NOTE: do not disable the button for an invalid form — Task 4 needs that click.

    Check: fill the form with valid data and click Submit. The button says
    "Submitting..." and is greyed out for 1-3 seconds.

    Next: order-form.ts, inside the `submission.action` callback (Task 2).

    References:
      - https://angular.dev/guide/forms/signals/form-submission#showing-submission-state-with-submitting
      - https://angular.dev/guide/forms/signals/form-submission#what-does-submit-do
  */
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