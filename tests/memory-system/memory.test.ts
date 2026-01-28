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
};
