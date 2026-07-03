import request from "supertest";
import app from "../app";

describe("Permission Integration Tests", () => {
  const ownerEmail = `ownerp${Date.now()}@example.com`;
  const memberEmail = `memberp${Date.now()}@example.com`;
  const password = "Password123";

  let ownerAccessToken = "";
  let memberAccessToken = "";
  let organizationId = "";
  let inviteToken = "";

  it("should prepare owner", async () => {
    await request(app).post("/auth/signup").send({
      email: ownerEmail,
      password,
      fullName: "Owner Permission",
      organizationName: "Permission Org",
    });

    const loginResponse = await request(app).post("/auth/login").send({
      email: ownerEmail,
      password,
    });

    ownerAccessToken = loginResponse.body.data.accessToken;

    const meResponse = await request(app)
      .get("/auth/me")
      .set("Authorization", `Bearer ${ownerAccessToken}`);

    organizationId = meResponse.body.data.memberships[0].organizationId;
  });

  it("should invite member", async () => {
    const response = await request(app)
      .post(`/organizations/${organizationId}/invitations`)
      .set("Authorization", `Bearer ${ownerAccessToken}`)
      .send({
        email: memberEmail,
        roleName: "member",
        expiresInDays: 7,
      });

    expect(response.status).toBe(201);
    inviteToken = response.body.data.inviteToken;
  });

  it("should prepare member account and accept invite", async () => {
    await request(app).post("/auth/signup").send({
      email: memberEmail,
      password,
      fullName: "Member Permission",
      organizationName: "Member Personal Org",
    });

    const loginResponse = await request(app).post("/auth/login").send({
      email: memberEmail,
      password,
    });

    memberAccessToken = loginResponse.body.data.accessToken;

    const acceptResponse = await request(app)
      .post("/invitations/accept")
      .set("Authorization", `Bearer ${memberAccessToken}`)
      .send({
        inviteToken,
      });

    expect(acceptResponse.status).toBe(200);
  });

  it("should deny member from inviting another user", async () => {
    const response = await request(app)
      .post(`/organizations/${organizationId}/invitations`)
      .set("Authorization", `Bearer ${memberAccessToken}`)
      .send({
        email: `blocked${Date.now()}@example.com`,
        roleName: "viewer",
        expiresInDays: 7,
      });

    expect([403, 401]).toContain(response.status);
  });
});