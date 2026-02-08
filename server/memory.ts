import { promises as fs } from "fs";
import path from "path";

/**
 * MemoryManager - Handles persistent memory storage for Echo
 *
 * Implements a simplified Clawdbot-style memory system:
 * - Daily logs: memory/logs/YYYY-MM-DD.md (append-only conversation logs)
 * - Long-term memory: memory/MEMORY.md (curated facts and preferences)
 */

const MEMORY_DIR = path.join(process.cwd(), "data", "memory");
const LOGS_DIR = path.join(MEMORY_DIR, "logs");
const MEMORY_FILE = path.join(MEMORY_DIR, "MEMORY.md");
const MEMORY_JSON = path.join(MEMORY_DIR, "MEMORY.json");
const BACKUP_DIR = path.join(MEMORY_DIR, "backups");

// Ensure memory directories exist
async function ensureDirectories(): Promise<void> {
  await fs.mkdir(LOGS_DIR, { recursive: true });
  await fs.mkdir(BACKUP_DIR, { recursive: true });
}

/**
 * Structured memory format (JSON)
 */
interface MemoryEntry {
  id: string;
  category: "identity" | "preference" | "fact" | "skill" | "project";
  content: string;
  addedAt: string;
  updatedAt: string;
  source?: string;
}

interface MemoryDatabase {
  version: 1;
  lastUpdated: string;
  entries: MemoryEntry[];
}

// Get today's date in YYYY-MM-DD format
function getTodayDate(): string {
  return new Date().toISOString().split("T")[0];
}

// Get yesterday's date in YYYY-MM-DD format
function getYesterdayDate(): string {
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  return yesterday.toISOString().split("T")[0];
}

// Get current time in HH:MM format
function getCurrentTime(): string {
  return new Date().toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}

/**
 * Get the path to a daily log file
 */
function getDailyLogPath(date: string): string {
  return path.join(LOGS_DIR, `${date}.md`);
}

/**
 * Read a file safely, returning empty string if it doesn't exist
 */
async function safeReadFile(filePath: string): Promise<string> {
  try {
    return await fs.readFile(filePath, "utf-8");
  } catch (error) {
    return "";
  }
}

/**
 * Append content to a file, creating it if it doesn't exist
 */
async function appendToFile(filePath: string, content: string): Promise<void> {
  await ensureDirectories();
  await fs.appendFile(filePath, content, "utf-8");
}

/**
 * Write content to a file, creating it if it doesn't exist
 */
async function writeFile(filePath: string, content: string): Promise<void> {
  await ensureDirectories();
  await fs.writeFile(filePath, content, "utf-8");
}

/**
 * Check if a file exists
 */
async function fileExists(filePath: string): Promise<boolean> {
  try {
    await fs.access(filePath);
    return true;
  } catch {
    return false;
  }
}

// ============================================
// STRUCTURED MEMORY (JSON) - NEW
// ============================================

/**
 * Load structured memory database
 */
async function loadMemoryDatabase(): Promise<MemoryDatabase> {
  const exists = await fileExists(MEMORY_JSON);
  if (!exists) {
    return {
      version: 1,
      lastUpdated: new Date().toISOString(),
      entries: [],
    };
  }

  try {
    const content = await fs.readFile(MEMORY_JSON, "utf-8");
    return JSON.parse(content);
  } catch (error) {
    console.error("[Memory] Failed to load memory database:", error);
    return {
      version: 1,
      lastUpdated: new Date().toISOString(),
      entries: [],
    };
  }
}

/**
 * Save structured memory database
 */
async function saveMemoryDatabase(db: MemoryDatabase): Promise<void> {
  await ensureDirectories();
  db.lastUpdated = new Date().toISOString();
  await fs.writeFile(MEMORY_JSON, JSON.stringify(db, null, 2), "utf-8");
}

/**
 * Create a memory backup before changes
 */
