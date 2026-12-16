import { describe, it, expect, vi, beforeAll, afterAll, beforeEach } from "vitest";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

// La base de données est remplacée par un faux client : les tests ne doivent pas toucher Neon.
vi.mock("../src/prisma.js", () => ({
  prisma: { user: { findUnique: vi.fn(), create: vi.fn() } },
}));

let server;
let base;
let prisma;

beforeAll(async () => {
  process.env.JWT_SECRET = "test-secret";
  const { default: app } = await import("../src/app.js");
  ({ prisma } = await import("../src/prisma.js"));
  server = app.listen(0);
  base = `http://127.0.0.1:${server.address().port}`;
});

afterAll(() => {
  server.close();
});

beforeEach(() => {
  vi.mocked(prisma.user.findUnique).mockReset();
});

const request = (method, path, { cookie, body } = {}) =>
  fetch(base + path, {
    method,
    headers: {
      ...(body ? { "Content-Type": "application/json" } : {}),
      ...(cookie ? { Cookie: `token=${cookie}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });

describe("authMiddleware", () => {
  it("renvoie 401 « Token manquant » sans cookie", async () => {
    const res = await request("GET", "/api/auth/me");
    expect(res.status).toBe(401);
    expect(await res.json()).toEqual({ error: "Token manquant" });
  });

  it("renvoie 401 « Token invalide » avec un token falsifié", async () => {
    const res = await request("GET", "/api/auth/me", { cookie: "pas-un-jwt" });
    expect(res.status).toBe(401);
    expect(await res.json()).toEqual({ error: "Token invalide" });
  });

  it("laisse passer une requête avec un token signé avec le bon secret", async () => {
    const token = jwt.sign({ user_id: 1, role: "veterinaire" }, "test-secret");
    const res = await request("GET", "/api/auth/me", { cookie: token });
    expect(res.status).not.toBe(401);
  });

  it("refuse un token signé avec un autre secret", async () => {
    const token = jwt.sign({ user_id: 1, role: "veterinaire" }, "mauvais-secret");
    const res = await request("GET", "/api/auth/me", { cookie: token });
    expect(res.status).toBe(401);
  });
});

describe("routes protégées sans cookie", () => {
  it.each([
    ["GET", "/api/users"],
    ["GET", "/api/users/1"],
    ["PUT", "/api/users/1"],
    ["PATCH", "/api/users/1"],
    ["DELETE", "/api/users/1"],
    ["GET", "/api/visits"],
    ["POST", "/api/visits"],
    ["GET", "/api/treatments"],
    ["POST", "/api/treatments"],
    ["GET", "/api/animals"],
    ["GET", "/api/animals/1"],
    ["GET", "/api/animals/my"],
    ["POST", "/api/animals"],
  ])("%s %s renvoie 401", async (method, path) => {
    const res = await request(method, path);
    expect(res.status).toBe(401);
  });
});

describe("inscription publique", () => {
  it("crée toujours un client, même si la requête demande un rôle du personnel", async () => {
    vi.mocked(prisma.user.findUnique).mockResolvedValueOnce(null);
    vi.mocked(prisma.user.create).mockResolvedValueOnce({
      user_id: 9,
      name: "Intrus",
      first_name: "Test",
      email: "intrus@example.fr",
      role: "client",
      password: "hash",
    });

    const res = await request("POST", "/api/auth/register", {
      body: {
        name: "Intrus",
        first_name: "Test",
        email: "intrus@example.fr",
        password: "secret",
        role: "veterinaire",
      },
    });

    expect(res.status).toBe(201);
    expect(prisma.user.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ role: "client" }),
    });
  });

  it("renvoie 400 si le nom, l'email ou le mot de passe manque (le rôle n'est plus requis)", async () => {
    const res = await request("POST", "/api/auth/register", {
      body: { name: "X", first_name: "Y", email: "x@y.fr" },
    });
    expect(res.status).toBe(400);
  });
});

describe("connexion", () => {
  it("renvoie 400 si l'email ou le mot de passe manque", async () => {
    const res = await request("POST", "/api/auth/login", { body: { email: "a@b.fr" } });
    expect(res.status).toBe(400);
  });

  it("renvoie 401 pour un email inconnu", async () => {
    vi.mocked(prisma.user.findUnique).mockResolvedValueOnce(null);
    const res = await request("POST", "/api/auth/login", {
      body: { email: "inconnu@example.fr", password: "secret" },
    });
    expect(res.status).toBe(401);
  });

  it("renvoie 401 pour un mauvais mot de passe", async () => {
    const hash = await bcrypt.hash("bon-mot-de-passe", 4);
    vi.mocked(prisma.user.findUnique).mockResolvedValueOnce({
      user_id: 1,
      email: "a@b.fr",
      role: "veterinaire",
      password: hash,
    });
    const res = await request("POST", "/api/auth/login", {
      body: { email: "a@b.fr", password: "mauvais" },
    });
    expect(res.status).toBe(401);
  });

  it("renvoie 200 et un cookie httpOnly pour de bons identifiants", async () => {
    const hash = await bcrypt.hash("bon-mot-de-passe", 4);
    vi.mocked(prisma.user.findUnique).mockResolvedValueOnce({
      user_id: 1,
      email: "a@b.fr",
      name: "Dupont",
      first_name: "Jean",
      role: "veterinaire",
      password: hash,
    });
    const res = await request("POST", "/api/auth/login", {
      body: { email: "a@b.fr", password: "bon-mot-de-passe" },
    });
    expect(res.status).toBe(200);
    const setCookie = res.headers.get("set-cookie") ?? "";
    expect(setCookie).toMatch(/^token=/);
    expect(setCookie.toLowerCase()).toContain("httponly");
  });
});
