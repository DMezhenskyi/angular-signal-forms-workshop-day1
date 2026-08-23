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
    this.#model, (path) => { }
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
