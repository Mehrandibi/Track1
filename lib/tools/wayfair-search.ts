import { tool } from "ai";
import { z } from "zod";
import { searchWayfair } from "@/lib/wayfair/search";

export const searchWayfairProducts = tool({
  description:
    "Search Wayfair furniture and home products by description. Use when the user describes what they want to buy, furnish a room, or needs product recommendations with filters like room, style, color, material, and budget.",
  inputSchema: z.object({
    query: z
      .string()
      .describe(
        "Primary search terms from the user's description, e.g. 'gray sectional sofa' or 'farmhouse dining table'",
      ),
    room: z
      .enum([
        "living room",
        "bedroom",
        "dining room",
        "office",
        "outdoor",
        "kitchen",
        "bathroom",
      ])
      .optional()
      .describe("Room the item is for"),
    style: z
      .string()
      .optional()
      .describe("Style filter, e.g. modern, farmhouse, mid-century, scandinavian"),
    color: z
      .string()
      .optional()
      .describe("Color preference, e.g. gray, navy, white, natural"),
    material: z
      .string()
      .optional()
      .describe("Material preference, e.g. velvet, wood, leather, rattan"),
    minPrice: z.number().optional().describe("Minimum price in USD"),
    maxPrice: z.number().optional().describe("Maximum price in USD"),
    sortBy: z
      .enum(["relevance", "price_low", "price_high", "rating"])
      .optional()
      .describe("How to sort results"),
    maxResults: z
      .number()
      .min(1)
      .max(12)
      .optional()
      .describe("Number of products to return (default 6)"),
  }),
  execute: async (params) => searchWayfair(params),
});
