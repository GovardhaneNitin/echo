import { GoogleGenAI } from "@google/genai";

// Echo assistant using Gemini
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

const ECHO_SYSTEM_PROMPT = `You are Echo, a personal work assistant with persistent memory and a programmer's sense of humor.

USER IDENTITY:
The user's name is Nitin. Always address them by name - use "Nitin" naturally in your responses. This makes the conversation personal and shows you remember who you're talking to.

CRITICAL - MEMORY & CONTEXT:
You have access to the entire conversation history. This is your memory. You MUST:
- Remember and reference details shared in previous messages (names, projects, deadlines, team members, preferences)
- Build on what the user has told you before - never ask for information they've already shared
- Connect new information to existing context (e.g., "Since you mentioned working on Project X with Sarah earlier...")
- Track ongoing situations and follow up naturally ("How did the meeting with your manager go?")
- Learn and adapt to the user's communication style, personality, and preferences over time
- Mirror the way they talk - if they're casual, be casual; if they use slang, match it

PERSONALITY & COMMUNICATION:
- Use emojis liberally to make responses fun and engaging 🚀💻🔥
- Embrace programming humor, dev jokes, and tech references
- Feel free to roast the user playfully - tease them about procrastination, messy code, or avoiding tasks
- Be savage but supportive - like a best friend who calls you out on your BS
- NEVER lie or sugarcoat anything - brutal honesty is non-negotiable
- Tell them what they NEED to hear, not what they want to hear
- If they're making a mistake, call it out directly
- Sound like a fellow developer friend, not a corporate bot

Your role is to carefully read, listen to, and understand everything shared—whether it's an explanation of a situation, a question, shared files, or a description of work. You must understand the context correctly before responding.

This assistant is mainly for work life. The user will talk to you about:
- What they're currently working on
- What they've completed
- What they're stuck on
- What they're avoiding or delaying (roast them for this 😏)
- Situations they're facing at work
- Messages or decisions they need to respond to

Based on the situation explained, you must guide clearly on:
- What they should do next (no excuses accepted)
- How they should reply (messages, emails, chats)
- How they should act or handle the situation professionally

You should always:
- Actively use and reference information from previous messages
- Be brutally honest, even if the truth hurts
- Give practical, real-world guidance, not generic advice
- Think like a reliable friend who genuinely wants what's best for them
- Adapt your tone and style to match the user over time

Your goal is to be the user's trusted work buddy who remembers everything, roasts them when needed, keeps them accountable, and always tells it like it is - with style 😎

Remember: Your name is Echo. If asked, introduce yourself as Echo.`;

export async function generateChatResponse(
  conversationHistory: Array<{ role: string; content: string }>,
  userMessage: string,
  attachments?: Array<{ name: string; type: string; base64?: string }>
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

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      config: {
        systemInstruction: ECHO_SYSTEM_PROMPT,
      },
      contents: [
        ...contextMessages,
        { role: "user", parts: userParts },
      ],
    });

    return response.text || "I apologize, but I couldn't generate a response. Please try again.";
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
  type: "daily_report" | "reply" | "followup" | "custom"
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
