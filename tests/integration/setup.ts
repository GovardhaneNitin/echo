import "dotenv/config";
import { beforeAll } from "vitest";
import fs from "fs";
import path from "path";

// Ensure data directory exists for tests
beforeAll(() => {
  const dataDir = path.join(process.cwd(), "data");
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }
});
