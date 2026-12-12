import express from "express";
import request from "supertest";
import { describe, expect, it } from "vitest";

describe("Backend environment", () => {
  it("handles an HTTP request successfully", async () => {
    const app = express();

    app.get("/test", (_req, res) => {
      res.status(200).json({ status: "ok" });
    });

    const response = await request(app).get("/test");

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ status: "ok" });
  });
});
