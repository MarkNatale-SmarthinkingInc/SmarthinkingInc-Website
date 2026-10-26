import { createClient } from "@/prismicio";
import { asLink, isFilled } from "@prismicio/client";
import { type NextRequest, NextResponse } from "next/server";

// Gated downloads on blog posts. Each post that turns the form on in Prismic
// carries its own form name, Act-On form ID and download link. This route is
// the gate: it runs the spam checks and validation, and only then hands out
// the download link, which never appears in the page beforehand.
//
// It does NOT talk to Act-On. Once this route says yes, the browser reports
// the lead through Newfangled's Insight Engine script, whose Act-On
// passthrough forwards it to the Act-On form named by acton_form_id (see
// use-gated-content.hook.ts). That is the setup the client's Act-On form was
// built for.

const MAX_LENGTH = 200;

interface GatedContentPayload {
  uid?: unknown;
  email?: unknown;
  firstName?: unknown;
  lastName?: unknown;
  company?: unknown;
  jobTitle?: unknown;
  website?: unknown;
  turnstileToken?: unknown;
}

const clean = (value: unknown, max: number) =>
  typeof value === "string" ? value.trim().slice(0, max) : "";

async function verifyTurnstile(token: string, ip: string | null) {
  const body = new URLSearchParams({
    secret: process.env.TURNSTILE_SECRET_KEY ?? "",
    response: token,
  });
  if (ip) body.set("remoteip", ip);

  const res = await fetch(
    "https://challenges.cloudflare.com/turnstile/v0/siteverify",
    { method: "POST", body },
  );
  const data = (await res.json()) as { success: boolean };
  return data.success;
}

export async function POST(request: NextRequest) {
  if (!process.env.TURNSTILE_SECRET_KEY) {
    console.error("Missing TURNSTILE_SECRET_KEY");
    return NextResponse.json(
      { error: "This form is temporarily unavailable" },
      { status: 500 },
    );
  }

  let payload: GatedContentPayload;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  // Look the post up first: the download link only exists in Prismic.
  const uid = clean(payload.uid, MAX_LENGTH);
  const blogPost = uid
    ? await createClient()
        .getByUID("blog_post", uid)
        .catch(() => null)
    : null;
  const data = blogPost?.data;
  const downloadUrl = data ? asLink(data.gated_download_link) : null;

  if (
    !data?.gated_form_enabled ||
    !isFilled.keyText(data.gated_acton_form_id) ||
    !downloadUrl
  ) {
    return NextResponse.json(
      { error: "This download isn't available right now" },
      { status: 404 },
    );
  }

  // Honeypot: people never see this field. Pretend it worked so the bot
  // moves on, but don't forward anything or reveal the link.
  if (clean(payload.website, MAX_LENGTH)) {
    return NextResponse.json({ success: true }, { status: 200 });
  }

  const token = clean(payload.turnstileToken, 2048);
  const ip =
    request.headers.get("cf-connecting-ip") ??
    request.headers.get("x-forwarded-for")?.split(",")[0].trim() ??
    null;
  if (!token || !(await verifyTurnstile(token, ip))) {
    return NextResponse.json(
      { error: "We couldn't verify your submission. Please try again." },
      { status: 400 },
    );
  }

  const email = clean(payload.email, MAX_LENGTH);
  const firstName = clean(payload.firstName, MAX_LENGTH);
  const lastName = clean(payload.lastName, MAX_LENGTH);
  const company = clean(payload.company, MAX_LENGTH);
  const jobTitle = clean(payload.jobTitle, MAX_LENGTH);

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json(
      { error: "Please enter a valid email address" },
      { status: 400 },
    );
  }
  if (!firstName || !lastName || !company || !jobTitle) {
    return NextResponse.json(
      { error: "Please fill in every field" },
      { status: 400 },
    );
  }

  return NextResponse.json({ success: true, downloadUrl }, { status: 200 });
}

// Handle unsupported methods
export async function GET() {
  return NextResponse.json({ error: "Method not allowed" }, { status: 405 });
}