async function createMemoryBackup(): Promise<void> {
  const exists = await fileExists(MEMORY_JSON);
  if (!exists) return;

  try {
    const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
    const backupPath = path.join(BACKUP_DIR, `MEMORY.${timestamp}.json`);
    const content = await fs.readFile(MEMORY_JSON, "utf-8");
    await fs.writeFile(backupPath, content, "utf-8");

    // Keep only last 10 backups
    const files = await fs.readdir(BACKUP_DIR);
    const sorted = files
      .filter((f) => f.startsWith("MEMORY.") && f.endsWith(".json"))
      .sort()
      .reverse();
    if (sorted.length > 10) {
      for (const file of sorted.slice(10)) {
        await fs.unlink(path.join(BACKUP_DIR, file));
      }
    }
  } catch (error) {
    console.error("[Memory] Failed to create backup:", error);
  }
}

/**
 * Add or update a fact in structured memory
 */
export async function addMemoryEntry(
  content: string,
  category: MemoryEntry["category"],
  source?: string,
): Promise<MemoryEntry> {
  await createMemoryBackup();
  const db = await loadMemoryDatabase();

  // Check for duplicates (case-insensitive)
  const contentLower = content.toLowerCase();
  const existing = db.entries.find(
    (e) => e.content.toLowerCase() === contentLower && e.category === category,
  );

  if (existing) {
    // Update existing entry
    existing.updatedAt = new Date().toISOString();
    existing.source = source;
    await saveMemoryDatabase(db);
    return existing;
  }

  // Add new entry
  const entry: MemoryEntry = {
    id: `${category}-${Date.now()}`,
    category,
    content,
    addedAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    source,
  };

  db.entries.push(entry);
  await saveMemoryDatabase(db);
  return entry;
}

/**
 * Search memory entries by category and/or query string
 * Enhanced with fuzzy matching and recency scoring (OpenClaw-style hybrid search)
 */
export async function searchMemory(
  query?: string,
  category?: MemoryEntry["category"],
): Promise<MemoryEntry[]> {
  const db = await loadMemoryDatabase();

  if (!query) {
    // No query - just filter by category
    const filtered = db.entries.filter(
      (entry) => !category || entry.category === category,
    );
    return filtered.sort(
      (a, b) =>
        new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
    );
  }

  const queryLower = query.toLowerCase();
  const queryWords = queryLower.split(/\s+/).filter((w) => w.length > 2);

  // Score each entry
  const scored = db.entries
    .filter((entry) => !category || entry.category === category)
    .map((entry) => {
      const contentLower = entry.content.toLowerCase();
      let score = 0;

      // Exact match boost (highest priority)
      if (contentLower.includes(queryLower)) {
        score += 100;
      }

      // Word match scoring (BM25-style)
      for (const word of queryWords) {
        if (contentLower.includes(word)) {
          score += 20;
        }
        // Fuzzy match - check for words that start with query word
        const words = contentLower.split(/\s+/);
        for (const contentWord of words) {
          if (contentWord.startsWith(word) || word.startsWith(contentWord)) {
            score += 10;
          }
        }
      }

      // Recency boost (newer is better)
      const daysSinceUpdate =
        (Date.now() - new Date(entry.updatedAt).getTime()) /
        (1000 * 60 * 60 * 24);
      if (daysSinceUpdate < 7) score += 15;
      else if (daysSinceUpdate < 30) score += 10;
      else if (daysSinceUpdate < 90) score += 5;

      // Category priority boost
      if (entry.category === "identity") score += 10;
      else if (entry.category === "preference") score += 8;

      return { entry, score };
    })
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score);

  return scored.map(({ entry }) => entry);
}

/**
 * Get all entries by category
 */
export async function getEntriesByCategory(
  category: MemoryEntry["category"],
): Promise<MemoryEntry[]> {
  const db = await loadMemoryDatabase();
  return db.entries.filter((e) => e.category === category);
}

/**
 * Remove duplicate entries, keeping the most recent
 */
