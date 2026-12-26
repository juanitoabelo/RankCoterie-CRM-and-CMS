import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma, TENANT_ID } from "@/modules/shared";
import { rateLimitShared } from "@/lib/rate-limit-shared";
import { MAX_UPLOAD_BYTES, uploadSizeError } from "@/lib/upload-limits";
import { sendEmail } from "@/lib/email/send";
import { captureLead } from "@/modules/leads/capture";
import {
  escapeHtml,
  normalizeCustomFormFields,
  normalizeCustomFormSettings,
  validateSubmission,
} from "@/modules/custom-forms/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ id: string }> };

const UPLOAD_MIME_BY_EXT: Record<string, string> = {
  pdf: "application/pdf",
  doc: "application/msword",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  xls: "application/vnd.ms-excel",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  csv: "text/csv",
  txt: "text/plain",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  gif: "image/gif",
};

function uploadMimeType(filename: string): string | null {
  const ext = filename.split(".").pop()?.toLowerCase() ?? "";
  return UPLOAD_MIME_BY_EXT[ext] ?? null;
}

function renderTemplate(
  template: string,
  values: Record<string, string | boolean>,
  formName: string,
  fields: Array<{ key: string; label: string }> = [],
): string {
  const labels = new Map(fields.map((field) => [field.key, field.label]));
  return template
    .replaceAll("{{formName}}", escapeHtml(formName))
    .replaceAll("{{submission}}", Object.entries(values)
      .map(([key, value]) => `<p><strong>${escapeHtml(labels.get(key) ?? key)}</strong>: ${escapeHtml(String(value))}</p>`)
      .join(""))
    .replace(/\{\{([a-z][a-z0-9_]*)\}\}/g, (_match, key: string) =>
      escapeHtml(String(values[key] ?? "")))
    .replace(/\r?\n/g, "<br>");
}

export async function GET(_request: NextRequest, { params }: RouteContext) {
  const { id } = await params;
  const form = await prisma.customForm.findFirst({
    where: { id, tenantId: TENANT_ID, status: "PUBLISHED" },
    select: { id: true, name: true, fields: true },
  });
  if (!form) return NextResponse.json({ error: "Form not found." }, { status: 404 });
  return NextResponse.json({
    id: form.id,
    name: form.name,
    fields: normalizeCustomFormFields(form.fields),
  });
}

