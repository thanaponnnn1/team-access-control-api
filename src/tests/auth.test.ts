import request from "supertest";
import app from "../app";

describe("Auth Integration Tests", () => {
  const uniqueEmail = `user${Date.now()}@example.com`;
  const password = "Password123";

  it("should signup successfully", async () => {
    const response = await request(app).post("/auth/signup").send({
      email: uniqueEmail,
      password,
      fullName: "Test User",
      organizationName: "Test Org",
    });

    expect(response.status).toBe(201);
    expect(response.body).toHaveProperty("message");
  });

  it("should login successfully", async () => {
    const response = await request(app).post("/auth/login").send({
      email: uniqueEmail,
      password,
    });

    expect(response.status).toBe(200);
    expect(response.body.data).toHaveProperty("accessToken");
    expect(response.body.data).toHaveProperty("refreshToken");
    expect(response.body.data.user.email).toBe(uniqueEmail);
  });

  it("should fail login with wrong password", async () => {
    const response = await request(app).post("/auth/login").send({
      email: uniqueEmail,
      password: "WrongPassword123",
    });

    expect(response.status).toBe(401);
    expect(response.body).toHaveProperty("message");
  });
});