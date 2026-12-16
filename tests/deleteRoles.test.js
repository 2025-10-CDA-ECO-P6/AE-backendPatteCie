import { describe, it, expect, vi, beforeAll, afterAll } from "vitest";
import jwt from "jsonwebtoken";

// Les refus de rôle interviennent avant tout accès à la base : le faux client suffit.
vi.mock("../src/prisma.js", () => ({
  prisma: {},
}));

let server;
let base;
let clientCookie;

beforeAll(async () => {
  process.env.JWT_SECRET = "test-secret";
  const { default: app } = await import("../src/app.js");
  server = app.listen(0);
  base = `http://127.0.0.1:${server.address().port}`;
  clientCookie = jwt.sign({ user_id: 3, role: "client" }, "test-secret");
});

afterAll(() => {
  server.close();
});

const del = (path, token) =>
  fetch(base + path, {
    method: "DELETE",
    headers: token ? { Cookie: `token=${token}` } : {},
  });

describe("DELETE animaux, visites et traitements : rôles veterinaire et assistant uniquement", () => {
  it.each(["/api/animals/1", "/api/visits/1", "/api/treatments/1"])(
    "%s renvoie 403 pour un client",
    async (path) => {
      const res = await del(path, clientCookie);
      expect(res.status).toBe(403);
    }
  );

  it.each(["/api/animals/1", "/api/visits/1", "/api/treatments/1"])(
    "%s renvoie 401 sans cookie",
    async (path) => {
      const res = await del(path);
      expect(res.status).toBe(401);
    }
  );
});
