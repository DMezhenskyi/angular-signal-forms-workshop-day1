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

export interface Attendees {
  list: Attendee[];
  count: number | null;
}

export interface Company {
  name: string;
  country: 'AT' | 'DE' | 'CH' | 'CA' | 'US' | 'OTHER' | '';
  taxId: string;
}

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
