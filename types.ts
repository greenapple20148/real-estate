
export enum ListingStatus {
  FOR_SALE = 'For Sale',
  FOR_RENT = 'For Rent',
  SOLD = 'Sold',
  PENDING = 'Pending'
}

export interface PriceHistoryPoint {
  date: string;
  price: number;
}

export interface Property {
  id: string;
  address: string;
  city: string;
  state: string;
  zip: string;
  price: number;
  beds: number;
  baths: number;
  sqft: number;
  type: 'Single Family' | 'Condo' | 'Townhouse' | 'Multi-Family';
  status: ListingStatus;
  images: string[];
  description: string;
  yearBuilt: number;
  lotSize?: string;
  coordinates: {
    lat: number;
    lng: number;
  };
  features: string[];
  priceHistory?: PriceHistoryPoint[];
}

export interface SearchFilters {
  query: string;
  minPrice?: number;
  maxPrice?: number;
  minBeds?: number;
  minBaths?: number;
  propertyType?: string;
}

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}