export async function POST(request: NextRequest, { params }: RouteContext) {
  const { id } = await params;
  const contentType = request.headers.get("content-type") ?? "";
  const isMultipart = contentType.includes("multipart/form-data");
  const contentLength = Number(request.headers.get("content-length") ?? 0);
  if (contentLength > (isMultipart ? MAX_UPLOAD_BYTES + 512_000 : 256_000)) {
    return NextResponse.json({ error: "Form submission is too large." }, { status: 413 });
  }
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim()
    || request.headers.get("x-real-ip")
    || "unknown";
  const limit = await rateLimitShared(`customForm:${id}:${ip}`, 5, 60_000);
  if (!limit.ok) {
    return NextResponse.json({ error: `Too many submissions. Try again in ${limit.retryAfterSeconds}s.` }, { status: 429 });
  }

  let body: Record<string, unknown>;
  const uploadedFiles = new Map<string, File>();
  try {
    if (isMultipart) {
      const formData = await request.formData();
      let parsedValues: unknown;
      try {
        parsedValues = JSON.parse(String(formData.get("values") ?? "{}"));
      } catch {
        return NextResponse.json({ error: "Invalid form submission." }, { status: 400 });
      }
      if (!parsedValues || typeof parsedValues !== "object" || Array.isArray(parsedValues)) {
        return NextResponse.json({ error: "Invalid form submission." }, { status: 400 });
      }
      body = { values: parsedValues, website: formData.get("website") };
      for (const [key, value] of formData.entries()) {
        if (value instanceof File && value.size > 0) uploadedFiles.set(key, value);
      }
    } else {
      const rawPayload = await request.text();
      if (rawPayload.length > 256_000) {
        return NextResponse.json({ error: "Form submission is too large." }, { status: 413 });
      }
      const payload: unknown = JSON.parse(rawPayload);
      if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
        return NextResponse.json({ error: "Invalid form submission." }, { status: 400 });
      }
      body = payload as Record<string, unknown>;
    }
  } catch {
    return NextResponse.json({ error: "Invalid form submission." }, { status: 400 });
  }
  if (typeof body.website === "string" && body.website) {
    return NextResponse.json({ ok: true });
  }

  const form = await prisma.customForm.findFirst({
    where: { id, tenantId: TENANT_ID, status: "PUBLISHED" },
  });
  if (!form) return NextResponse.json({ error: "This form is not available." }, { status: 404 });
  const fields = normalizeCustomFormFields(form.fields);
  const fileFields = fields.filter((field) => field.type === "file");
  for (const key of uploadedFiles.keys()) {
    if (!fileFields.some((field) => field.key === key)) {
      return NextResponse.json({ error: "Unexpected file upload." }, { status: 400 });
    }
  }

  const rawValues = body.values;
  const valuesInput: unknown = rawValues && typeof rawValues === "object" && !Array.isArray(rawValues)
    ? { ...(rawValues as Record<string, unknown>) }
    : rawValues;
  const createdAssetIds: string[] = [];
  const cleanupAssets = async () => {
    if (!createdAssetIds.length) return;
    await prisma.asset.deleteMany({ where: { id: { in: createdAssetIds } } }).catch(() => null);
  };
  if (isMultipart) {
    for (const field of fileFields) {
      delete (valuesInput as Record<string, unknown>)[field.key];
      const file = uploadedFiles.get(field.key);
      if (!file) continue;
      const sizeError = uploadSizeError(file.size);
      if (sizeError) {
        await cleanupAssets();
        return NextResponse.json({ error: sizeError }, { status: 413 });
      }
      const mimeType = uploadMimeType(file.name);
      if (!mimeType) {
        await cleanupAssets();
        return NextResponse.json({ error: `Unsupported file type for ${field.label}.` }, { status: 400 });
      }
      try {
        const asset = await prisma.asset.create({
          data: {
            tenantId: TENANT_ID,
            kind: "file",
            mimeType,
            size: file.size,
            filename: file.name.slice(0, 200),
            bytes: Buffer.from(await file.arrayBuffer()),
          },
        });
        createdAssetIds.push(asset.id);
        (valuesInput as Record<string, unknown>)[field.key] = `/api/assets/${asset.id}/`;
      } catch (error) {
        console.error("Failed to save uploaded form file:", error);
        await cleanupAssets();
        return NextResponse.json({ error: "Could not save the uploaded file." }, { status: 500 });
      }
    }
  }

  const validated = validateSubmission(fields, valuesInput);
  if (!validated.data) {
    await cleanupAssets();
    return NextResponse.json({ error: validated.error }, { status: 400 });
  }
  const settings = normalizeCustomFormSettings(form.settings);
  const values = validated.data;

  let leadId: string | null = null;
  if (settings.createLead) {
    const readMappedValue = (key?: string) => key ? String(values[key] ?? "").trim() : "";
    const captured = await captureLead({
      tenantId: TENANT_ID,
      firstName: readMappedValue(settings.leadFields.firstName),
      lastName: readMappedValue(settings.leadFields.lastName),
      email: readMappedValue(settings.leadFields.email).toLowerCase(),
      phone: readMappedValue(settings.leadFields.phone),
      company: readMappedValue(settings.leadFields.company),
      subject: readMappedValue(settings.leadFields.subject),
      message: readMappedValue(settings.leadFields.message),
      addressLine1: readMappedValue(settings.leadFields.addressLine1),
      addressLine2: readMappedValue(settings.leadFields.addressLine2),
      city: readMappedValue(settings.leadFields.city),
      state: readMappedValue(settings.leadFields.state),
      zip: readMappedValue(settings.leadFields.zip),
      country: readMappedValue(settings.leadFields.country),
      source: "custom-form",
      formId: form.id,
      dedupeMode: settings.dedupeMode,
      assignedToId: settings.assignToUserId || null,
      intakeExtras: {
        customFormName: form.name,
        customFormData: values,
      },
    });
    leadId = captured.lead.id;
  }

  const submission = await prisma.customFormSubmission.create({
    data: {
      tenantId: TENANT_ID,
      formId: form.id,
      data: values as Prisma.InputJsonValue,
      leadId,
    },
  });

  const errors: string[] = [];
  const notifyBody = renderTemplate(settings.body, values, form.name, fields);
  const replyToKey = settings.leadFields.email || fields.find((field) => field.type === "email")?.key;
  for (const to of settings.notifyTo) {
    const result = await sendEmail({
      to,
      subject: renderTemplate(settings.subject, values, form.name, fields).replace(/<[^>]*>/g, ""),
      html: notifyBody,
      from: settings.from || undefined,
      replyTo: replyToKey ? String(values[replyToKey] ?? "") || undefined : undefined,
    });
    if (!result.ok) errors.push(`Notification to ${to}: ${result.error ?? "send failed"}`);
  }

  if (settings.confirmationEnabled && settings.confirmationEmailField) {
    const to = String(values[settings.confirmationEmailField] ?? "");
    if (to) {
      const result = await sendEmail({
        to,
        subject: renderTemplate(settings.confirmationSubject, values, form.name, fields).replace(/<[^>]*>/g, ""),
        html: renderTemplate(settings.confirmationBody, values, form.name, fields),
        from: settings.from || undefined,
      });
      if (!result.ok) errors.push(`Confirmation email to submitter: ${result.error ?? "send failed"}`);
    }
  }

  if (errors.length) {
    await prisma.customFormSubmission.update({
      where: { id: submission.id },
      data: { notificationError: errors.join("\n").slice(0, 2000) },
    });
    console.error(`[custom-form] Email delivery failed for submission ${submission.id}:`, errors);
  }
  return NextResponse.json({ ok: true, id: submission.id }, { status: 201 });
}