export async function deduplicateMemory(): Promise<{
  duplicatesRemoved: number;
  entriesKept: number;
}> {
  await createMemoryBackup();
  const db = await loadMemoryDatabase();

  const seen = new Map<string, number>(); // content -> most recent index
  const toRemove = new Set<number>();

  for (let i = 0; i < db.entries.length; i++) {
    const normalized = db.entries[i].content.toLowerCase();
    const key = `${db.entries[i].category}:${normalized}`;

    if (seen.has(key)) {
      const prevIdx = seen.get(key)!;
      // Mark older entry for removal
      if (
        new Date(db.entries[i].addedAt).getTime() >
        new Date(db.entries[prevIdx].addedAt).getTime()
      ) {
        toRemove.add(prevIdx);
        seen.set(key, i);
      } else {
        toRemove.add(i);
      }
    } else {
      seen.set(key, i);
    }
  }

  const beforeCount = db.entries.length;
  db.entries = db.entries.filter((_, i) => !toRemove.has(i));
  const removed = beforeCount - db.entries.length;

  if (removed > 0) {
    await saveMemoryDatabase(db);
    console.log(`[Memory] Deduplicated: removed ${removed} duplicate entries`);
  }

  return { duplicatesRemoved: removed, entriesKept: db.entries.length };
}

/**
 * Get optimized memory context for chat (respects token limits)
 */
export async function getOptimizedMemoryContext(
  maxLength = 8000,
): Promise<string> {
  const db = await loadMemoryDatabase();

  // Priority order for memory
  const priorityCategories: MemoryEntry["category"][] = [
    "identity",
    "preference",
    "project",
    "skill",
    "fact",
  ];

  let context = "=== MEMORY ===\n";
  let currentLength = context.length;
  const used: Set<string> = new Set();

  // Add entries by priority
  for (const category of priorityCategories) {
    const entries = db.entries
      .filter((e) => e.category === category)
      .sort((a, b) => {
        // Newer entries first
        return (
          new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
        );
      });

    const categoryHeader = `\n## ${category.toUpperCase()}\n`;
    if (currentLength + categoryHeader.length > maxLength) break;

    context += categoryHeader;
    currentLength += categoryHeader.length;

    for (const entry of entries) {
      if (used.has(entry.id)) continue;

      const line = `- ${entry.content}\n`;
      if (currentLength + line.length > maxLength) {
        // Mark as truncated and stop
        context += "(... more entries omitted due to length)\n";
        break;
      }

      context += line;
      used.add(entry.id);
      currentLength += line.length;
    }
  }

  // Add today's log separately
  const todayLog = await getTodayLog();
  if (todayLog.trim()) {
    const logHeader = "\n=== TODAY'S LOG ===\n";
    if (currentLength + logHeader.length < maxLength) {
      context += logHeader;
      const remaining = maxLength - currentLength - logHeader.length;
      const truncatedLog =
        todayLog.length > remaining
          ? todayLog.substring(0, remaining) + "...\n"
          : todayLog;
      context += truncatedLog;
    }
  }

  return context;
}

// ============================================
// PUBLIC API
// ============================================

/**
 * Load memory context for chat
 * Returns: Optimized memory context (respects token limits)
 */
export async function getMemoryContext(): Promise<string> {
  await ensureDirectories();
  return await getOptimizedMemoryContext();
}

/**
 * Append a conversation exchange to today's daily log
 */
export async function appendToDailyLog(
  userMessage: string,
  assistantMessage: string,
): Promise<void> {
  const date = getTodayDate();
  const time = getCurrentTime();
  const logPath = getDailyLogPath(date);

  // Check if file exists to add header
  const exists = await fileExists(logPath);

  let content = "";

  if (!exists) {
    // Add date header for new file
    const dateObj = new Date();
    const formattedDate = dateObj.toLocaleDateString("en-US", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
    });
    content += `# ${formattedDate}\n\n`;
  }

  // Truncate very long messages for the log
  const maxMsgLength = 500;
  const truncatedUser =
    userMessage.length > maxMsgLength
      ? userMessage.substring(0, maxMsgLength) + "..."
      : userMessage;
  const truncatedAssistant =
    assistantMessage.length > maxMsgLength
      ? assistantMessage.substring(0, maxMsgLength) + "..."
      : assistantMessage;

  content += `## ${time}\n`;
  content += `**Nitin:** ${truncatedUser}\n\n`;
  content += `**Echo:** ${truncatedAssistant}\n\n---\n\n`;

  await appendToFile(logPath, content);
}

/**
 * Add a fact to long-term memory (both structured and text formats)
 */
