import { z } from "zod";

export const RoleIdSchema = z.enum([
  "sde",
  "fullstack",
  "data_ml",
  "cloud_devops",
  "product_analyst",
]);

export const StudentProfileBaseSchema = z.object({
  id: z.string().max(64).nullable().optional(),
  name: z.string().trim().min(1).max(100),
  email: z.string().trim().email().nullable().optional().or(z.literal("")),
  branch: z.string().trim().min(2).max(20),
  semester: z.number().int().min(1).max(8),
  cgpa: z.number().min(0).max(100),
  activeBacklogs: z.number().int().min(0).max(20),
  targetRole: RoleIdSchema,
  dsaLevel: z.number().int().min(1).max(5),
  resumeText: z.string().max(20000),
  manualSkillIds: z.array(z.string().max(40)).max(60).nullable().optional(),
});
