
import { GoogleGenAI, Type } from "@google/genai";
import { Property, ChatMessage } from "../types";
import { RepliersSearchParams } from "./repliersService";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });

/**
 * Uses Gemini 2.5 with Google Maps tool to translate natural language search queries 
 * into Repliers API parameters, including zip code detection.
 */
export const parseQueryWithAI = async (
  query: string, 
  coords?: { latitude: number, longitude: number }
): Promise<RepliersSearchParams | null> => {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: `The user is searching for real estate: "${query}". 
      Translate this into a structured JSON object for a property search API. 
      Fields allowed: city (string), zip (string), minPrice (number), maxPrice (number), beds (number), baths (number), type (string).
      If the user provides a zip code (e.g. 90210), extract it into the "zip" field.
      If the user refers to a neighborhood, try to use the Maps tool to find the corresponding city or zip.
      Example: "3 bed homes in Beverly Hills" -> {"city": "Beverly Hills", "beds": 3}
      Example: "Apartments near 94107" -> {"zip": "94107", "type": "Condo"}
      Only return the JSON.`,
      config: {
        tools: [{ googleMaps: {} }],
        toolConfig: coords ? {
          retrievalConfig: {
            latLng: {
              latitude: coords.latitude,
              longitude: coords.longitude
            }
          }
        } : undefined,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            city: { type: Type.STRING },
            zip: { type: Type.STRING },
            minPrice: { type: Type.NUMBER },
            maxPrice: { type: Type.NUMBER },
            beds: { type: Type.NUMBER },
            baths: { type: Type.NUMBER },
            type: { type: Type.STRING }
          }
        }
      }
    });

    return JSON.parse(response.text || "{}") as RepliersSearchParams;
  } catch (error) {
    console.error("AI Query Parse Error:", error);
    return null;
  }
};

/**
 * Provides AI-powered search suggestions based on user input and available properties
 */
export const getSearchSuggestions = async (query: string, properties: Property[]): Promise<string[]> => {
  if (!query || query.length < 2) return [];

  const context = properties.slice(0, 10).map(p => ({
    city: p.city,
    type: p.type,
    features: p.features,
    price: p.price
  }));

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `The user is typing a real estate search: "${query}". 
      Based on this input and the following available property themes: ${JSON.stringify(context)}, 
      suggest 4 short, catchy search suggestions (e.g. "Modern condos with views", "Homes under $1M").
      Return only a JSON array of strings.`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: { type: Type.STRING }
        }
      }
    });

    return JSON.parse(response.text || "[]");
  } catch (error) {
    console.error("Suggestions Error:", error);
    return [];
  }
};

/**
 * Chat assistant for property advice using Google Maps grounding for local context
 */
export const getAIResponse = async (
  history: ChatMessage[], 
  currentQuery: string,
  coords?: { latitude: number, longitude: number }
): Promise<string> => {
  try {
    const chat = ai.chats.create({
      model: 'gemini-2.5-flash',
      config: {
        systemInstruction: "You are a friendly expert real estate assistant for EstateAI. Use Google Maps to provide accurate information about neighborhoods, school districts, and local amenities. Help users find homes, explain mortgage concepts, and provide local neighborhood advice. Keep responses concise and helpful.",
        tools: [{ googleMaps: {} }],
        toolConfig: coords ? {
          retrievalConfig: {
            latLng: {
              latitude: coords.latitude,
              longitude: coords.longitude
            }
          }
        } : undefined
      },
    });

    const response = await chat.sendMessage({ message: currentQuery });
    
    // Extract grounding URLs if available
    const groundingChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks;
    let text = response.text || "I'm sorry, I couldn't process that request.";
    
    if (groundingChunks && groundingChunks.length > 0) {
      const links = groundingChunks
        .filter((c: any) => c.maps?.uri)
        .map((c: any) => `\n- [${c.maps.title || 'Location Detail'}](${c.maps.uri})`)
        .join('');
      if (links) {
        text += `\n\n**Related Places:**${links}`;
      }
    }

    return text;
  } catch (error) {
    console.error("AI Chat Error:", error);
    return "The assistant is currently unavailable. Please try again later.";
  }
};

/**
 * Analyzes a specific property to highlight "Why you'll love it"
 */
export const analyzeProperty = async (property: Property): Promise<string> => {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `Summarize why a buyer would love this property in 3-4 bullet points. Focus on its unique value proposition based on these details:
      Address: ${property.address}
      Price: $${property.price}
      Type: ${property.type}
      Description: ${property.description}
      Features: ${property.features.join(', ')}`
    });
    return response.text || "No summary available.";
  } catch (error) {
    return "Summary currently unavailable.";
  }
};
