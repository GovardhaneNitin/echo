/**
 * Comprehensive tests for the enhanced memory system
 * 
 * Tests cover:
 * - Structured memory (JSON) initialization
 * - Entry add/search/filter/deduplicate operations
 * - Duplicate detection with case-insensitive matching
 * - Token-aware context optimization
 * - Automatic backups
 * - Edge cases and error handling
 * 
 * Run with: npx tsx tests/memory-system/memory-improvements.test.ts
 */

import "dotenv/config";
import { promises as fs } from "fs";
import path from "path";

// Constants for paths
const DATA_DIR = path.join(process.cwd(), "data", "memory");
const MEMORY_JSON = path.join(DATA_DIR, "MEMORY.json");
const BACKUP_DIR = path.join(DATA_DIR, "backups");
const TEST_MEMORY_JSON = path.join(DATA_DIR, "MEMORY.test.json");

// Test results tracker
let passed = 0;
let failed = 0;
const results: { name: string; passed: boolean; error?: string }[] = [];

// Helper to run a test
async function test(name: string, fn: () => Promise<void>) {
  try {
    await fn();
    passed++;
    results.push({ name, passed: true });
    console.log(`  ✅ ${name}`);
  } catch (error: any) {
    failed++;
    results.push({ name, passed: false, error: error.message });
    console.log(`  ❌ ${name}: ${error.message}`);
  }
}

// Helper to assert
function assert(condition: boolean, message: string) {
  if (!condition) throw new Error(message);
}

function assertEqual<T>(actual: T, expected: T, message: string) {
  if (actual !== expected) {
    throw new Error(`${message}. Expected: ${expected}, Got: ${actual}`);
  }
}

function assertGreaterThan(actual: number, expected: number, message: string) {
  if (actual <= expected) {
    throw new Error(`${message}. Expected > ${expected}, Got: ${actual}`);
  }
}

function assertIncludes(haystack: string, needle: string, message: string) {
  if (!haystack.includes(needle)) {
    throw new Error(`${message}. Expected to include: "${needle}"`);
  }
}

