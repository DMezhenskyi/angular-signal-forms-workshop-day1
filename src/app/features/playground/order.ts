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

export interface Attendees {
  list: Attendee[];
  count: number | null;
}

export interface Order {
  customer: Customer;
  attendees: Attendees;
  businessPurchase: boolean;
  company: Company;
}

export const INITIAL_ORDER_VALUES: Order = {
  customer: {
    firstName: '',
    lastName: '',
    email: '',
  },
  attendees: {
    count: null,
    list: [],
  },
  businessPurchase: false,
  company: {
    name: '',
    country: '',
    taxId: '',
  },
};
