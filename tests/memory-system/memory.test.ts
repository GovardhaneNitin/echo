import { api, login } from "../lib/test-utils";
import { promises as fs } from "fs";
import path from "path";

const LOGS_DIR = path.join(process.cwd(), "data", "memory", "logs");

export type TestSuite = Record<string, () => Promise<boolean>>;

export const memoryTests: TestSuite = {
  // 1. Verify Memory Access
  async "Memory Read/Write"() {
    console.log("  📝 Testing Memory Editor API...");

    await login();

    // Read
    const initial = await api("GET", "/api/memory");
    if (typeof initial.content !== "string")
      throw new Error("Invalid memory content format");
    console.log(`     - Read ${initial.content.length} bytes`);

    // Write
    const testMarker = `\n\n## TEST-${Date.now()}\n- Integration test run`;
    await api("PUT", "/api/memory", { content: initial.content + testMarker });

    // Verify
    const updated = await api("GET", "/api/memory");
    if (!updated.content.includes(testMarker))
      throw new Error("Memory update failed to persist");
    console.log("     - Update persisted");

    // Cleanup
    await api("PUT", "/api/memory", { content: initial.content });
    console.log("     - Cleanup successful");

    return true;
  },

  // 2. Verify Daily Log Analysis
  async "Daily Extraction"() {
    console.log("  🧠 Testing Daily Memory Extraction...");

    await login();

    // Ensure "yesterday" log exists for the extraction to work
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayStr = yesterday.toISOString().split("T")[0];
    const logPath = path.join(LOGS_DIR, `${yesterdayStr}.md`);

    let createdTempLog = false;

    try {
      await fs.access(logPath);
    } catch {
      await fs.writeFile(
        logPath,
        `# ${yesterdayStr}\n\n## 10:00\n**Nitin:** My favorite color is neon blue.\n\n**Echo:** Noted.\n`,
      );
      createdTempLog = true;
      console.log("     - Created temporary log for yesterday");
    }

    // Trigger extraction
    const result = await api("POST", "/api/memory/extract");

    console.log(`     - Date Analyzed: ${result.date}`);
    console.log(`     - Facts Extracted: ${result.factsExtracted}`);

    if (result.date !== yesterdayStr)
      throw new Error(`Wrong date analyzed: ${result.date}`);

    // Clean up temp log if we created it
    if (createdTempLog) {
      await fs.unlink(logPath);
    }

    return true;
  },

  // 3. Verify Memory Search API
  async "Memory Search API"() {
    console.log("  🔍 Testing Memory Search API...");

    await login();

    // Add a test entry first
    const testContent = `SearchTest-${Date.now()}`;
    await api("POST", "/api/memory/add", { content: testContent, category: "fact" });

    // Search for it
    const result = await api("GET", `/api/memory/search?q=${encodeURIComponent(testContent)}`);

    if (!result.results || !Array.isArray(result.results))
      throw new Error("Invalid search response format");

    if (result.count === 0)
      throw new Error("Search did not find the test entry");

    console.log(`     - Found ${result.count} results`);

    return true;
  },

  // 4. Verify Category Filter API
  async "Category Filter API"() {
    console.log("  📂 Testing Category Filter API...");

    await login();

    // Get entries by category
    const result = await api("GET", "/api/memory/category/skill");

    if (!result.entries || !Array.isArray(result.entries))
      throw new Error("Invalid category response format");

    console.log(`     - Found ${result.count} skill entries`);

    // Verify all are correct category
    for (const entry of result.entries) {
      if (entry.category !== "skill") {
        throw new Error(`Wrong category: ${entry.category}`);
      }
    }

    return true;
  },

  // 5. Verify Add Memory Entry API
  async "Add Memory Entry API"() {
    console.log("  ➕ Testing Add Memory Entry API...");

    await login();

    const testContent = `AddTest-${Date.now()}`;
    const result = await api("POST", "/api/memory/add", {
      content: testContent,
      category: "project",
    });

    if (!result.success) throw new Error("Add entry failed");
    if (!result.entry || !result.entry.id) throw new Error("No entry returned");
    if (result.entry.content !== testContent) throw new Error("Content mismatch");
    if (result.entry.category !== "project") throw new Error("Category mismatch");

    console.log(`     - Created entry: ${result.entry.id}`);

    return true;
  },

  // 6. Verify Deduplicate API
  async "Deduplicate API"() {
    console.log("  🧹 Testing Deduplicate API...");

    await login();

    const result = await api("POST", "/api/memory/deduplicate");

    if (!result.success) throw new Error("Deduplicate failed");
    if (typeof result.duplicatesRemoved !== "number") throw new Error("Invalid duplicatesRemoved");
    if (typeof result.entriesKept !== "number") throw new Error("Invalid entriesKept");

    console.log(`     - Removed: ${result.duplicatesRemoved}, Kept: ${result.entriesKept}`);

    return true;
  },

  // 7. Verify Optimized Context API
  async "Optimized Context API"() {
    console.log("  ⚡ Testing Optimized Context API...");

    await login();

    const result = await api("GET", "/api/memory/context?maxLength=2000");

    if (typeof result.context !== "string") throw new Error("Invalid context format");
    if (result.context.length === 0) throw new Error("Empty context returned");

    console.log(`     - Context length: ${result.context.length} chars`);

    return true;
  },

  // 8. Verify Invalid Category Handling
  async "Invalid Category Rejection"() {
    console.log("  🚫 Testing Invalid Category Handling...");

    await login();

    try {
      await api("GET", "/api/memory/category/invalid_category_name");
      throw new Error("Should have rejected invalid category");
    } catch (e: any) {
      if (e.message.includes("400")) {
        console.log("     - Invalid category correctly rejected");
        return true;
      }
      throw e;
    }
  },

  // 9. Verify Empty Content Rejection
  async "Empty Content Rejection"() {
    console.log("  🚫 Testing Empty Content Handling...");

    await login();

    try {
      await api("POST", "/api/memory/add", { content: "", category: "fact" });
      throw new Error("Should have rejected empty content");
    } catch (e: any) {
      if (e.message.includes("400")) {
        console.log("     - Empty content correctly rejected");
        return true;
      }
      throw e;
    }
  },
};
