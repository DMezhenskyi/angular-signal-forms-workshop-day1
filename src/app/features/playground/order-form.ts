import { Component, computed, inject, input, linkedSignal, output } from '@angular/core';
import { form, FormField } from '@angular/forms/signals';
import { inspectFormState } from '@features/form-inspector/form-connector';

import { INITIAL_ORDER_VALUES, Order } from './order';
import { OrderApi } from './order-api';

@Component({
  selector: 'df-order-form',
  styleUrls: ['./order-form.scss', './form-core.scss'],
  templateUrl: './order-form.html',
  imports: [FormField],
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
      /*
        TODO: Task 1: Stop the empty order (~3 min)

        Problem: right now a completely empty order is VALID. Open the Form
        Inspector and check it yourself.

        Your job (right here, in this schema callback):
          - make `firstName`, `lastName` and `email` required
          - also, `email` must be a valid email address

        TIP (read only if stuck): import validators (`required`, `email`, ...)
        from '@angular/forms/signals'. Apply them to a `path`,
        e.g. `required(path.firstName)`.

        Check: while the fields are empty, the Form Inspector shows the form as
        INVALID, with a `required` error on each of the three fields. Type
        "not-an-email" into Email — an `email` error appears.

        Next: Task 2, right below.

        References:
          - https://angular.dev/guide/forms/signals/validation#required
          - https://angular.dev/guide/forms/signals/validation#email
      */

      /*
        TODO: Task 2: Limit the attendee count (~2 min)

        Problem: you can order seats for 0 (or even -5) attendees. Also, we
        only have 10 seats.

        Your job:
          - make `attendeeCount` required
          - allow only values between 1 and 10

        Check: in the Form Inspector, the value 0 shows a `min` error and the
        value 11 shows a `max` error on `attendeeCount`.

        Next: Task 3 → order-form.html

        References:
          - https://angular.dev/guide/forms/signals/validation#min-and-max
      */

      /*
        TODO: Task 6*: Disabled — with a reason (stretch)

        Problem: we cannot verify the Tax/VAT ID yet (the backend for it comes
        in Lab 6 😉). But a disabled field without an explanation confuses
        users.

        Your job:
          - disable the `taxId` field and give it a reason text
          - in the template (order-form.html, next to the taxId input):
            uncomment the prepared HTML block and fill in the blank (✏️)

        TIP (read only if stuck): `disabled` takes a config object. A static
        string passed to `when` becomes the reason. Each entry of
        `disabledReasons()` has a `message`.

        Check: the Tax/VAT ID input is disabled and your reason text is
        visible next to it.

        Next: Task 7*, right below.

        References:
          - https://angular.dev/guide/forms/signals/form-logic#disabled-reasons
          - https://angular.dev/api/forms/signals/disabled
      */

      /*
        TODO: Task 7*: A dynamic error message (stretch)

        Problem: a static `message` text is always the same. It cannot react
        to what the user typed.

        Your job:
          - make the `attendeeCount` max message dynamic with the callback
            form, so it includes the number the user typed,
            e.g. "42 attendees? We only have 10 seats"

        TIP (read only if stuck): `message` also accepts a callback. The
        callback receives the field context: `({ value }) => ...`.

        Check: in the Form Inspector, type 42 into Attendee Count — the max
        error message contains the number 42.

        This was the last task — you are done! Explore the Form Inspector
        while you wait.

        References:
          - https://angular.dev/guide/forms/signals/validation#validation-errors
      */
    }
  );

  protected readonly buttonText = computed(() => `Submit`);

  constructor() {
    inspectFormState(this.form);
  }

  protected addAttendee() {
  }

  protected removeAttendee(index: number) {
  }
}
