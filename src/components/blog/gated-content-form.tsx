"use client";

import Turnstile from "@/components/global/turnstile";
import {
  type GatedContentFormData,
  useGatedContent,
} from "@/hooks/use-gated-content.hook";
import type { KeyTextField } from "@prismicio/client";
import { useState } from "react";

interface GatedContentFormProps {
  uid: string;
  heading?: KeyTextField;
  description?: KeyTextField;
  // Sent to Act-On through Newfangled once the server accepts a submission.
  formName?: KeyTextField;
  actonFormId?: KeyTextField;
}

const FIELDS: {
  name: keyof GatedContentFormData;
  label: string;
  type: "text" | "email";
  autoComplete: string;
  // Shares a row with its neighbour on desktop.
  half?: boolean;
}[] = [
  {
    name: "email",
    label: "Email address",
    type: "email",
    autoComplete: "email",
  },
  {
    name: "firstName",
    label: "First name",
    type: "text",
    autoComplete: "given-name",
    half: true,
  },
  {
    name: "lastName",
    label: "Last name",
    type: "text",
    autoComplete: "family-name",
    half: true,
  },
  {
    name: "company",
    label: "Company",
    type: "text",
    autoComplete: "organization",
    half: true,
  },
  {
    name: "jobTitle",
    label: "Job title",
    type: "text",
    autoComplete: "organization-title",
    half: true,
  },
];

// Gated download box for blog posts. Turned on per post in Prismic's
// "Gated Content" tab, where the form name, Act-On form ID and download link
// are filled in. The download link stays on the server (/api/gated-content);
// the lead reaches Act-On through Newfangled (see useGatedContent).
export default function GatedContentForm({
  uid,
  heading,
  description,
  formName,
  actonFormId,
}: GatedContentFormProps) {
  const { state, updateField, setTurnstileToken, submitForm } = useGatedContent(
    uid,
    {
      formName: formName ?? "",
      actonFormId: actonFormId ?? "",
    },
  );
  // Turnstile loads once someone starts filling the form in.
  const [engaged, setEngaged] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await submitForm();
  };

  return (
    <aside className="gated-content">
      <h2 className="f-40">{heading || "Get the free download"}</h2>
      {description && (
        <p className="f-20 gated-content-description">{description}</p>
      )}

      {state.isSuccess ? (
        <div className="gated-content-success">
          <p className="f-20">Thank you! Your download is ready.</p>
          {state.downloadUrl && (
            <a
              className="gated-content-button"
              href={state.downloadUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              Download now
            </a>
          )}
        </div>
      ) : (
        // data-no-track opts this form out of Newfangled's automatic form
        // tracking, which reports a submission after a timeout even if our
        // server rejected it, and again on every retry. The hook reports it
        // to Newfangled itself, once, after the server accepts it.
        <form
          onSubmit={handleSubmit}
          onFocus={() => setEngaged(true)}
          data-no-track
        >
          {FIELDS.map((field) => (
            <input
              key={field.name}
              className={field.half ? "text-box half" : "text-box"}
              type={field.type}
              name={field.name}
              autoComplete={field.autoComplete}
              aria-label={field.label}
              placeholder={field.label}
              value={state.formData[field.name]}
              onChange={(e) => updateField(field.name, e.target.value)}
              required
              disabled={state.isLoading}
            />
          ))}
          {/* The two hidden fields from the client's brief. Nothing reads
              them from the page (the hook passes the same values to
              Newfangled); they're here so the form matches the spec when
              someone inspects it. */}
          {formName && (
            <input type="hidden" name="form_name" value={formName} />
          )}
          {actonFormId && (
            <input type="hidden" name="acton_form_id" value={actonFormId} />
          )}
          {/* Honeypot: off-screen and skipped by keyboard and screen
              readers, so only bots fill it in. */}
          <input
            type="text"
            name="website"
            tabIndex={-1}
            autoComplete="off"
            aria-hidden="true"
            value={state.formData.website}
            onChange={(e) => updateField("website", e.target.value)}
            style={{
              position: "absolute",
              left: "-9999px",
              width: 1,
              height: 1,
            }}
          />
          {engaged && (
            <Turnstile key={state.attempt} onToken={setTurnstileToken} />
          )}
          <input
            type="submit"
            value={state.isLoading ? "Submitting..." : "Get the download"}
            disabled={state.isLoading}
          />
          {state.error && (
            <p className="gated-content-error f-14" role="alert">
              {state.error}
            </p>
          )}
        </form>
      )}
    </aside>
  );
}