export async function rememberFact(
  fact: string,
  category: MemoryEntry["category"] = "fact",
): Promise<void> {
  const date = getTodayDate();

  // Add to structured memory (JSON)
  await addMemoryEntry(fact, category, "user-input");

  // Also append to MEMORY.md for backward compatibility
  const exists = await fileExists(MEMORY_FILE);

  let content = "";

  if (!exists) {
    // Initialize memory file with structure
    content = `# Echo Memory - Nitin

## Identity
- Name: Nitin
- Timezone: India (IST)

## Preferences
- Communication style: Simple, everyday language
- Wants brutal honesty and roasting when procrastinating

## Important Facts
`;
  }

  // Add the new fact with date
  content += `- [${date}] ${fact}\n`;

  await appendToFile(MEMORY_FILE, content);
}

/**
 * Get long-term memory content only
 */
export async function getLongTermMemory(): Promise<string> {
  return await safeReadFile(MEMORY_FILE);
}

/**
 * Get today's log content only
 */
export async function getTodayLog(): Promise<string> {
  return await safeReadFile(getDailyLogPath(getTodayDate()));
}

/**
 * Initialize memory system (create directories and default files)
 */
export async function initializeMemory(): Promise<void> {
  await ensureDirectories();

  // Create summaries and archive directories
  await fs.mkdir(path.join(MEMORY_DIR, "summaries"), { recursive: true });
  await fs.mkdir(path.join(MEMORY_DIR, "archive"), { recursive: true });

  // Create default MEMORY.md if it doesn't exist
  const mdExists = await fileExists(MEMORY_FILE);
  if (!mdExists) {
    const defaultMemory = `# Echo Memory - Nitin

## Identity
- Name: Nitin
- Timezone: India (IST)
- Works with Italian colleagues (Rome timezone)

## Preferences
- Communication style: Simple, everyday language
- Wants brutal honesty and roasting when procrastinating
- Uses Echo for work assistance and daily reports

## Important Facts

`;
    await writeFile(MEMORY_FILE, defaultMemory);
  }

  // Create default MEMORY.json if it doesn't exist
  const jsonExists = await fileExists(MEMORY_JSON);
  if (!jsonExists) {
    const defaultDb: MemoryDatabase = {
      version: 1,
      lastUpdated: new Date().toISOString(),
      entries: [
        {
          id: "identity-1",
          category: "identity",
          content: "Name is Nitin",
          addedAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          source: "system-init",
        },
        {
          id: "identity-2",
          category: "identity",
          content: "Timezone: India (IST)",
          addedAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          source: "system-init",
        },
        {
          id: "identity-3",
          category: "identity",
          content: "Works with Italian colleagues (Rome timezone)",
          addedAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          source: "system-init",
        },
        {
          id: "preference-1",
          category: "preference",
          content: "Wants brutal honesty and roasting when procrastinating",
          addedAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          source: "system-init",
        },
        {
          id: "preference-2",
          category: "preference",
          content: "Communication style: Simple, everyday language",
          addedAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          source: "system-init",
        },
      ],
    };
    await saveMemoryDatabase(defaultDb);
  }
}

// ============================================
// LOG SUMMARIZATION & ARCHIVING
// ============================================

const SUMMARIES_DIR = path.join(MEMORY_DIR, "summaries");
const ARCHIVE_DIR = path.join(MEMORY_DIR, "archive");

// Days before a log should be summarized
const SUMMARIZE_AFTER_DAYS = 7;
// Days before a log should be archived
const ARCHIVE_AFTER_DAYS = 30;

/**
 * Get the age of a log file in days
 */
function getLogAgeDays(dateStr: string): number {
  const logDate = new Date(dateStr);
  const now = new Date();
  const diffTime = now.getTime() - logDate.getTime();
  return Math.floor(diffTime / (1000 * 60 * 60 * 24));
}

/**
 * Get week number from date
 */
function getWeekNumber(dateStr: string): string {
  const date = new Date(dateStr);
  const year = date.getFullYear();
  const start = new Date(year, 0, 1);
  const diff = date.getTime() - start.getTime();
  const oneWeek = 604800000;
  const weekNum = Math.ceil((diff + start.getDay() * 86400000) / oneWeek);
  return `${year}-W${weekNum.toString().padStart(2, "0")}`;
}

/**
 * List all log files in the logs directory
 */
