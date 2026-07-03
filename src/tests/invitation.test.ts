import request from "supertest";
import app from "../app";

describe("Invitation Integration Tests", () => {
  const ownerEmail = `owner${Date.now()}@example.com`;
  const ownerPassword = "Password123";

  let ownerAccessToken = "";
  let organizationId = "";
  let inviteToken = "";

  const invitedEmail = `member${Date.now()}@example.com`;
  const invitedPassword = "Password123";

  it("should signup owner", async () => {
    const response = await request(app).post("/auth/signup").send({
      email: ownerEmail,
      password: ownerPassword,
      fullName: "Owner User",
      organizationName: "Owner Org",
    });

    expect(response.status).toBe(201);
  });

  it("should login owner", async () => {
    const response = await request(app).post("/auth/login").send({
      email: ownerEmail,
      password: ownerPassword,
    });

    expect(response.status).toBe(200);

    ownerAccessToken = response.body.data.accessToken;

    const meResponse = await request(app)
      .get("/auth/me")
      .set("Authorization", `Bearer ${ownerAccessToken}`);

    expect(meResponse.status).toBe(200);

    organizationId = meResponse.body.data.memberships[0].organizationId;
  });

  it("should create invitation successfully", async () => {
    const response = await request(app)
      .post(`/organizations/${organizationId}/invitations`)
      .set("Authorization", `Bearer ${ownerAccessToken}`)
      .send({
        email: invitedEmail,
        roleName: "member",
        expiresInDays: 7,
      });

    expect(response.status).toBe(201);
    expect(response.body.data).toHaveProperty("inviteToken");

    inviteToken = response.body.data.inviteToken;
  });

  it("should signup invited user", async () => {
    const response = await request(app).post("/auth/signup").send({
      email: invitedEmail,
      password: invitedPassword,
      fullName: "Invited User",
      organizationName: "Invited User Org",
    });

    expect(response.status).toBe(201);
  });

  it("should login invited user", async () => {
    const response = await request(app).post("/auth/login").send({
      email: invitedEmail,
      password: invitedPassword,
    });

    expect(response.status).toBe(200);

    const invitedAccessToken = response.body.data.accessToken;

    const acceptResponse = await request(app)
      .post("/invitations/accept")
      .set("Authorization", `Bearer ${invitedAccessToken}`)
      .send({
        inviteToken,
      });

    expect(acceptResponse.status).toBe(200);
    expect(acceptResponse.body.data.membership.organizationId).toBe(organizationId);
  });
});