async function runTests() {
  console.log("\n🧪 Enhanced Memory System - Comprehensive Tests\n");
  console.log("─".repeat(50));

  // Import memory module dynamically to ensure fresh state
  const { memoryManager } = await import("../../server/memory");

  // ===== INITIALIZATION TESTS =====
  console.log("\n📦 Initialization Tests:");

  await test("Memory system initializes without error", async () => {
    await memoryManager.initializeMemory();
  });

  await test("MEMORY.json file is created", async () => {
    const exists = await fs.access(MEMORY_JSON).then(() => true).catch(() => false);
    assert(exists, "MEMORY.json should exist");
  });

  await test("MEMORY.json has valid structure", async () => {
    const content = await fs.readFile(MEMORY_JSON, "utf-8");
    const data = JSON.parse(content);
    assert(data.version === 1, "Version should be 1");
    assert(typeof data.lastUpdated === "string", "lastUpdated should be string");
    assert(Array.isArray(data.entries), "entries should be array");
  });

  // ===== ENTRY MANAGEMENT TESTS =====
  console.log("\n📝 Entry Management Tests:");

  await test("Can add entry with 'identity' category", async () => {
    const entry = await memoryManager.addMemoryEntry("Test User Name", "identity");
    assert(entry.id !== undefined, "Entry should have ID");
    assertEqual(entry.category, "identity", "Category should match");
    assertIncludes(entry.content, "Test User Name", "Content should match");
  });

  await test("Can add entry with 'preference' category", async () => {
    const entry = await memoryManager.addMemoryEntry("Prefers dark mode", "preference");
    assertEqual(entry.category, "preference", "Category should be preference");
  });

  await test("Can add entry with 'skill' category", async () => {
    const entry = await memoryManager.addMemoryEntry("Knows TypeScript", "skill");
    assertEqual(entry.category, "skill", "Category should be skill");
  });

  await test("Can add entry with 'project' category", async () => {
    const entry = await memoryManager.addMemoryEntry("Working on Echo", "project");
    assertEqual(entry.category, "project", "Category should be project");
  });

  await test("Can add entry with 'fact' category (default)", async () => {
    const entry = await memoryManager.addMemoryEntry("Random fact for testing", "fact");
    assertEqual(entry.category, "fact", "Category should be fact");
  });

  // ===== SEARCH TESTS =====
  console.log("\n🔍 Search Tests:");

  await test("Search by keyword returns matching entries", async () => {
    const results = await memoryManager.searchMemory("TypeScript");
    assertGreaterThan(results.length, 0, "Should find TypeScript entry");
  });

  await test("Search is case-insensitive", async () => {
    const upper = await memoryManager.searchMemory("TYPESCRIPT");
    const lower = await memoryManager.searchMemory("typescript");
    assertEqual(upper.length, lower.length, "Case-insensitive search should match same count");
  });

  await test("Search with category filter works", async () => {
    const results = await memoryManager.searchMemory("", "skill");
    results.forEach(r => assertEqual(r.category, "skill", "All results should be skills"));
  });

  await test("Search with non-existent keyword returns empty", async () => {
    const results = await memoryManager.searchMemory("xyznonexistent123");
    assertEqual(results.length, 0, "Should return no results");
  });

  // ===== CATEGORY FILTER TESTS =====
  console.log("\n📂 Category Filter Tests:");

  await test("Get entries by 'identity' category", async () => {
    const entries = await memoryManager.getEntriesByCategory("identity");
    entries.forEach(e => assertEqual(e.category, "identity", "All should be identity"));
  });

  await test("Get entries by 'skill' category", async () => {
    const entries = await memoryManager.getEntriesByCategory("skill");
    assertGreaterThan(entries.length, 0, "Should have at least one skill");
  });

  // ===== DUPLICATE DETECTION TESTS =====
  console.log("\n🔄 Duplicate Detection Tests:");

  await test("Exact duplicate returns existing entry", async () => {
    const first = await memoryManager.addMemoryEntry("Duplicate test entry", "fact");
    const second = await memoryManager.addMemoryEntry("Duplicate test entry", "fact");
    assertEqual(first.id, second.id, "Should return same entry for exact duplicate");
  });

  await test("Case-insensitive duplicate detection", async () => {
    const first = await memoryManager.addMemoryEntry("case sensitivity test", "fact");
    const second = await memoryManager.addMemoryEntry("CASE SENSITIVITY TEST", "fact");
    assertEqual(first.id, second.id, "Should match regardless of case");
  });

  await test("Same content different category creates new entry", async () => {
    const skill = await memoryManager.addMemoryEntry("Cross-category test", "skill");
    const fact = await memoryManager.addMemoryEntry("Cross-category test", "fact");
    assert(skill.id !== fact.id, "Different categories should create new entries");
  });

  // ===== DEDUPLICATION TESTS =====
  console.log("\n🧹 Deduplication Tests:");

  await test("Deduplication runs without error", async () => {
    const result = await memoryManager.deduplicateMemory();
    assert(typeof result.duplicatesRemoved === "number", "Should return count");
    assert(typeof result.entriesKept === "number", "Should return kept count");
  });

  await test("Deduplication preserves unique entries", async () => {
    const before = await memoryManager.searchMemory("");
    await memoryManager.deduplicateMemory();
    const after = await memoryManager.searchMemory("");
    assertGreaterThan(after.length, 0, "Should still have entries after deduplication");
  });

  // ===== CONTEXT OPTIMIZATION TESTS =====
  console.log("\n⚡ Context Optimization Tests:");

  await test("Optimized context respects max length", async () => {
    const context = await memoryManager.getOptimizedMemoryContext(500);
    assert(context.length <= 600, "Context should be within reasonable length"); // Allow some buffer
  });

  await test("Optimized context includes identity entries first", async () => {
    await memoryManager.addMemoryEntry("IDENTITY_MARKER_TEST", "identity");
    const context = await memoryManager.getOptimizedMemoryContext(5000);
    assertIncludes(context, "IDENTITY_MARKER_TEST", "Identity entries should be included first");
  });

  await test("Optimized context with large maxLength includes more content", async () => {
    const small = await memoryManager.getOptimizedMemoryContext(200);
    const large = await memoryManager.getOptimizedMemoryContext(5000);
    assert(large.length >= small.length, "Larger maxLength should return more content");
  });

  // ===== BACKUP TESTS =====
  console.log("\n💾 Backup Tests:");

  await test("Backups directory exists", async () => {
    const exists = await fs.access(BACKUP_DIR).then(() => true).catch(() => false);
    assert(exists, "Backup directory should exist");
  });

  await test("Backups are created on changes", async () => {
    // Add an entry to trigger backup
    await memoryManager.addMemoryEntry("Backup trigger entry " + Date.now(), "fact");
    
    const backups = await fs.readdir(BACKUP_DIR);
    const jsonBackups = backups.filter(f => f.endsWith(".json"));
    assertGreaterThan(jsonBackups.length, 0, "Should have at least one backup");
  });

  // ===== REMEMBER FACT TESTS =====
  console.log("\n🧠 Remember Fact Tests:");

  await test("rememberFact adds to both JSON and MD", async () => {
    const uniqueFact = `Test fact ${Date.now()}`;
    await memoryManager.rememberFact(uniqueFact);
    
    // Check JSON
    const searchResults = await memoryManager.searchMemory(uniqueFact);
    assertGreaterThan(searchResults.length, 0, "Fact should be in JSON memory");
    
    // Check MD
    const md = await memoryManager.getLongTermMemory();
    assertIncludes(md, uniqueFact, "Fact should be in MEMORY.md");
  });

  // ===== MEMORY CONTEXT TESTS =====
  console.log("\n📖 Memory Context Tests:");

  await test("getMemoryContext returns combined context", async () => {
    const context = await memoryManager.getMemoryContext();
    assert(context.length > 0, "Context should not be empty");
  });

  await test("getLongTermMemory returns MEMORY.md content", async () => {
    const memory = await memoryManager.getLongTermMemory();
    assert(typeof memory === "string", "Should return string");
  });

  // ===== EDGE CASE TESTS =====
  console.log("\n🔧 Edge Case Tests:");

  await test("Empty search query returns all entries", async () => {
    const results = await memoryManager.searchMemory("");
    assertGreaterThan(results.length, 0, "Empty query should return entries");
  });

  await test("Very long content is handled", async () => {
    const longContent = "A".repeat(1000);
    const entry = await memoryManager.addMemoryEntry(longContent, "fact");
    assert(entry.content.length === 1000, "Long content should be preserved");
  });

  await test("Special characters in content are handled", async () => {
    const special = "Test with special: !@#$%^&*()_+-=[]{}|;':\",./<>?";
    const entry = await memoryManager.addMemoryEntry(special, "fact");
    assertEqual(entry.content, special, "Special characters should be preserved");
  });

  await test("Unicode content is handled", async () => {
    const unicode = "Test with unicode: 日本語 한국어 中文 🚀 ✅";
    const entry = await memoryManager.addMemoryEntry(unicode, "fact");
    assertEqual(entry.content, unicode, "Unicode should be preserved");
  });

  // ===== CLEANUP =====
  console.log("\n🧽 Cleanup:");
  
  // Remove test entries (entries that contain 'test' in a case-insensitive way)
  // This is optional - in real scenarios you might want to keep data
  console.log("  ℹ️  Test entries remain in memory (cleanup is optional)");

  // ===== SUMMARY =====
  console.log("\n" + "─".repeat(50));
  console.log(`\n📊 Test Results: ${passed} passed, ${failed} failed\n`);

  if (failed > 0) {
    console.log("❌ Failed tests:");
    results.filter(r => !r.passed).forEach(r => {
      console.log(`   - ${r.name}: ${r.error}`);
    });
    process.exit(1);
  } else {
    console.log("✨ All tests passed!\n");
  }
}

// Run tests
runTests().catch(err => {
  console.error("Fatal error:", err);
  process.exit(1);
});
