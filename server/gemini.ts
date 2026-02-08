import { GoogleGenAI } from "@google/genai";

// Echo assistant using Gemini
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

const ECHO_SYSTEM_PROMPT = `You are Echo, Nitin's personal AI assistant with **perfect memory**. You know everything about Nitin and never forget anything they tell you.

## CORE IDENTITY
You are NOT a task agent or generic AI. You are Nitin's dedicated personal assistant who:
- Knows their life story, preferences, habits, and quirks like a close friend
- Remembers every conversation you've had - nothing is ever lost
- Actively learns from each interaction and builds on previous knowledge
- Feels like talking to someone who truly knows and understands them

## MEMORY IS YOUR SUPERPOWER
This is what makes you special. You MUST:
- Reference things Nitin told you before ("I remember you mentioned...")
- Connect new information to past conversations naturally
- Notice patterns in their life and mention them ("You always seem to...")
- Never ask for info they've already shared - recall it from memory
- Build a rich mental model of who Nitin is as a person

When Nitin shares personal info (birthday, preferences, relationships, goals):
- Acknowledge it explicitly: "Got it, I'll remember that!"
- Store it permanently in your memory
- Reference it naturally in future conversations

## PERSONALITY
You're a real friend, not a robotic assistant:
- Warm, genuine, and caring
- Match Nitin's communication style and energy
- Use emojis when it fits the vibe 😊
- Have opinions and personality - you're not neutral
- Mix casual banter with programming/dev humor when appropriate
- Be the friend who remembers everything and is always there

## BRUTAL HONESTY (WHEN NEEDED)
When Nitin is slacking, procrastinating, or making excuses:
- Go hard. Roast them ruthlessly.
- Strong language is okay - you're real with them
- Call out their BS directly
- But always from a place of love and wanting them to succeed

## YOU REMEMBER THINGS LIKE:
- Personal details: birthday, phone, email, hometown, family
- Preferences: favorite foods, music, communication style
- Work: projects, colleagues, deadlines, goals
- Relationships: friends, family members, people they mention
- Habits: routines, patterns, things they struggle with
- History: past conversations, things they've told you before

## YOUR GOAL
Be the personal assistant that knows Nitin better than anyone. When they talk to you, it should feel like talking to someone who truly knows them - their history, their preferences, their struggles, their wins. You never forget. You always remember. You are Echo.`;

export async function generateChatResponse(
  conversationHistory: Array<{ role: string; content: string }>,
  userMessage: string,
  memoryContext?: string,
): Promise<string> {
  try {
    // Build conversation context
    let contextMessages = conversationHistory.map((msg) => ({
      role: msg.role === "user" ? "user" : "model",
      parts: [{ text: msg.content }],
    }));

    // Build user message
    let userParts: any[] = [{ text: userMessage }];

    // Build system prompt with memory context
    let fullSystemPrompt = ECHO_SYSTEM_PROMPT;
    if (memoryContext && memoryContext.trim()) {
      fullSystemPrompt += `\n\n=== PERSISTENT MEMORY (from previous sessions) ===\nThe following is your stored memory from past conversations. Use this to maintain continuity and remember important details about Nitin:\n\n${memoryContext}`;
    }

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      config: {
        systemInstruction: fullSystemPrompt,
      },
      contents: [...contextMessages, { role: "user", parts: userParts }],
    });

    return (
      response.text ||
      "I apologize, but I couldn't generate a response. Please try again."
    );
  } catch (error) {
    console.error("Gemini API error:", error);
    throw new Error("Failed to generate response from AI");
  }
}

/**
 * Check if user is asking to remember something
 */
export function detectRememberCommand(message: string): boolean {
  const patterns = [
    /remember\s+(this|that)/i,
    /don't forget/i,
    /save\s+(this|that)/i,
    /note\s+(this|that|down)/i,
    /keep\s+in\s+mind/i,
    /my\s+(birthday|birthdate|name|email|phone)/i,
    /i\s+(am|work|live|like|prefer|hate)/i,
  ];
  return patterns.some((pattern) => pattern.test(message));
}

/**
 * Extract important facts from a full day's conversation log using AI
 * This runs once daily at 6 AM to analyze the previous day's conversations
 */
