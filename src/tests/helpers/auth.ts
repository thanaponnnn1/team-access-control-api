import request from "supertest";
import app from "../../app";

export async function signupAndLogin(input: {
  email: string;
  password: string;
  fullName: string;
  organizationName: string;
}) {
  await request(app).post("/auth/signup").send(input);

  const loginResponse = await request(app).post("/auth/login").send({
    email: input.email,
    password: input.password,
  });

  return loginResponse.body;
}