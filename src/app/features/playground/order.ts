export type AttendeeLevel = 'junior' | 'middle' | 'senior';
export interface Attendee {
  email: string;
  level: AttendeeLevel;
}
export interface Customer {
  firstName: string;
  lastName: string;
  email: string;
}

export interface Company {
  name: string;
  country: 'AT' | 'DE' | 'CH' | 'CA' | 'US' | 'OTHER' | '';
  taxId: string;
}
/*
  TODO: Task 1: Group the company fields (~5 min)

  Problem: `companyName`, `country` and `taxId` belong together, but they're
  still flat.

  Your job:
    - replace the three fields with `company: Company` in `Order`
    - update `INITIAL_ORDER_VALUES`
    - follow compiler errors through order-form.ts and order-form.html

  Check: the app works as before. The Form Inspector shows a nested
  `company` group.

  Next: Task 2, right below.

  References:
    - https://angular.dev/guide/forms/signals/models#working-with-nested-objects
    - https://angular.dev/guide/forms/signals/models#flat-vs-nested-models
*/

export interface Attendees {
  list: Attendee[];
  count: number | null;
}
/*
  TODO: Task 2: Group the attendees (~4 min)

  Problem: `attendeeCount` and `attendeeList` also belong together.

  Your job:
    - replace both fields with `attendees: Attendees`
    - update `INITIAL_ORDER_VALUES`, and follow compiler errors

  NOTE: `attendees.list` stays empty for now. The "+" button gets its real
  behavior in Lab 3 (array fields).

  Check: the Form Inspector shows an `attendees` group with `count: null`
  and `list: []`. Enter 0 → the `min` error from Lab 1 still works.

  This was the last task — you are done! 🎉

  References:
    - https://angular.dev/guide/forms/signals/models#working-with-nested-objects
*/

export interface Order {
  customer: Customer;
  attendeeCount: number | null;
  attendeeList: Attendee[];
  businessPurchase: boolean;
  companyName: string;
  country: 'AT' | 'DE' | 'CH' | 'CA' | 'US' | 'OTHER' | '';
  taxId: string;
}

export const INITIAL_ORDER_VALUES: Order = {
  customer: {
    firstName: '',
    lastName: '',
    email: '',
  },
  attendeeCount: null,
  attendeeList: [],
  businessPurchase: false,
  companyName: '',
  country: '',
  taxId: ''
};