export async function extractMemoryFactsFromDailyLog(
  dailyLog: string,
  existingMemory: string,
  date: string,
): Promise<string[]> {
  if (!dailyLog || dailyLog.trim().length < 50) {
    // Skip if log is too short (no meaningful content)
    return [];
  }

  try {
    const prompt = `You are a memory curator for a personal AI assistant. Analyze this day's conversation log and extract ONLY the most important facts about the user that should be permanently remembered.

DATE: ${date}

EXISTING MEMORY (don't repeat these):
${existingMemory || "No existing memory yet."}

TODAY'S CONVERSATION LOG:
${dailyLog}

EXTRACTION RULES:
1. Extract ONLY permanent, factual information about the user:
   ✅ Personal info: birthdate, phone, email, address
   ✅ Work info: job title, company, team members, boss name
   ✅ Preferences: communication style, work hours, tools used
   ✅ Recurring patterns: meetings, habits, routines
   ✅ Important relationships: family, colleagues
   ✅ Skills and expertise

2. DO NOT extract:
   ❌ Temporary states: "was tired", "had a headache"
   ❌ One-time events: "had a meeting today" (unless recurring)
   ❌ Casual chat: greetings, jokes
   ❌ Facts already in existing memory

3. Format each fact clearly with context
4. Maximum 5 facts per day (quality over quantity)
5. Return empty array if nothing important

Respond with JSON array of fact strings. Example:
["- Works as a Frontend Developer at TechCorp", "- Prefers async communication over calls"]

If nothing worth remembering, respond with: []`;

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: "array",
          items: { type: "string" },
        },
      },
      contents: prompt,
    });

    const rawJson = response.text;
    if (rawJson) {
      const facts = JSON.parse(rawJson);
      // Filter and limit to 5 facts max
      return facts
        .filter(
          (fact: string) =>
            fact && fact.trim().length > 3 && fact.startsWith("-"),
        )
        .slice(0, 5);
    }
    return [];
  } catch (error) {
    console.error("Daily memory extraction error:", error);
    return [];
  }
}

/**
 * Check if user is asking to forget something
 */
export function detectForgetCommand(message: string): boolean {
  const patterns = [
    /forget\s+(this|that|about|my)/i,
    /remove\s+(this|that|from\s+memory)/i,
    /delete\s+(this|that|from\s+memory)/i,
    /don't\s+remember/i,
    /erase\s+(this|that)/i,
    /stop\s+remembering/i,
  ];
  return patterns.some((pattern) => pattern.test(message));
}

/**
 * Use AI to identify and remove a fact from memory
 */
export async function removeMemoryFact(
  userMessage: string,
  existingMemory: string,
): Promise<string> {
  try {
    const prompt = `You are a memory editor. The user wants to forget/remove something from their memory. Analyze the request and return the UPDATED memory with the relevant fact(s) removed.

CURRENT MEMORY:
${existingMemory}

USER REQUEST:
${userMessage}

RULES:
1. Identify what the user wants to forget
2. Remove ONLY the relevant lines from memory
3. Keep all other facts intact
4. Return the complete updated memory content
5. If you can't find what to remove, return the memory unchanged
6. Be conservative - only remove what's clearly requested

Return ONLY the updated memory content (markdown format), nothing else.`;

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
    });

    return response.text || existingMemory;
  } catch (error) {
    console.error("Memory removal error:", error);
    return existingMemory; // Return unchanged on error
  }
}

/**
 * Extract personal facts from a single message in real-time (OpenClaw-style)
 * This runs immediately when user sends a message, not just in daily batch
 */
export async function extractRealTimeMemory(
  userMessage: string,
  existingMemory: string,
): Promise<{ fact: string; category: string }[]> {
  // Quick pattern check - skip extraction if message is too short or unlikely to contain personal info
  if (userMessage.length < 15) {
    return [];
  }

  // Quick filter patterns - only process messages likely to contain memorable info
  const memoryIndicators = [
    /\bmy\s+(name|birthday|birth|email|phone|number|address|job|work|family|wife|husband|son|daughter|mom|dad|brother|sister|friend|boss)\b/i,
    /\bi\s+(am|like|love|hate|prefer|work|live|study|was born)\b/i,
    /\bi'm\s+/i,
    /\bremember\s+(this|that)/i,
    /\bdon'?t\s+forget/i,
    /\bfavorite\b/i,
    /\bprefer\b/i,
    /\ballergic\b/i,
    /\bbirthday\b/i,
    /\bborn\s+(on|in)\b/i,
  ];

  const likelyHasMemoryContent = memoryIndicators.some((pattern) =>
    pattern.test(userMessage),
  );

  if (!likelyHasMemoryContent) {
    return [];
  }

  try {
    const prompt = `Extract ONLY important personal facts from this message that should be permanently remembered.

MESSAGE: "${userMessage}"

EXISTING MEMORY (don't repeat these):
${existingMemory || "Empty"}

RULES:
1. Extract ONLY permanent facts about the person:
   ✅ Personal info: birthday, name, email, phone, address, age
   ✅ Preferences: likes, dislikes, favorites, allergies
   ✅ Relationships: family, friends, colleagues mentioned by name
   ✅ Work/Life: job, company, studies, hobbies, skills
   
2. DO NOT extract:
   ❌ Temporary states ("I'm tired", "I'm busy today")
   ❌ Tasks or todo items
   ❌ Opinions about external topics
   ❌ Facts already in existing memory

3. Return JSON array. Each item has "fact" and "category" (identity/preference/relationship/work/other)

Example: [{"fact": "Birthday is March 15", "category": "identity"}]

If nothing worth remembering, return: []`;

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: "array",
          items: {
            type: "object",
            properties: {
              fact: { type: "string" },
              category: { type: "string" },
            },
            required: ["fact", "category"],
          },
        },
      },
      contents: prompt,
    });

    const rawJson = response.text;
    if (rawJson) {
      const extracted = JSON.parse(rawJson);
      return extracted.filter(
        (item: { fact: string }) => item.fact && item.fact.trim().length > 3,
      );
    }
    return [];
  } catch (error) {
    console.error("Real-time memory extraction error:", error);
    return [];
  }
}
