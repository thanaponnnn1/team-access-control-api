import swaggerJSDoc from "swagger-jsdoc";

const swaggerDefinition = {
  openapi: "3.0.3",
  info: {
    title: "Team Access Control API",
    version: "1.0.0",
    description:
      "API documentation for a multi-tenant access control backend with authentication, organizations, invitations, sessions, and RBAC permissions.",
  },
  servers: [
    {
      url: "http://localhost:3000",
      description: "Local development server",
    },
  ],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: "http",
        scheme: "bearer",
        bearerFormat: "JWT",
      },
    },
    schemas: {
      ErrorResponse: {
        type: "object",
        properties: {
          message: {
            type: "string",
            example: "Internal server error",
          },
        },
      },
      SignupRequest: {
        type: "object",
        required: ["email", "password", "fullName", "organizationName"],
        properties: {
          email: {
            type: "string",
            format: "email",
            example: "owner@example.com",
          },
          password: {
            type: "string",
            example: "Password123",
          },
          fullName: {
            type: "string",
            example: "Owner One",
          },
          organizationName: {
            type: "string",
            example: "Acme Team",
          },
        },
      },
      LoginRequest: {
        type: "object",
        required: ["email", "password"],
        properties: {
          email: {
            type: "string",
            format: "email",
            example: "owner@example.com",
          },
          password: {
            type: "string",
            example: "Password123",
          },
        },
      },
      AuthTokensResponse: {
        type: "object",
        properties: {
          message: {
            type: "string",
            example: "Login successful",
          },
          data: {
            type: "object",
            properties: {
              accessToken: {
                type: "string",
                example: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
              },
              refreshToken: {
                type: "string",
                example: "refresh-token-example",
              },
              user: {
                type: "object",
                properties: {
                  id: { type: "string", format: "uuid" },
                  email: { type: "string", format: "email" },
                  fullName: { type: "string" },
                },
              },
            },
          },
        },
      },
      Session: {
        type: "object",
        properties: {
          id: { type: "string", format: "uuid" },
          userAgent: { type: "string", nullable: true },
          ipAddress: { type: "string", nullable: true },
          revokedAt: { type: "string", format: "date-time", nullable: true },
          expiresAt: { type: "string", format: "date-time" },
          createdAt: { type: "string", format: "date-time" },
          updatedAt: { type: "string", format: "date-time" },
        },
      },
      CreateInvitationRequest: {
        type: "object",
        required: ["email", "roleName"],
        properties: {
          email: {
            type: "string",
            format: "email",
            example: "tom@example.com",
          },
          roleName: {
            type: "string",
            enum: ["owner", "admin", "member", "viewer"],
            example: "member",
          },
          expiresInDays: {
            type: "integer",
            example: 7,
          },
        },
      },
      AcceptInvitationRequest: {
        type: "object",
        required: ["inviteToken"],
        properties: {
          inviteToken: {
            type: "string",
            example: "bbc05d13ec3f5a7f87c3d4be2610d4d0b597f7f544d9e179",
          },
        },
      },
      ChangeMemberRoleRequest: {
        type: "object",
        required: ["roleName"],
        properties: {
          roleName: {
            type: "string",
            enum: ["owner", "admin", "member", "viewer"],
            example: "viewer",
          },
        },
      },
    },
  },
};

const options = {
  definition: swaggerDefinition,
  apis: ["./src/routes/*.ts"],
};

export const swaggerSpec = swaggerJSDoc(options);