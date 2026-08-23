export type AttendeeLevel = 'junior' | 'middle' | 'senior';
export interface Attendee {
  email: string;
  level: AttendeeLevel;
}

export interface Order {
  firstName: string;
  lastName: string;
  email: string;
  attendeeCount: number | null;
  attendeeList: Attendee[];
  businessPurchase: boolean;
  companyName: string;
  country: 'AT' | 'DE' | 'CH' | 'CA' | 'US' | 'OTHER' | '';
  taxId: string;
}

export const INITIAL_ORDER_VALUES: Order = {
  firstName: '',
  lastName: '',
  email: '',
  attendeeCount: null,
  attendeeList: [],
  businessPurchase: false,
  companyName: '',
  country: '',
  taxId: ''
};
