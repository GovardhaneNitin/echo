import "dotenv/config";
import express, { type Request, Response, NextFunction } from "express";
import { registerRoutes } from "./routes";
import { serveStatic } from "./static";
import { createServer } from "http";

const app = express();
const httpServer = createServer(app);

declare module "http" {
  interface IncomingMessage {
    rawBody: unknown;
  }
}

app.use(
  express.json({
    verify: (req, _res, buf) => {
      req.rawBody = buf;
    },
  }),
);

app.use(express.urlencoded({ extended: false }));

export function log(message: string, source = "express") {
  const formattedTime = new Date().toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    second: "2-digit",
    hour12: true,
  });

  console.log(`${formattedTime} [${source}] ${message}`);
}

app.use((req, res, next) => {
  const start = Date.now();
  const path = req.path;
  let capturedJsonResponse: Record<string, any> | undefined = undefined;

  const originalResJson = res.json;
  res.json = function (bodyJson, ...args) {
    capturedJsonResponse = bodyJson;
    return originalResJson.apply(res, [bodyJson, ...args]);
  };

  res.on("finish", () => {
    const duration = Date.now() - start;
    if (path.startsWith("/api")) {
      let logLine = `${req.method} ${path} ${res.statusCode} in ${duration}ms`;
      const contentLength = Number(res.getHeader("content-length") || 0);

      if (capturedJsonResponse) {
        if (contentLength > 10240) {
          // 10KB limit
          logLine += " :: [Response Body too large to log]";
        } else {
          logLine += ` :: ${JSON.stringify(capturedJsonResponse)}`;
        }
      }

      log(logLine);
    }
  });

  next();
});

(async () => {
  // Initialize memory system
  const { memoryManager } = await import("./memory");
  await memoryManager.initializeMemory();
  log("Memory system initialized");

  // Run log maintenance in background (after 10 sec delay to not block startup)
  setTimeout(async () => {
    try {
      log("Running scheduled log maintenance...");
      const result = await memoryManager.runLogMaintenance();
      if (result.summarized > 0 || result.archived > 0) {
        log(
          `Maintenance: ${result.summarized} logs summarized, ${result.archived} archived`,
        );
      }
    } catch (err) {
      console.error("Log maintenance failed:", err);
    }
  }, 10000);

  // Schedule memory deduplication at 3 AM IST (daily)
  const scheduleMemoryDeduplication = () => {
    const now = new Date();
    // Convert to IST (UTC+5:30)
    const istOffset = 5.5 * 60 * 60 * 1000;
    const istNow = new Date(now.getTime() + istOffset);

    // Calculate next 3 AM IST
    let next3AM = new Date(istNow);
    next3AM.setHours(3, 0, 0, 0);

    // If it's already past 3 AM, schedule for tomorrow
    if (istNow >= next3AM) {
      next3AM.setDate(next3AM.getDate() + 1);
    }

    const msUntil3AM = next3AM.getTime() - istNow.getTime();

    log(
      `Memory deduplication scheduled for 3 AM IST (in ${Math.round(msUntil3AM / 1000 / 60)} minutes)`,
    );

    setTimeout(async () => {
      try {
        log("Running scheduled memory deduplication (3 AM)...");
        const result = await memoryManager.deduplicateMemory();
        log(
          `Memory deduplication: ${result.duplicatesRemoved} removed, ${result.entriesKept} kept`,
        );
      } catch (err) {
        console.error("Memory deduplication failed:", err);
      }

      // Schedule the next one
      scheduleMemoryDeduplication();
    }, msUntil3AM);
  };

  // Start deduplication schedule
  scheduleMemoryDeduplication();

  // Schedule daily memory extraction at 6 AM IST
  const scheduleMemoryExtraction = () => {
    const now = new Date();
    // Convert to IST (UTC+5:30)
    const istOffset = 5.5 * 60 * 60 * 1000;
    const istNow = new Date(now.getTime() + istOffset);

    // Calculate next 6 AM IST
    let next6AM = new Date(istNow);
    next6AM.setHours(6, 0, 0, 0);

    // If it's already past 6 AM, schedule for tomorrow
    if (istNow >= next6AM) {
      next6AM.setDate(next6AM.getDate() + 1);
    }

    // Convert back to local time for setTimeout
    const msUntil6AM = next6AM.getTime() - istNow.getTime();

    log(
      `Memory extraction scheduled for 6 AM IST (in ${Math.round(msUntil6AM / 1000 / 60)} minutes)`,
    );

    setTimeout(async () => {
      try {
        log("Running scheduled memory extraction (6 AM)...");
        const result = await memoryManager.runDailyMemoryExtraction();
        if (result.factsExtracted > 0) {
          log(
            `Memory extraction: ${result.factsExtracted} facts learned from ${result.date}`,
          );
        } else {
          log(`Memory extraction: No new facts from ${result.date}`);
        }
      } catch (err) {
        console.error("Memory extraction failed:", err);
      }

      // Schedule the next one
      scheduleMemoryExtraction();
    }, msUntil6AM);
  };

  // Start the schedule
  scheduleMemoryExtraction();

  await registerRoutes(httpServer, app);

  app.use((err: any, _req: Request, res: Response, next: NextFunction) => {
    const status = err.status || err.statusCode || 500;
    const message = err.message || "Internal Server Error";

    console.error("Internal Server Error:", err);

    if (res.headersSent) {
      return next(err);
    }

    return res.status(status).json({ message });
  });

  // importantly only setup vite in development and after
  // setting up all the other routes so the catch-all route
  // doesn't interfere with the other routes
  if (process.env.NODE_ENV === "production") {
    serveStatic(app);
  } else {
    const { setupVite } = await import("./vite");
    await setupVite(httpServer, app);
  }

  // ALWAYS serve the app on the port specified in the environment variable PORT
  // Other ports are firewalled. Default to 5000 if not specified.
  // this serves both the API and the client.
  // It is the only port that is not firewalled.
  const port = parseInt(process.env.PORT || "5000", 10);
  httpServer.listen(
    {
      port,
      host: "0.0.0.0",
    },
    () => {
      log(`serving on port ${port}`);
    },
  );
})();
