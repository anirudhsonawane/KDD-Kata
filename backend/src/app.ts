import express from "express";
import cors from "cors";
import helmet from "helmet";

export function createApp() {
  const app = express();

  app.disable("x-powered-by");

  app.use(helmet());
  app.use(
    cors({
      origin: "http://localhost:5173",
    }),
  );

  app.use(express.json());

  return app;
}
