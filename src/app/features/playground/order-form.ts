import { Component, computed, inject, input, linkedSignal, output } from '@angular/core';
import { disabled, email, form, FormField, max, min, required, provideSignalFormsConfig, applyEach, maxLength, hidden, pattern, validate, validateTree } from '@angular/forms/signals';
import { inspectFormState } from '@features/form-inspector/form-connector';

import { Attendee, INITIAL_ORDER_VALUES, Order, TAX_ID_RULES } from './order';
import { OrderApi } from './order-api';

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
        /*
          TODO: Task 1: Reject a VAT ID from another country (~8 min)

          Problem: In EU, the VAT ID should start with the country ISO code e.g AT, DE, etc.
                   Right now, DE123456789 is valid for Austria, which is wrong.
                   E.g. For Austria, a valid VAT ID should ALWAYS start with AT.

          Your job:
            - the rule is only for AT, DE and CH (the same countries as the Tax
              ID pattern above)
            - for them, return the error only when the VAT ID does not start
              with the selected country code
            - return nothing in every other case, and when the field is empty

          Check: turn "Business Purchase" on, fill the company name, pick
          Germany. Type `DE123456789` -> Form Inspector shows `company` VALID.
          Change it to `ATU12345678` -> `company` INVALID.

          References:
            - https://angular.dev/guide/forms/signals/validation#using-validate
            - https://angular.dev/guide/forms/signals/cross-field-logic#understanding-the-field-context
        */
        return {
          kind: 'vat-starts-with',
          message: `VAT should start with country ISO`,
        }
      }),
      validateTree(path.attendees.list, (ctx) => {
        /*
          TODO: Task 2: Catch duplicated attendee emails (~10 min)

          Problem: before, user could add the attendee with the same email multiple times.
                   This should not be allowed.

          Your job:
            - find the duplicated rows with `findDuplicateEmails()` (bottom of
              this file) - it returns their indexes
            - if the array is empty, it means the field tree is valid
            - otherwise, iterate the array with duplicated email indexes and map the array of error objects. 
              each error object should have a reference to the duplicated fieldTree
            - return the array of error objects, and make sure that it works
            - add one more error to the array with kind `duplicates-in-list`,
              message `The list contains duplicated emails` and attach it to attendees list fieldTree

          Check: add two attendees with the same email -> the second row shows
          "This attendee is already added" and the list shows "The list contains duplicated emails". 
          Change one email -> both errors are gone.

          done - this was the last task of Lab 5. 🎉

          References:
            - https://angular.dev/guide/forms/signals/cross-field-logic#using-validatetree
            - https://angular.dev/guide/forms/signals/validation#validation-errors
        */
        return {
          kind: 'duplicated-attendee',
          message: `This attendee is already added`,
          fieldTree: ctx.fieldTree[0]?.email,
        }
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