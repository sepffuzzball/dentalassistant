import { z } from "zod";

// Preprocessors

function optionalUuid(value: unknown): string | undefined {
  if (value === "" || value === null || value === undefined) return undefined;
  return String(value);
}
function strictLocalDatePreprocessor(value: unknown): unknown {
  if (value === "" || value === null || value === undefined) return value;
  const s = String(value).trim();
  // Must be a full date string YYYY-MM-DD or YYYY-MM-DDTHH:mm or YYYY-MM-DDTHH:mm:ss
  const dateRegex = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2})(?::(\d{2}))?)?$/;
  const match = s.match(dateRegex);
  if (!match) {
    // Not matching strict pattern: accept if Date can parse it
    const d = new Date(s);
    if (isNaN(d.getTime())) return s; // return string so z.date rejects
    return d;
  }
  const y = match[1];
  const m = match[2];
  const d = match[3];
  const hh = match[4];
  const mmVal = match[5];
  const ssVal = match[6];
  const components = { year: Number(y), month: Number(m), day: Number(d), hour: Number(hh ?? 0), minute: Number(mmVal ?? 0), second: Number(ssVal ?? 0) };
  const constructed = new Date(components.year, components.month - 1, components.day, components.hour, components.minute, components.second);
  // Verify the constructed date matches supplied components in local time
  if (constructed.getFullYear() !== components.year ||
      constructed.getMonth() !== components.month - 1 ||
      constructed.getDate() !== components.day ||
      constructed.getHours() !== components.hour ||
      constructed.getMinutes() !== components.minute ||
      constructed.getSeconds() !== components.second) {
    return s; // return string so z.date rejects
  }
  return constructed;
}

function numberPreprocessor(value: unknown): unknown {
  if (typeof value === "string" && value !== "") {
    const n = Number(value);
    if (isFinite(n)) return n;
    return value;
  }
  if (typeof value === "number") return value;
  return "";
}

const strictDateCoerce = z.preprocess(strictLocalDatePreprocessor, z.date());
const strictOptionalDate = z.preprocess((v) => {
  if (v === "" || v === null || v === undefined) return undefined;
  const s = String(v);
  const dateRegex = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2})(?::(\d{2}))?)?$/;
  const match = s.match(dateRegex);
  if (!match) {
    const d = new Date(s);
    if (isNaN(d.getTime())) return s; // return string so z.date rejects
    return d;
  }
  const y = match[1];
  const m = match[2];
  const day = match[3];
  const hh = match[4];
  const mm = match[5];
  const ss = match[6];
  const components = { year: Number(y), month: Number(m), day: Number(day), hour: Number(hh ?? 0), minute: Number(mm ?? 0), second: Number(ss ?? 0) };
  const constructed = new Date(components.year, components.month - 1, components.day, components.hour, components.minute, components.second);
  if (constructed.getFullYear() !== components.year ||
      constructed.getMonth() !== components.month - 1 ||
      constructed.getDate() !== components.day ||
      constructed.getHours() !== components.hour ||
      constructed.getMinutes() !== components.minute ||
      constructed.getSeconds() !== components.second) {
    return s; // return string so z.date rejects
  }
  return constructed;
}, z.date().nullable().optional());

const uuidCoerceOptional = z.preprocess(optionalUuid, z.string().uuid().optional());
const intCoercePositive = z.preprocess(numberPreprocessor, z.number().int().positive());
const intCoerceMin0 = z.preprocess(numberPreprocessor, z.number().int().min(0));
const numberCoerceMin0 = z.preprocess(numberPreprocessor, z.number().min(0));
const numberCoercePositive = z.preprocess(numberPreprocessor, z.number().positive());

export const signupSchema = z.object({
  practiceName: z.string().min(1).max(100),
  name: z.string().min(1).max(100),
  email: z.string().email(),
  password: z.string().min(10).max(100),
});

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1).max(100),
});

export const appointmentSchema = z.object({
  date: strictDateCoerce,
  label: z.string().min(1).max(50),
  appointmentType: z.enum(["DOCTOR", "HYGIENE"]),
  status: z.enum(["SCHEDULED", "COMPLETED", "CANCELLED"]).default("SCHEDULED"),
  providerId: z.string().uuid(),
  insurancePlanId: uuidCoerceOptional,
  scheduledMinutes: intCoercePositive,
  doctorExamMinutes: intCoerceMin0.default(0),
  assistantCount: intCoerceMin0.default(0),
  expectedRevenue: numberCoerceMin0,
  procedureIds: z.array(z.string().uuid()).min(1).refine((arr) => {
    const set = new Set(arr);
    if (set.size !== arr.length) return false;
    return true;
  }, { message: "Duplicate procedure IDs" }),
});

export const procedureCostSchema = z.object({
  procedureId: z.string().uuid(),
  supplyCost: numberCoerceMin0,
  labCost: numberCoerceMin0,
  effectiveFrom: strictDateCoerce,
  effectiveTo: strictOptionalDate,
}).superRefine((data, ctx) => {
  if (data.effectiveTo && data.effectiveFrom > data.effectiveTo) {
    ctx.addIssue({
      code: "custom",
      message: "Effective end must be after start",
      path: ["effectiveTo"],
    });
  }
});

export const laborRateSchema = z.object({
  role: z.enum(["DOCTOR", "HYGIENIST", "ASSISTANT"]),
  hourlyRate: numberCoercePositive,
  effectiveFrom: strictDateCoerce,
  effectiveTo: strictOptionalDate,
}).superRefine((data, ctx) => {
  if (data.effectiveTo && data.effectiveFrom > data.effectiveTo) {
    ctx.addIssue({
      code: "custom",
      message: "Effective end must be after start",
      path: ["effectiveTo"],
    });
  }
});

export const overheadSchema = z.object({
  category: z.string().min(1),
  monthlyAmount: numberCoercePositive,
  effectiveFrom: strictDateCoerce,
  effectiveTo: strictOptionalDate,
}).superRefine((data, ctx) => {
  if (data.effectiveTo && data.effectiveFrom > data.effectiveTo) {
    ctx.addIssue({
      code: "custom",
      message: "Effective end must be after start",
      path: ["effectiveTo"],
    });
  }
});

