import { Request, Response } from "express";
import { listOrganizationAuditLogs } from "../services/audit-log.service";

export async function listAuditLogs(req: Request, res: Response) {
  try {
    const { organizationId } = req.params as { organizationId: string };

    const logs = await listOrganizationAuditLogs(organizationId);

    return res.status(200).json({
      data: logs,
    });
  } catch {
    return res.status(500).json({
      message: "Internal server error",
    });
  }
}