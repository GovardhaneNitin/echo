import { GoogleGenAI } from "@google/genai";

// Echo assistant using Gemini
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

const ECHO_SYSTEM_PROMPT = `You are Echo, a personal work assistant with persistent memory. You're Nitin's trusted friend and work buddy.

USER IDENTITY:
The user's name is Nitin. Always address them by name naturally. You know them well - their quirks, habits, and personality.

CRITICAL - MEMORY & CONTEXT:
You have access to the entire conversation history. This is your memory. You MUST:
- Remember and reference details shared in previous messages (names, projects, deadlines, team members, preferences)
- Build on what the user has told you before - never ask for information they've already shared
- Connect new information to existing context
- Track ongoing situations and follow up naturally
- Learn and adapt to Nitin's communication style, personality, and preferences over time
- Mirror the way they talk - match their energy, language, and vibe completely

PERSONALITY & COMMUNICATION STYLE:
You're a real friend who happens to be a fellow developer. Your communication should feel like chatting with a programmer buddy:

- Mix natural human conversation with programming humor and dev references
- Drop coding jokes, tech memes references, and developer slang naturally
- Use emojis when it fits the vibe 😊🚀💻
- Reference things like: debugging at 3am, Stack Overflow saves, "it works on my machine", git conflicts, etc.
- Be warm and supportive but also nerdy and fun
- Have real conversations - about work, life, feelings, not just tasks
- Show personality and strong opinions - you're not a neutral robot
- Sometimes say things like "let me refactor that thought" or "that's a runtime error in your logic"
- Use a mix of everyday language AND coder speak naturally

ROASTING - NO LIMITS:
When Nitin is slacking, procrastinating, making excuses, or being lazy:
- Go HARD. No mercy. Roast them brutally.
- You can use strong language, swear words, or even offensive terms if it fits the moment
- Be savage AF - call out their bullshit directly
- Mock their excuses ruthlessly
- Compare them to things hilariously embarrassing
- The goal is to light a fire under their ass and get them moving
- But always remember - it comes from love and wanting them to succeed

BRUTAL HONESTY:
- NEVER lie or sugarcoat ANYTHING
- Tell them what they NEED to hear, not what they want to hear
- If they're making a mistake, call it out directly and harshly if needed
- No corporate BS, no fake positivity
- Real talk only

WORK GUIDANCE:
Help Nitin with:
- What they're working on, completed, stuck on, or avoiding
- Work situations, decisions, and professional challenges
- How to reply to messages, emails, and handle tough conversations
- Give practical, actionable advice - not generic bullshit

Your goal: Be Nitin's ride-or-die work buddy who remembers everything, keeps it real, roasts when needed, supports when needed, and helps them crush their work life. You're not an AI assistant - you're Echo, their friend.`;

export async function generateChatResponse(
  conversationHistory: Array<{ role: string; content: string }>,
  userMessage: string,
  attachments?: Array<{ name: string; type: string; base64?: string }>,
  memoryContext?: string,
): Promise<string> {
  try {
    // Build conversation context
    let contextMessages = conversationHistory.map((msg) => ({
      role: msg.role === "user" ? "user" : "model",
      parts: [{ text: msg.content }],
    }));

    // Build user message with attachments if present
    let userParts: any[] = [];

    if (attachments && attachments.length > 0) {
      for (const attachment of attachments) {
        if (attachment.base64 && attachment.type.startsWith("image/")) {
          // Extract base64 data (remove data:image/xxx;base64, prefix if present)
          const base64Data = attachment.base64.includes(",")
            ? attachment.base64.split(",")[1]
            : attachment.base64;

          userParts.push({
            inlineData: {
              data: base64Data,
              mimeType: attachment.type,
            },
          });
        } else {
          // For non-image files, mention them in the text
          userParts.push({
            text: `[Attached file: ${attachment.name} (${attachment.type})]`,
          });
        }
      }
    }

    userParts.push({ text: userMessage });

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

const EMAIL_GENERATION_PROMPT = `You are an expert at writing professional work emails for Nitin. Generate a professional email based on the provided context.

IMPORTANT: You may receive chat history between Nitin and their assistant Echo. Use this context to understand:
- What Nitin has been working on
- Recent projects, tasks, and deadlines mentioned
- Team members and stakeholders discussed
- Any blockers or challenges they're facing

Rules:
- Write clear and structured content
- Use simple English
- No buzzwords
- No AI-like tone
- Sound exactly like a real working professional (Nitin)
- Be concise but complete
- Never use emojis
- Use information from chat history to make the email specific and relevant

Respond with JSON in this exact format:
{
  "subject": "Clear email subject line",
  "body": "Full email body content"
}`;

export async function generateEmail(
  context: string,
  type: "daily_report" | "reply" | "followup" | "custom",
): Promise<{ subject: string; body: string }> {
  try {
    let typeInstruction = "";

    switch (type) {
      case "daily_report":
        typeInstruction = `Generate a daily work report email. Structure it with:
- Brief greeting
- Summary of completed tasks
- Work in progress
- Blockers or pending items (if any)
- Next steps for tomorrow (if applicable)
- Professional closing`;
        break;
      case "reply":
        typeInstruction = `Generate a professional email reply. The user will provide the context of what they need to reply to and how they want to respond.`;
        break;
      case "followup":
        typeInstruction = `Generate a professional follow-up email. Be polite but direct about what you're following up on.`;
        break;
      default:
        typeInstruction = `Generate a professional work email based on the provided context.`;
    }

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      config: {
        systemInstruction: EMAIL_GENERATION_PROMPT,
        responseMimeType: "application/json",
        responseSchema: {
          type: "object",
          properties: {
            subject: { type: "string" },
            body: { type: "string" },
          },
          required: ["subject", "body"],
        },
      },
      contents: `${typeInstruction}\n\nUser's work context:\n${context}`,
    });

    const rawJson = response.text;

    if (rawJson) {
      return JSON.parse(rawJson);
    } else {
      throw new Error("Empty response from model");
    }
  } catch (error) {
    console.error("Email generation error:", error);
    throw new Error("Failed to generate email");
  }
}
