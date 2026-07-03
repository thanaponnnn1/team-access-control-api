import "dotenv/config";
import { Pool } from "pg";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";

// สร้าง Adapter จาก Connection 
const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const adapter = new PrismaPg(pool);

// ต้องส่งค่า adapter เข้า constructor ตามกติกา Prisma 7
const prisma = new PrismaClient({ adapter });

const roles = [
  { name: "owner", description: "Full access to organization resources" },
  { name: "admin", description: "Manage members and most organization resources" },
  { name: "member", description: "Regular team member access" },
  { name: "viewer", description: "Read-only access" },
];

const permissions = [
  { key: "users.read", description: "Read users and memberships" },
  { key: "users.invite", description: "Invite users to organization" },
  { key: "projects.write", description: "Create or modify projects/resources" },
  { key: "billing.read", description: "Read billing information" },
  { key: "roles.manage", description: "Change member roles" },
];

const rolePermissionMap: Record<string, string[]> = {
  owner: [
    "users.read",
    "users.invite",
    "projects.write",
    "billing.read",
    "roles.manage",
  ],
  admin: [
    "users.read",
    "users.invite",
    "projects.write",
    "roles.manage",
  ],
  member: ["users.read", "projects.write"],
  viewer: ["users.read"],
};

async function main() {
  for (const role of roles) {
    await prisma.role.upsert({
      where: { name: role.name },
      update: { description: role.description },
      create: role,
    });
  }

  for (const permission of permissions) {
    await prisma.permission.upsert({
      where: { key: permission.key },
      update: { description: permission.description },
      create: permission,
    });
  }

  const allRoles = await prisma.role.findMany();
  const allPermissions = await prisma.permission.findMany();

  const roleByName = new Map(allRoles.map((r) => [r.name, r]));
  const permissionByKey = new Map(allPermissions.map((p) => [p.key, p]));

  for (const [roleName, permissionKeys] of Object.entries(rolePermissionMap)) {
    const role = roleByName.get(roleName);
    if (!role) continue;

    for (const permissionKey of permissionKeys) {
      const permission = permissionByKey.get(permissionKey);
      if (!permission) continue;

      await prisma.rolePermission.upsert({
        where: {
          roleId_permissionId: {
            roleId: role.id,
            permissionId: permission.id,
          },
        },
        update: {},
        create: {
          roleId: role.id,
          permissionId: permission.id,
        },
      });
    }
  }

  console.log("Seed completed successfully");
}

main()
  .catch((error) => {
    console.error("Seed failed:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });