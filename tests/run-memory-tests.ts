import { memoryTests } from "./memory-system/memory.test";
import { logTests } from "./memory-system/logs.test";
import { login } from "./lib/test-utils";

async function run() {
  console.log("\n🚀 Starting Echo Data Tests\n");

  try {
    await login();
    console.log("✅ Authentication successful\n");
  } catch (err: any) {
    console.error("❌ Auth failed:", err.message);
    process.exit(1);
  }

  const allTests = {
    ...memoryTests,
    ...logTests,
    // Add other suites here
  };

  let passed = 0;
  let failed = 0;

  for (const [name, testFn] of Object.entries(allTests)) {
    try {
      await testFn();
      console.log(`✅ ${name} PASSED\n`);
      passed++;
    } catch (err: any) {
      console.error(`❌ ${name} FAILED: ${err.message}\n`);
      failed++;
    }
  }

  console.log("──────────────────────────────");
  console.log(`Tests: ${passed} passed, ${failed} failed`);

  if (failed > 0) process.exit(1);
}

run();
