import { api, login } from "../lib/test-utils";
import { promises as fs } from "fs";
import path from "path";

const LOGS_DIR = path.join(process.cwd(), "data", "memory", "logs");

export const logTests = {
  // Verify Chat Appends to Log
  async "Log Appending"() {
    console.log("  📜 Testing Daily Log Appending...");

    await login();

    // Get today's date
    const date = new Date().toISOString().split("T")[0];
    const logPath = path.join(LOGS_DIR, `${date}.md`);

    // Send a unique message
    const uniqueMsg = `LogTest-${Date.now()}`;
    await api("POST", "/api/chat", {
      sessionId: "default",
      content: uniqueMsg,
    });

    // Wait for async log write
    await new Promise((r) => setTimeout(r, 1000));

    // Check log file
    try {
      const content = await fs.readFile(logPath, "utf-8");
      if (content.includes(uniqueMsg)) {
        console.log("     - Message found in daily log");
        return true;
      } else {
        throw new Error("Message NOT found in daily log");
      }
    } catch (e: any) {
      throw new Error(`Failed to read log file: ${e.message}`);
    }
  },
};
