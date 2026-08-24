import { Component, computed, inject, input, linkedSignal, output } from '@angular/core';
import { disabled, email, form, FormField, max, min, required, provideSignalFormsConfig, applyEach } from '@angular/forms/signals';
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
        when: 'Tax/VAT ID verification is not available yet',
      });
      applyEach(path.attendees.list, (attendeePath) => {
        /*
          TODO: Task 3: Validate every attendee email (~1 min)

          Problem: `abc` is accepted as an attendee email, and nothing is shown
          in the row.

          Your job:
            - add the `email` validator for the attendee email, with a message
            - make sure that the message about the invalid email is shown

          References:
            - https://angular.dev/guide/forms/signals/schemas#array-items-with-applyeach
            - https://angular.dev/guide/forms/signals/validation#validation-of-array-items
        */
        required(attendeePath.email, { message: `Attendee email is required` });
      })
      /*
        TODO: Task 5*: More attendees than seats (stretch)

        Problem: you book 2 seats, then add 5 attendee rows. Nothing complains.

        Your job:
          - add an error message that highlights the limit

        TIP: Explore the `maxLength` validator capabilities to achieve the goal.

        Check: set the count to 2 and add 3 rows -> `attendees.list` is INVALID
        in the Form Inspector. Raise the count to 3 -> it is VALID again.

        This was the last task — you are done! 🎉

        References:
          - https://angular.dev/guide/forms/signals/validation#minlength-and-maxlength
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
    /*
      TODO: Task 4: Remove an attendee row (~3 min)

      Problem: right now there is no way to remove an attendee row.

      Your job:
        - remove the item at `index` from the list, the same way `addAttendee()`
          above adds one

      References:
        - https://angular.dev/guide/forms/signals/models#update-a-single-field-directly-with-set-or-update
    */
  }
}
