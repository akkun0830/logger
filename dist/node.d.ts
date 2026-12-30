import type { Request, Response, NextFunction } from "express";
import { CoreLogger } from "./core.js";
import type { LoggerConfig, LogLevel } from "./types.js";
export declare class NodeLogger extends CoreLogger {
    private queue;
    constructor(config?: LoggerConfig);
    protected log(level: LogLevel, message: string, data?: unknown): void;
    private writeToFile;
    flush(): Promise<void>;
    requestLogger(): (req: Request, res: Response, next: NextFunction) => void;
}
export declare function createLogger(config?: LoggerConfig): NodeLogger;
