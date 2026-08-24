import { Component, computed, inject, input, linkedSignal, output } from '@angular/core';
import { disabled, email, form, FormField, max, min, required, provideSignalFormsConfig, applyEach, maxLength, hidden } from '@angular/forms/signals';
import { inspectFormState } from '@features/form-inspector/form-connector';

import { INITIAL_ORDER_VALUES, Order } from './order';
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

      /*
        TODO: Task 1: Hide the company section (~4 min)

        Problem: the Company Information block is always visible, even when the
        order is not a business purchase.

        Your job:
          - hide the whole `company` group when `businessPurchase` is off
          - in `order-form.html`, render the company `<fieldset>` only while the
            group is not hidden

        Check: uncheck "Business Purchase" -> the block is gone and the form is
        VALID. Check it again -> the block is back and the form is INVALID.

        References:
          - https://angular.dev/guide/forms/signals/form-logic#configuring-hidden-state-on-fields
          - https://angular.dev/guide/forms/signals/field-state-management#availability-state
      */

      /*
        TODO: Task 2: Validate the Tax ID format (~7 min)

        Problem: the Tax ID field accepts anything, even `abc`.

        Your job:
          - validate `company.taxId` with the pattern of the selected country
          - the patterns are in `TAX_ID_RULES` (order.ts); AT, DE and CH use the
            `EU` rule
          - countries without a rule ("Other") are not validated
          - message: `Simply wrong tax id format`

        Check: pick Germany and type `123` -> the error is shown. Type
        `DE123456789` -> the error is gone. Pick "Other" -> `123` is accepted.

        Next: done - this was the last task of Lab 4. 🎉

        References:
          - https://angular.dev/guide/forms/signals/validation#pattern
          - https://angular.dev/guide/forms/signals/validation#conditional-validation
      */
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
