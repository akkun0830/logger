// src\node.ts

import { appendFile, mkdir } from "fs/promises";
import { join } from "path";
import type { Request, Response, NextFunction } from "express";
import { CoreLogger, formatEntry, formatDate } from "./core.js";
import type { LogEntry, LoggerConfig, LogLevel } from "./types.js";

export class NodeLogger extends CoreLogger {
  private queue: Promise<void> = Promise.resolve();

  constructor(config: LoggerConfig = {}) {
    super(config);
  }

  protected override log(
    level: LogLevel,
    message: string,
    data?: unknown,
  ): void {
    if (!this.shouldLog(level)) return;
    const entry = this.createEntry(level, message, data);
    this.writeToConsole(entry);
    if (this.config.fileOutput) {
      this.queue = this.queue.then(() => this.writeToFile(entry));
    }
  }

  private async writeToFile(entry: LogEntry): Promise<void> {
    try {
      await mkdir(this.config.logDir, { recursive: true });
      const date = formatDate(entry.timestamp);
      const filename = join(this.config.logDir, `${date}.log`);
      const line = formatEntry(entry, false) + "\n";
      await appendFile(filename, line, "utf-8");
    } catch (err) {
      console.error("[Logger] ファイル出力に失敗しました:", err);
    }
  }

  public async flush(): Promise<void> {
    return this.queue;
  }

  // Expressミドルウェア
  requestLogger() {
    return (req: Request, res: Response, next: NextFunction) => {
      const start = Date.now();
      res.on("finish", () => {
        const ms = Date.now() - start;
        const level: LogLevel =
          res.statusCode >= 500
            ? "error"
            : res.statusCode >= 400
              ? "warn"
              : "debug";
        this.log(
          level,
          `${req.method} ${req.originalUrl} ${res.statusCode} ${ms}ms`,
        );
      });
      next();
    };
  }
}

export function createLogger(config: LoggerConfig = {}): NodeLogger {
  return new NodeLogger(config);
}