async function listLogFiles(): Promise<string[]> {
  try {
    const files = await fs.readdir(LOGS_DIR);
    return files
      .filter((f) => f.endsWith(".md"))
      .map((f) => f.replace(".md", ""))
      .sort();
  } catch {
    return [];
  }
}

/**
 * Summarize a log file using Gemini
 */
async function summarizeLogContent(
  logContent: string,
  date: string,
): Promise<string> {
  // Dynamic import to avoid circular dependency
  const { GoogleGenAI } = await import("@google/genai");
  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

  const prompt = `You are summarizing a daily conversation log between Nitin and their AI assistant Echo.

Extract the following from this log:
1. Key topics discussed
2. Decisions made
3. Important facts to remember about Nitin
4. Any tasks or deadlines mentioned

Be concise. Use bullet points. Only include information that would be useful to remember in the future.

Date: ${date}

LOG CONTENT:
${logContent}

Respond in this format:
## ${date}

### Topics
- [bullet points]

### Decisions
- [bullet points or "None"]

### Facts to Remember
- [bullet points or "None"]

### Tasks/Deadlines
- [bullet points or "None"]`;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: [{ role: "user", parts: [{ text: prompt }] }],
    });
    return response.text || `## ${date}\n\n(Summary generation failed)`;
  } catch (error) {
    console.error("Failed to summarize log:", error);
    return `## ${date}\n\n(Summary generation failed)`;
  }
}

/**
 * Summarize old logs (7+ days old) into weekly summaries
 */
export async function summarizeLogs(): Promise<{
  summarized: number;
  errors: number;
}> {
  const logs = await listLogFiles();
  const today = getTodayDate();
  const yesterday = getYesterdayDate();

  let summarized = 0;
  let errors = 0;

  for (const dateStr of logs) {
    // Skip today and yesterday (we still need these for context)
    if (dateStr === today || dateStr === yesterday) continue;

    const age = getLogAgeDays(dateStr);
    if (age < SUMMARIZE_AFTER_DAYS) continue;

    const logPath = getDailyLogPath(dateStr);
    const logContent = await safeReadFile(logPath);

    if (!logContent.trim()) {
      // Delete empty logs
      await fs.unlink(logPath).catch(() => {});
      continue;
    }

    try {
      // Generate summary
      const summary = await summarizeLogContent(logContent, dateStr);

      // Append to weekly summary file
      const weekId = getWeekNumber(dateStr);
      const summaryPath = path.join(SUMMARIES_DIR, `${weekId}.md`);

      const summaryExists = await fileExists(summaryPath);
      let fileContent = "";

      if (!summaryExists) {
        fileContent = `# Weekly Summary: ${weekId}\n\n`;
      }

      fileContent += summary + "\n\n---\n\n";
      await appendToFile(summaryPath, fileContent);

      // Delete original log
      await fs.unlink(logPath);
      summarized++;

      console.log(`Summarized log: ${dateStr} -> ${weekId}`);
    } catch (error) {
      console.error(`Failed to summarize ${dateStr}:`, error);
      errors++;
    }
  }

  return { summarized, errors };
}

/**
 * Archive old summaries (30+ days) - compress them
 */
export async function archiveSummaries(): Promise<{ archived: number }> {
  try {
    const files = await fs.readdir(SUMMARIES_DIR);
    let archived = 0;

    for (const file of files) {
      if (!file.endsWith(".md")) continue;

      // Extract week from filename (e.g., 2026-W03.md)
      const weekMatch = file.match(/(\d{4})-W(\d{2})\.md/);
      if (!weekMatch) continue;

      const year = parseInt(weekMatch[1]);
      const week = parseInt(weekMatch[2]);

      // Calculate approximate date of this week
      const weekDate = new Date(year, 0, 1 + (week - 1) * 7);
      const age = getLogAgeDays(weekDate.toISOString().split("T")[0]);

      if (age < ARCHIVE_AFTER_DAYS) continue;

      // Move to archive with month-based naming
      const monthId = `${year}-${(weekDate.getMonth() + 1).toString().padStart(2, "0")}`;
      const archivePath = path.join(ARCHIVE_DIR, `${monthId}.md`);

      const summaryContent = await safeReadFile(path.join(SUMMARIES_DIR, file));
      await appendToFile(archivePath, summaryContent);
      await fs.unlink(path.join(SUMMARIES_DIR, file));

      archived++;
      console.log(`Archived summary: ${file} -> ${monthId}.md`);
    }

    return { archived };
  } catch {
    return { archived: 0 };
  }
}

