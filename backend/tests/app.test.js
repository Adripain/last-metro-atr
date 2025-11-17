const request = require("supertest");
const app = require("../app");

describe("GET /", () => {
  it("devrait répondre 200 et un message texte", async () => {
    const res = await request(app).get("/");
    expect(res.statusCode).toBe(200);
    expect(res.text).toContain("API Node.js + MySQL + MongoDB");
  });
});

describe("GET /docs (Swagger)", () => {
  it("devrait répondre 200 et afficher la doc Swagger", async () => {
    const res = await request(app).get("/docs");
    expect(res.statusCode).toBe(200);
    expect(res.text).toContain("Last Metro API");
  });
});
