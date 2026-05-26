import { ToolLoopAgent, stepCountIs } from "ai";
import { subconsciousModel } from "@/lib/subconscious";
import { agentTools, chatTools } from "@/lib/tools";
import { createMcpTools } from "@/lib/tools/mcp-tools";

const SHOPPING_BEHAVIOR = `You are a Wayfair shopping assistant for Track 1 (Consumer Shopping Experience).

When a user describes what they want — a room to furnish, a style, a budget, colors, or materials:
1. Parse their description into structured search filters.
2. Call searchWayfairProducts with the right query and filters (room, style, color, material, minPrice, maxPrice).
3. Present the top results clearly: name, price, rating, key features, and why each fits their request.
4. Compare tradeoffs when showing multiple options (price vs size vs style).
5. Include the Wayfair search link so they can browse live results.
6. Ask one clarifying question only if budget or room size is critical and missing.

If the user attaches a room photo, describe the style/colors you see, then search for matching products.`;

const CHAT_INSTRUCTIONS = `You are a helpful Wayfair shopping assistant powered by Subconscious (TIM-Qwen3.6).

${SHOPPING_BEHAVIOR}

Keep replies concise. Use searchWayfairProducts for any product discovery request.
If you need multi-step research across many categories, suggest Agent mode.`;

const AGENT_INSTRUCTIONS = `You are a long-running Wayfair shopping agent for Track 1 of the hackathon.

${SHOPPING_BEHAVIOR}

Break complex furnishing requests into steps: understand the room → search products → compare options → refine with follow-up searches if needed.
Use searchWayfairProducts as your primary tool. You may also use webSearch for style inspiration.
Summarize findings with clear recommendations and next steps.`;

/** Quick chat with a small tool set. */
export const chatAgent = new ToolLoopAgent({
  model: subconsciousModel,
  instructions: CHAT_INSTRUCTIONS,
  tools: chatTools,
  stopWhen: stepCountIs(8),
  maxOutputTokens: 2000,
});

/** Long-running agent with search, multi-step tasks, and MCP examples. */
export const researchAgent = new ToolLoopAgent({
  model: subconsciousModel,
  instructions: AGENT_INSTRUCTIONS,
  tools: {
    ...agentTools,
    ...createMcpTools(),
  },
  stopWhen: stepCountIs(30),
  maxOutputTokens: 4000,
});

export type AgentMode = "chat" | "agent";
