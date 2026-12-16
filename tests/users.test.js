import { describe, it, expect, vi, beforeAll, afterAll, beforeEach } from "vitest";
import jwt from "jsonwebtoken";

vi.mock("../src/prisma.js", () => ({
  prisma: {
    user: { update: vi.fn(), delete: vi.fn(), findMany: vi.fn(), findUnique: vi.fn() },
  },
}));

let server;
let base;
let prisma;
let cookie;

beforeAll(async () => {
  process.env.JWT_SECRET = "test-secret";
  const { default: app } = await import("../src/app.js");
  ({ prisma } = await import("../src/prisma.js"));
  server = app.listen(0);
  base = `http://127.0.0.1:${server.address().port}`;
  cookie = jwt.sign({ user_id: 1, role: "veterinaire" }, "test-secret");
});

afterAll(() => {
  server.close();
});

beforeEach(() => {
  vi.mocked(prisma.user.update).mockReset();
  vi.mocked(prisma.user.delete).mockReset();
  vi.mocked(prisma.user.update).mockResolvedValue({
    user_id: 1,
    name: "Dupont",
    first_name: "Jean",
    email: "a@b.fr",
    role: "veterinaire",
    password: "hash",
  });
});

const assistantCookie = jwt.sign({ user_id: 2, role: "assistant" }, "test-secret");
const clientCookie = jwt.sign({ user_id: 3, role: "client" }, "test-secret");

const del = (path, token) =>
  fetch(base + path, {
    method: "DELETE",
    headers: token ? { Cookie: `token=${token}` } : {},
  });

describe("DELETE /api/users/:id : rôles veterinaire et assistant uniquement", () => {
  it("renvoie 403 pour un client", async () => {
    const res = await del("/api/users/3", clientCookie);
    expect(res.status).toBe(403);
    expect(prisma.user.delete).not.toHaveBeenCalled();
  });

  it("renvoie 401 sans cookie", async () => {
    const res = await del("/api/users/3");
    expect(res.status).toBe(401);
    expect(prisma.user.delete).not.toHaveBeenCalled();
  });

  it("supprime l'utilisateur pour un assistant", async () => {
    vi.mocked(prisma.user.delete).mockResolvedValueOnce({ user_id: 3 });
    const res = await del("/api/users/3", assistantCookie);
    expect(res.status).toBe(200);
    expect(prisma.user.delete).toHaveBeenCalledWith({ where: { user_id: 3 } });
  });
});

const clientToken = jwt.sign({ user_id: 3, role: "client" }, "test-secret");

const readAs = (method, path, token, body) =>
  fetch(base + path, {
    method,
    headers: {
      ...(body ? { "Content-Type": "application/json" } : {}),
      Cookie: `token=${token}`,
    },
    body: body ? JSON.stringify(body) : undefined,
  });

describe("lecture des utilisateurs : personnel uniquement", () => {
  it("GET /api/users renvoie 403 pour un client", async () => {
    const res = await readAs("GET", "/api/users", clientToken);
    expect(res.status).toBe(403);
    expect(prisma.user.findMany).not.toHaveBeenCalled();
  });

  it("GET /api/users/:id renvoie 403 pour un client, même pour son propre compte", async () => {
    const res = await readAs("GET", "/api/users/3", clientToken);
    expect(res.status).toBe(403);
    expect(prisma.user.findUnique).not.toHaveBeenCalled();
  });

  it("GET /api/users autorisé pour un vétérinaire", async () => {
    vi.mocked(prisma.user.findMany).mockResolvedValueOnce([]);
    const res = await readAs("GET", "/api/users", cookie);
    expect(res.status).toBe(200);
  });

  it("POST /api/users renvoie 403 pour un client", async () => {
    const res = await readAs("POST", "/api/users", clientToken, {
      name: "X", first_name: "Y", email: "x@y.fr", password: "p", role: "veterinaire",
    });
    expect(res.status).toBe(403);
  });
});

describe("modification des utilisateurs : soi-même ou personnel", () => {
  it("PATCH : un client peut modifier son propre compte", async () => {
    const res = await readAs("PATCH", "/api/users/3", clientToken, { first_name: "Léa" });
    expect(res.status).toBe(200);
    expect(prisma.user.update).toHaveBeenCalledWith({
      where: { user_id: 3 },
      data: { first_name: "Léa" },
    });
  });

  it("PATCH : un client ne peut pas modifier le compte d'un autre", async () => {
    const res = await readAs("PATCH", "/api/users/1", clientToken, { first_name: "Léa" });
    expect(res.status).toBe(403);
    expect(prisma.user.update).not.toHaveBeenCalled();
  });

  it("PUT : un client ne peut pas modifier le compte d'un autre", async () => {
    const res = await readAs("PUT", "/api/users/1", clientToken, { first_name: "Léa" });
    expect(res.status).toBe(403);
    expect(prisma.user.update).not.toHaveBeenCalled();
  });
});

const patch = (path, body) =>
  fetch(base + path, {
    method: "PATCH",
    headers: { "Content-Type": "application/json", Cookie: `token=${cookie}` },
    body: JSON.stringify(body),
  });

describe("PATCH /api/users/:id", () => {
  it("transmet à Prisma uniquement les champs modifiables", async () => {
    const res = await patch("/api/users/1", {
      first_name: "Léa",
      role: "admin",
      user_id: 99,
      created_at: "2020-01-01",
    });

    expect(res.status).toBe(200);
    expect(prisma.user.update).toHaveBeenCalledWith({
      where: { user_id: 1 },
      data: { first_name: "Léa" },
    });
  });

  it("ne renvoie jamais le mot de passe haché", async () => {
    const res = await patch("/api/users/1", { first_name: "Léa" });
    const body = await res.json();
    expect(body).not.toHaveProperty("password");
  });

  it("hache le nouveau mot de passe avant de l'enregistrer", async () => {
    await patch("/api/users/1", { password: "nouveau-mot-de-passe" });
    const { data } = vi.mocked(prisma.user.update).mock.calls[0][0];
    expect(data.password).not.toBe("nouveau-mot-de-passe");
    expect(data.password).toMatch(/^\$2[aby]\$/);
  });

  it("renvoie 400 si aucun champ modifiable n'est fourni", async () => {
    const res = await patch("/api/users/1", { role: "admin" });
    expect(res.status).toBe(400);
    expect(prisma.user.update).not.toHaveBeenCalled();
  });
});