/**
 * Run full log maintenance (summarize + archive)
 */
export async function runLogMaintenance(): Promise<{
  summarized: number;
  archived: number;
  errors: number;
}> {
  console.log("Running log maintenance...");

  const summarizeResult = await summarizeLogs();
  const archiveResult = await archiveSummaries();

  const result = {
    summarized: summarizeResult.summarized,
    archived: archiveResult.archived,
    errors: summarizeResult.errors,
  };

  console.log(
    `Log maintenance complete: ${result.summarized} summarized, ${result.archived} archived, ${result.errors} errors`,
  );

  return result;
}

/**
 * Update long-term memory content
 */
export async function updateMemory(content: string): Promise<void> {
  await ensureDirectories();
  await writeFile(MEMORY_FILE, content);
}

/**
 * Clear all logs, summaries, and archives (keeps MEMORY.md intact)
 */
export async function clearAllLogs(): Promise<{
  logsDeleted: number;
  summariesDeleted: number;
  archivesDeleted: number;
}> {
  let logsDeleted = 0;
  let summariesDeleted = 0;
  let archivesDeleted = 0;

  const deleteOrTruncate = async (filePath: string): Promise<boolean> => {
    try {
      console.log(`[ClearAll] Attempting to delete: ${filePath}`);
      await fs.unlink(filePath);
      console.log(`[ClearAll] Deleted: ${filePath}`);
      return true;
    } catch (err: any) {
      console.warn(
        `[ClearAll] Delete failed for ${filePath}: ${err.message}. Trying truncate...`,
      );
      // If deletion fails (e.g. file locked on Windows), try to empty it using file handle
      try {
        const handle = await fs.open(filePath, "w");
        await handle.truncate(0);
        await handle.close();
        console.log(`[ClearAll] Truncated: ${filePath}`);
        return true;
      } catch (truncErr: any) {
        console.error(
          `[ClearAll] Failed to truncate ${filePath}:`,
          truncErr.message,
        );
        return false;
      }
    }
  };

  // Clear logs directory
  try {
    const logFiles = await fs.readdir(LOGS_DIR);
    for (const file of logFiles) {
      if (file.endsWith(".md")) {
        if (await deleteOrTruncate(path.join(LOGS_DIR, file))) {
          logsDeleted++;
        }
      }
    }
  } catch (err) {
    // Directory might not exist
  }

  // Clear summaries directory
  try {
    const summaryFiles = await fs.readdir(SUMMARIES_DIR);
    for (const file of summaryFiles) {
      if (file.endsWith(".md")) {
        if (await deleteOrTruncate(path.join(SUMMARIES_DIR, file))) {
          summariesDeleted++;
        }
      }
    }
  } catch (err) {
    // Directory might not exist
  }

  // Clear archive directory
  try {
    const archiveFiles = await fs.readdir(ARCHIVE_DIR);
    for (const file of archiveFiles) {
      if (file.endsWith(".md")) {
        if (await deleteOrTruncate(path.join(ARCHIVE_DIR, file))) {
          archivesDeleted++;
        }
      }
    }
  } catch (err) {
    // Directory might not exist
  }

  console.log(
    `Cleared: ${logsDeleted} logs, ${summariesDeleted} summaries, ${archivesDeleted} archives`,
  );

  return { logsDeleted, summariesDeleted, archivesDeleted };
}

/**
 * Reset ALL memory - clears MEMORY.json, backups, logs, summaries, archives
 * This is a complete factory reset of the memory system
 */
