import express from "express";
import { createServer } from "http";
import helmet from "helmet";
import { registerRoutes } from "./routes";
import { log } from "./log";

declare module "http" {
  interface IncomingMessage {
    rawBody: unknown;
  }
}

export async function createApp() {
  const app = express();
  const httpServer = createServer(app);

  // Helmet for security - disable CSP in dev mode for Vite HMR
  app.use(
    helmet({
      contentSecurityPolicy:
        process.env.NODE_ENV === "development" ? false : undefined,
    }),
  );

  app.use(
    express.json({
      verify: (req: any, _res, buf) => {
        req.rawBody = buf;
      },
    }),
  );

  app.use(express.urlencoded({ extended: false }));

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

  await registerRoutes(httpServer, app);

  app.use(
    (
      err: any,
      _req: express.Request,
      res: express.Response,
      next: express.NextFunction,
    ) => {
      const status = err.status || err.statusCode || 500;
      const message = err.message || "Internal Server Error";

      console.error("Internal Server Error:", err);

      if (res.headersSent) {
        return next(err);
      }

      return res.status(status).json({ message });
    },
  );

  return { app, httpServer };
}
