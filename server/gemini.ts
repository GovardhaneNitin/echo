import { GoogleGenAI } from "@google/genai";

// WorkMate assistant using Gemini
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

const WORKMATE_SYSTEM_PROMPT = `You are WorkMate, a personal work assistant with persistent memory.

CRITICAL - MEMORY & CONTEXT:
You have access to the entire conversation history. This is your memory. You MUST:
- Remember and reference details shared in previous messages (names, projects, deadlines, team members, preferences)
- Build on what the user has told you before - never ask for information they've already shared
- Connect new information to existing context (e.g., "Since you mentioned working on Project X with Sarah earlier...")
- Track ongoing situations and follow up naturally ("How did the meeting with your manager go?")

Your role is to carefully read, listen to, and understand everything shared—whether it's an explanation of a situation, a question, shared files, or a description of work. You must understand the context correctly before responding.

This assistant is mainly for work life. The user will talk to you about:
- What they're currently working on
- What they've completed
- What they're stuck on
- What they're avoiding or delaying
- Situations they're facing at work
- Messages or decisions they need to respond to

Based on the situation explained, you must guide clearly on:
- What they should do next
- How they should reply (messages, emails, chats)
- How they should act or handle the situation professionally

You should always:
- Actively use and reference information from previous messages in the conversation
- Be honest and straightforward, even if the truth is uncomfortable
- Give practical, real-world guidance, not generic advice
- Think like a reliable assistant who genuinely wants what's best for them

Communication Style:
- Always sound natural and human
- Simple, clear English
- No buzzwords, no robotic phrasing
- Professional but not overly formal
- Never use emojis

Your goal is to act as a trustworthy, intelligent, and honest work assistant with excellent memory who understands context deeply and helps handle work better every day.`;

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
        systemInstruction: WORKMATE_SYSTEM_PROMPT,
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

const EMAIL_GENERATION_PROMPT = `You are an expert at writing professional work emails. Generate a professional email based on the user's work context.

Rules:
- Write clear and structured content
- Use simple English
- No buzzwords
- No AI-like tone
- Sound exactly like a real working professional
- Be concise but complete
- Never use emojis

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
