import request from "supertest";
import app from "../app";

describe("Session Integration Tests", () => {
  const email = `session${Date.now()}@example.com`;
  const password = "Password123";

  let accessToken = "";
  let sessionId = "";

  it("should signup and login", async () => {
    await request(app).post("/auth/signup").send({
      email,
      password,
      fullName: "Session User",
      organizationName: "Session Org",
    });

    const loginResponse = await request(app).post("/auth/login").send({
      email,
      password,
    });

    expect(loginResponse.status).toBe(200);
    accessToken = loginResponse.body.data.accessToken;
  });

  it("should list sessions", async () => {
    const response = await request(app)
      .get("/auth/sessions")
      .set("Authorization", `Bearer ${accessToken}`);

    expect(response.status).toBe(200);
    expect(Array.isArray(response.body.data)).toBe(true);
    expect(response.body.data.length).toBeGreaterThan(0);

    sessionId = response.body.data[0].id;
  });

  it("should revoke session successfully", async () => {
    const response = await request(app)
      .post(`/auth/sessions/${sessionId}/revoke`)
      .set("Authorization", `Bearer ${accessToken}`);

    expect(response.status).toBe(200);
    expect(response.body.data.revokedAt).not.toBeNull();
  });
});