import { describe, it, expect, vi, beforeAll, afterAll, beforeEach } from "vitest";
import jwt from "jsonwebtoken";

vi.mock("../src/prisma.js", () => ({
  prisma: {
    animal: { findMany: vi.fn(), findUnique: vi.fn() },
    visit: { findMany: vi.fn(), findUnique: vi.fn() },
    treatment: { findMany: vi.fn(), findUnique: vi.fn() },
  },
}));

let server;
let base;
let prisma;
let vetCookie;
let clientCookie;

beforeAll(async () => {
  process.env.JWT_SECRET = "test-secret";
  const { default: app } = await import("../src/app.js");
  ({ prisma } = await import("../src/prisma.js"));
  server = app.listen(0);
  base = `http://127.0.0.1:${server.address().port}`;
  vetCookie = jwt.sign({ user_id: 1, role: "veterinaire" }, "test-secret");
  clientCookie = jwt.sign({ user_id: 3, role: "client" }, "test-secret");
});

afterAll(() => {
  server.close();
});

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(prisma.animal.findMany).mockResolvedValue([]);
  vi.mocked(prisma.visit.findMany).mockResolvedValue([]);
  vi.mocked(prisma.treatment.findMany).mockResolvedValue([]);
});

const get = (path, token) =>
  fetch(base + path, { headers: token ? { Cookie: `token=${token}` } : {} });

describe("client : accès limité à ses propres animaux", () => {
  it.each(["/api/animals", "/api/animals/1", "/api/visits", "/api/visits/1", "/api/treatments", "/api/treatments/1"])(
    "GET %s renvoie 403",
    async (path) => {
      const res = await get(path, clientCookie);
      expect(res.status).toBe(403);
    }
  );

  it("GET /api/animals/my renvoie uniquement les animaux du client connecté", async () => {
    const res = await get("/api/animals/my", clientCookie);
    expect(res.status).toBe(200);
    expect(prisma.animal.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { owner_id: 3 } })
    );
  });
});

describe("personnel soignant : accès aux dossiers", () => {
  it("GET /api/animals autorisé pour un vétérinaire", async () => {
    const res = await get("/api/animals", vetCookie);
    expect(res.status).toBe(200);
    expect(prisma.animal.findMany).toHaveBeenCalled();
  });

  it("GET /api/visits autorisé pour un vétérinaire", async () => {
    const res = await get("/api/visits", vetCookie);
    expect(res.status).toBe(200);
    expect(prisma.visit.findMany).toHaveBeenCalled();
  });

  it("GET /api/treatments autorisé pour un vétérinaire", async () => {
    const res = await get("/api/treatments", vetCookie);
    expect(res.status).toBe(200);
    expect(prisma.treatment.findMany).toHaveBeenCalled();
  });
});
