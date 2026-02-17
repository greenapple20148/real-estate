
import { Property, ListingStatus, PriceHistoryPoint } from "../types";

const REPLIERS_API_URL = "https://api.repliers.io";
const API_KEY = process.env.MLS_API_KEY || "F139f3mtvYYsHkUHALrj9xdvpVMTpz";

export interface RepliersSearchParams {
  city?: string;
  zip?: string;
  minPrice?: number;
  maxPrice?: number;
  beds?: number;
  baths?: number;
  type?: string;
  resultsPerPage?: number;
  pageNum?: number;
  searchField?: string;
  sortBy?: string;
  order?: 'asc' | 'desc';
  status?: string;
  lat?: number;
  long?: number;
  radius?: number;
}

/**
 * Generates mock price history for visual representation
 */
const generateMockPriceHistory = (currentPrice: number): PriceHistoryPoint[] => {
  const history: PriceHistoryPoint[] = [];
  const years = ['2019', '2020', '2021', '2022', '2023', '2024'];
  let basePrice = currentPrice * 0.8;
  
  years.forEach((year, index) => {
    // Simulate a generally upward trend with some volatility
    const change = (Math.random() * 0.1) - 0.02; 
    basePrice = basePrice * (1 + change);
    history.push({
      date: `Jan ${year}`,
      price: Math.round(basePrice)
    });
  });
  
  // Ensure the last point is close to the current price
  history[history.length - 1].price = currentPrice;
  return history;
};

/**
 * Fetches listings from Repliers API with enhanced error reporting
 */
export const fetchListings = async (params: RepliersSearchParams = {}): Promise<Property[]> => {
  try {
    const queryParams = new URLSearchParams();
    
    // Set some defaults
    queryParams.append("resultsPerPage", (params.resultsPerPage || 24).toString());
    
    if (params.city) queryParams.append("city", params.city);
    if (params.zip) queryParams.append("zip", params.zip);
    if (params.minPrice) queryParams.append("minPrice", params.minPrice.toString());
    if (params.maxPrice) queryParams.append("maxPrice", params.maxPrice.toString());
    if (params.beds) queryParams.append("beds", params.beds.toString());
    if (params.baths) queryParams.append("baths", params.baths.toString());
    if (params.type) queryParams.append("type", params.type);
    if (params.searchField) queryParams.append("searchField", params.searchField);
    if (params.sortBy) queryParams.append("sortBy", params.sortBy);
    if (params.order) queryParams.append("order", params.order);
    if (params.status) queryParams.append("status", params.status);
    if (params.lat) queryParams.append("lat", params.lat.toString());
    if (params.long) queryParams.append("long", params.long.toString());
    if (params.radius) queryParams.append("radius", params.radius.toString());
    
    const response = await fetch(`${REPLIERS_API_URL}/listings?${queryParams.toString()}`, {
      method: "GET",
      headers: {
        "REPLIERS-API-KEY": API_KEY,
        "Accept": "application/json",
        "Content-Type": "application/json",
      },
    });

    if (!response.ok) {
      let errorMessage = `HTTP ${response.status}`;
      try {
        const errorData = await response.json();
        errorMessage += `: ${errorData.message || errorData.error || response.statusText || 'Unknown Error'}`;
      } catch (e) {
        errorMessage += `: ${response.statusText || 'Unknown Connection Error'}`;
      }
      throw new Error(`Repliers API Error: ${errorMessage}`);
    }

    const data = await response.json();
    const listings = Array.isArray(data) ? data : (data.listings || []);

    return listings.map((listing: any) => {
      const price = parseFloat(listing.listPrice) || 0;
      return {
        id: listing.mlsNumber || listing.repliersId,
        address: `${listing.address.streetNumber || ''} ${listing.address.streetName || ''} ${listing.address.streetSuffix || ''}`.trim() || 'Address Unavailable',
        city: listing.address.city || 'Unknown City',
        state: listing.address.state || '',
        zip: listing.address.zip || '',
        price: price,
        beds: parseInt(listing.details?.numBedrooms || 0),
        baths: parseInt(listing.details?.numBathrooms || 0),
        sqft: parseInt(listing.details?.sqft || 0),
        type: mapPropertyType(listing.details?.propertyType),
        status: mapStatus(listing.status, listing.details?.propertyType),
        images: (listing.images || []).length > 0 
          ? (listing.images || []).map((img: string) => img.startsWith('http') ? img : `https://cdn.repliers.io/${img}`)
          : ['https://images.unsplash.com/photo-1564013799919-ab600027ffc6?auto=format&fit=crop&q=80&w=800'],
        description: listing.details?.description || "No description provided.",
        yearBuilt: parseInt(listing.details?.yearBuilt || 0),
        lotSize: listing.details?.lot?.size ? `${listing.details.lot.size} ${listing.details.lot.units || 'sqft'}` : undefined,
        coordinates: {
          lat: parseFloat(listing.map?.latitude || 0),
          lng: parseFloat(listing.map?.longitude || 0),
        },
        features: [
          ...(listing.details?.parking?.type ? [`Parking: ${listing.details.parking.type}`] : []),
          ...(listing.details?.basement ? [listing.details.basement] : []),
          ...(Array.isArray(listing.details?.heating) ? listing.details.heating : [])
        ],
        // Adding generated history to demonstrate the feature
        priceHistory: generateMockPriceHistory(price)
      };
    });
  } catch (error: any) {
    console.error("Critical error in fetchListings:", error.message);
    return [];
  }
};

const mapPropertyType = (type: string): Property['type'] => {
  const t = type?.toLowerCase() || '';
  if (t.includes('condo')) return 'Condo';
  if (t.includes('townhouse')) return 'Townhouse';
  if (t.includes('multi')) return 'Multi-Family';
  return 'Single Family';
};

const mapStatus = (status: string, propertyType?: string): ListingStatus => {
  const s = status?.toLowerCase() || '';
  const pt = propertyType?.toLowerCase() || '';
  
  // Checks for rental keywords in both status and property type details
  if (s.includes('rent') || s.includes('lease') || pt.includes('lease') || pt.includes('rental')) {
    return ListingStatus.FOR_RENT;
  }
  
  if (s === 'active' || s.includes('sale')) {
    return ListingStatus.FOR_SALE;
  }
  
  if (s.includes('sold') || s.includes('closed')) {
    return ListingStatus.SOLD;
  }
  
  if (s.includes('pending') || s.includes('contract')) {
    return ListingStatus.PENDING;
  }
  
  return ListingStatus.FOR_SALE; // Default to for sale if ambiguous
};
