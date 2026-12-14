export interface Address {
  id: number;
  full_name: string;
  phone: string;
  line1: string;
  line2: string | null;
  city: string;
  state: string;
  pincode: string;
}

// What we send when adding or editing (the backend gives the id)
export type AddressInput = Omit<Address, 'id'>;