export async function resetAllMemory(): Promise<{
  memoryReset: boolean;
  backupsDeleted: number;
  logsDeleted: number;
  summariesDeleted: number;
  archivesDeleted: number;
}> {
  console.log("[Memory] Performing complete memory reset...");

  let backupsDeleted = 0;

  // Clear logs, summaries, archives
  const logResult = await clearAllLogs();

  // Reset MEMORY.json to empty state
  try {
    const emptyDb: MemoryDatabase = {
      version: 1,
      lastUpdated: new Date().toISOString(),
      entries: [],
    };
    await saveMemoryDatabase(emptyDb);
    console.log("[Memory] MEMORY.json reset to empty state");
  } catch (err) {
    console.error("[Memory] Failed to reset MEMORY.json:", err);
  }

  // Clear MEMORY.md
  try {
    await fs.writeFile(
      MEMORY_FILE,
      "# Echo Memory\n\n_Memory has been reset._\n",
    );
    console.log("[Memory] MEMORY.md reset");
  } catch (err) {
    console.error("[Memory] Failed to reset MEMORY.md:", err);
  }

  // Clear all backups
  try {
    const backupFiles = await fs.readdir(BACKUP_DIR);
    for (const file of backupFiles) {
      if (file.endsWith(".json")) {
        await fs.unlink(path.join(BACKUP_DIR, file));
        backupsDeleted++;
      }
    }
    console.log(`[Memory] Deleted ${backupsDeleted} backups`);
  } catch (err) {
    // Directory might not exist
  }

  console.log("[Memory] Complete memory reset finished");

  return {
    memoryReset: true,
    backupsDeleted,
    ...logResult,
  };
}

// ============================================
// DAILY MEMORY EXTRACTION (runs at 6 AM)
// ============================================

import { extractMemoryFactsFromDailyLog } from "./gemini";

/**
 * Run daily memory extraction - analyzes yesterday's log and extracts important facts
 * Should be called once daily at 6 AM
 */
export async function runDailyMemoryExtraction(): Promise<{
  factsExtracted: number;
  date: string;
}> {
  const yesterday = getYesterdayDate();
  console.log(`[Memory] Running daily extraction for ${yesterday}...`);

  try {
    // Get yesterday's log
    const logPath = path.join(LOGS_DIR, `${yesterday}.md`);
    let dailyLog = "";

    try {
      dailyLog = await fs.readFile(logPath, "utf-8");
    } catch (err) {
      console.log(
        `[Memory] No log found for ${yesterday}, skipping extraction`,
      );
      return { factsExtracted: 0, date: yesterday };
    }

    if (!dailyLog || dailyLog.trim().length < 50) {
      console.log(`[Memory] Log for ${yesterday} is too short, skipping`);
      return { factsExtracted: 0, date: yesterday };
    }

    // Get existing memory to avoid duplicates
    const existingMemory = await getLongTermMemory();

    // Extract facts using AI
    const newFacts = await extractMemoryFactsFromDailyLog(
      dailyLog,
      existingMemory,
      yesterday,
    );

    if (newFacts.length > 0) {
      // Format date nicely
      const dateObj = new Date(yesterday);
      const formattedDate = dateObj.toLocaleDateString("en-US", {
        weekday: "long",
        year: "numeric",
        month: "long",
        day: "numeric",
      });

      // Append new facts to memory with date header
      const factsSection = `\n\n## Learned on ${formattedDate}\n${newFacts.join("\n")}`;
      await updateMemory(existingMemory + factsSection);

      console.log(
        `[Memory] Extracted ${newFacts.length} facts from ${yesterday}:`,
      );
      newFacts.forEach((fact) => console.log(`  ${fact}`));
    } else {
      console.log(
        `[Memory] No important facts found in ${yesterday}'s conversations`,
      );
    }

    return { factsExtracted: newFacts.length, date: yesterday };
  } catch (error) {
    console.error("[Memory] Daily extraction failed:", error);
    return { factsExtracted: 0, date: yesterday };
  }
}

export const memoryManager = {
  getMemoryContext,
  appendToDailyLog,
  rememberFact,
  getLongTermMemory,
  updateMemory,
  getTodayLog,
  initializeMemory,
  summarizeLogs,
  archiveSummaries,
  runLogMaintenance,
  clearAllLogs,
  resetAllMemory,
  runDailyMemoryExtraction,
  // New structured memory functions
  addMemoryEntry,
  searchMemory,
  getEntriesByCategory,
  deduplicateMemory,
  getOptimizedMemoryContext,
};
