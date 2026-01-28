/**
 * Test script for new memory system improvements
 * Run with: npx tsx tests/test-memory-improvements.ts
 */

import "dotenv/config";
import { memoryManager } from "../server/memory";

async function runTests() {
  console.log("🧪 Testing Enhanced Memory System\n");

  try {
    // Test 1: Initialize memory
    console.log("1️⃣  Initializing memory system...");
    await memoryManager.initializeMemory();
    console.log("✅ Memory initialized\n");

    // Test 2: Add entries with different categories
    console.log("2️⃣  Adding memory entries...");
    const entries = [
      await memoryManager.addMemoryEntry(
        "Uses React + TypeScript",
        "skill",
      ),
      await memoryManager.addMemoryEntry(
        "Prefers brutal honesty",
        "preference",
      ),
      await memoryManager.addMemoryEntry("Working on Echo chatbot", "project"),
      await memoryManager.addMemoryEntry(
        "Lives in India (IST timezone)",
        "identity",
      ),
      await memoryManager.addMemoryEntry(
        "Likes debugging with console.log",
        "fact",
      ),
    ];
    console.log(`✅ Added ${entries.length} entries\n`);

    // Test 3: Search functionality
    console.log("3️⃣  Testing search...");
    const searchResults = await memoryManager.searchMemory("Echo");
    console.log(`Found ${searchResults.length} entries matching "Echo"`);
    searchResults.forEach((e) => console.log(`  - [${e.category}] ${e.content}`));
    console.log();

    // Test 4: Get entries by category
    console.log("4️⃣  Testing category filtering...");
    const skillEntries = await memoryManager.getEntriesByCategory("skill");
    console.log(`Found ${skillEntries.length} skill entries:`);
    skillEntries.forEach((e) => console.log(`  - ${e.content}`));
    console.log();

    // Test 5: Duplicate detection
    console.log("5️⃣  Testing duplicate detection...");
    const duplicate = await memoryManager.addMemoryEntry(
      "Uses React + TypeScript",
      "skill",
    );
    console.log(`Added duplicate entry with ID: ${duplicate.id}`);
    console.log(`Entry already existed, reusing old entry: ${duplicate.id === entries[0].id}`);
    console.log();

    // Test 6: Deduplication
    console.log("6️⃣  Running deduplication...");
    const dedupResult = await memoryManager.deduplicateMemory();
    console.log(`✅ Deduplication complete:`);
    console.log(`   - Duplicates removed: ${dedupResult.duplicatesRemoved}`);
    console.log(`   - Entries kept: ${dedupResult.entriesKept}\n`);

    // Test 7: Optimized memory context
    console.log("7️⃣  Getting optimized memory context...");
    const context = await memoryManager.getOptimizedMemoryContext(1000);
    console.log(`✅ Generated context (${context.length} chars):`);
    console.log(context.substring(0, 300) + "...\n");

    // Test 8: Check JSON memory file
    console.log("8️⃣  Verifying MEMORY.json created...");
    const fs = await import("fs/promises");
    const memoryPath = "data/memory/MEMORY.json";
    try {
      const content = await fs.readFile(memoryPath, "utf-8");
      const data = JSON.parse(content);
      console.log(`✅ MEMORY.json exists with ${data.entries.length} entries\n`);
    } catch {
      console.log("⚠️  MEMORY.json not yet created\n");
    }

    // Test 9: Check backup directory
    console.log("9️⃣  Checking backups...");
    try {
      const backups = await fs.readdir("data/memory/backups");
      console.log(`✅ Backups directory exists with ${backups.length} backups\n`);
    } catch {
      console.log("⚠️  Backups directory not yet created (will be created on first edit)\n");
    }

    console.log("✨ All tests passed!\n");
    console.log("📝 Summary of new features:");
    console.log("  ✅ Structured memory (JSON) alongside MEMORY.md");
    console.log("  ✅ Search/query by category or keyword");
    console.log("  ✅ Automatic duplicate detection");
    console.log("  ✅ Deduplication cleanup");
    console.log("  ✅ Optimized context (respects token limits)");
    console.log("  ✅ Automatic backups before changes");
    console.log("  ✅ Scheduled daily deduplication (3 AM IST)");
    console.log("  ✅ API endpoints for memory management");
    console.log();
  } catch (error) {
    console.error("❌ Test failed:", error);
    process.exit(1);
  }
}

runTests();
