'use client';

import { useId, useState } from 'react';
import type { FormEvent, JSX } from 'react';
import {
  AlertCircle,
  ArrowUpRight,
  Building2,
  CheckCircle2,
  Github,
  MapPin,
  Phone,
  RotateCcw,
  Send,
} from 'lucide-react';

const ORGANIZATION_TYPES = [
  'District Health / Government',
  'Hospital / Trauma Network',
  'NGO / ASHA Program',
  'Research / University',
  'Developer / Contributor',
] as const;

type OrganizationType = (typeof ORGANIZATION_TYPES)[number];

interface PilotFormValues {
  name: string;
  contact: string;
  organizationType: OrganizationType;
  city: string;
}

interface PilotDraftRecord extends PilotFormValues {
  referenceId: string;
  submittedAt: string;
}

type FieldErrors = Partial<Record<keyof PilotFormValues, string>>;

const INITIAL_VALUES: PilotFormValues = {
  name: '',
  contact: '',
  organizationType: ORGANIZATION_TYPES[0],
  city: '',
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_PATTERN = /^\+?[\d\s\-()]{7,18}$/;

function validatePilotForm(values: PilotFormValues): FieldErrors {
  const errors: FieldErrors = {};
  const trimmedName = values.name.trim();
  const trimmedContact = values.contact.trim();

  if (trimmedName.length < 2) {
    errors.name = 'Please enter your full name (at least 2 characters).';
  }

  if (!trimmedContact) {
    errors.contact = 'Enter a work email address or phone number.';
  } else {
    const digitsOnly = trimmedContact.replace(/\D/g, '');
    const isValidEmail = EMAIL_PATTERN.test(trimmedContact);
    const isValidPhone = PHONE_PATTERN.test(trimmedContact) && digitsOnly.length >= 7 && digitsOnly.length <= 15;
    if (!isValidEmail && !isValidPhone) {
      errors.contact = 'Enter a valid email (name@org.in) or 10-digit phone number.';
    }
  }

  if (!ORGANIZATION_TYPES.includes(values.organizationType)) {
    errors.organizationType = 'Select a valid organization type.';
  }

  return errors;
}

export function EarlyAccessCTA(): JSX.Element {
  const formId = useId();
  const [values, setValues] = useState<PilotFormValues>(INITIAL_VALUES);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [submittedRecord, setSubmittedRecord] = useState<PilotDraftRecord | null>(null);
  const [hasAttemptedSubmit, setHasAttemptedSubmit] = useState(false);

  const nameId = `${formId}-name`;
  const contactId = `${formId}-contact`;
  const orgId = `${formId}-org`;
  const cityId = `${formId}-city`;

  const updateField = <K extends keyof PilotFormValues>(field: K, value: PilotFormValues[K]) => {
    const next = { ...values, [field]: value };
    setValues(next);
    if (hasAttemptedSubmit) {
      setErrors(validatePilotForm(next));
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setHasAttemptedSubmit(true);

    const validationErrors = validatePilotForm(values);
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) {
      return;
    }

    try {
      const response = await fetch('/api/pilot', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: values.name.trim(),
          contact: values.contact.trim(),
          organizationType: values.organizationType,
          region: values.city.trim(),
        }),
      });
      if (!response.ok) {
        const errPayload = (await response.json().catch(() => null)) as { error?: string } | null;
        setErrors({ contact: errPayload?.error ?? `Server returned HTTP ${response.status}` });
        return;
      }
      const data = (await response.json()) as {
        referenceId: string;
        summary: { receivedAt: string };
      };
      setSubmittedRecord({
        name: values.name.trim(),
        contact: values.contact.trim(),
        organizationType: values.organizationType,
        city: values.city.trim(),
        referenceId: data.referenceId,
        submittedAt: new Date(data.summary.receivedAt).toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
        }),
      });
    } catch {
      setErrors({ contact: 'Network error reaching /api/pilot. Please retry.' });
    }
  };

  const handleReset = () => {
    setValues(INITIAL_VALUES);
    setErrors({});
    setHasAttemptedSubmit(false);
    setSubmittedRecord(null);
  };

  return (
    <section
      id="get-started"
      aria-labelledby="get-started-heading"
      className="relative overflow-hidden bg-[var(--cmd-bg)] py-16 text-[var(--cmd-ink)] sm:py-20 lg:py-24"
    >
      <div aria-hidden="true" className="cmd-grid-bg pointer-events-none absolute inset-0 opacity-45" />

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-6 lg:pt-2">
            <p className="inline-flex items-center gap-2 rounded-full border border-[var(--cmd-border)] bg-[var(--cmd-surface)] px-3.5 py-1.5 font-mono-num text-xs font-medium tracking-[0.12em] text-[#5eead4] uppercase">
              <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-[var(--brand-emerald)]" />
              Pilot Partnerships · 2026
            </p>

            <h2
              id="get-started-heading"
              className="mt-5 font-display text-3xl font-bold tracking-tight text-white sm:text-4xl lg:text-[2.65rem] lg:leading-[1.1]"
            >
              Ready to Pilot Voice-First Healthcare?
            </h2>

            <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-[var(--cmd-ink-muted)] sm:text-base">
              We partner with state health departments, hospital trauma networks, NGOs, and ASHA
              worker programs to deploy multilingual triage, WhatsApp rural access, and explainable
              emergency routing grounded in sovereign Indian data.
            </p>

            <ul className="mt-7 grid grid-cols-1 gap-3 text-[14px] text-[#cfe3e6] sm:grid-cols-2">
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#34d399]" aria-hidden="true" />
                <span>22+ scheduled Indian languages</span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#34d399]" aria-hidden="true" />
                <span>AIKosh & CGHS hospital layer</span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#34d399]" aria-hidden="true" />
                <span>Zero-install WhatsApp channel</span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#34d399]" aria-hidden="true" />
                <span>DPDPA 2023 privacy-by-design</span>
              </li>
            </ul>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              <a
                href="https://github.com/meet0x/Pulses.life"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-[var(--r-xs)] border border-[var(--cmd-border)] bg-[var(--cmd-surface)] px-5 text-[14px] font-semibold text-white transition-colors duration-150 hover:border-[#5eead4] hover:bg-[var(--cmd-elevated)]"
              >
                <Github className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Explore Source Code</span>
                <ArrowUpRight className="h-4 w-4 shrink-0 opacity-75" aria-hidden="true" />
              </a>

              <a
                href="tel:108"
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-[var(--r-xs)] border border-[#dc2626]/45 bg-[#dc2626]/15 px-5 text-[14px] font-semibold text-[#fecaca] transition-colors duration-150 hover:bg-[#dc2626]/25"
              >
                <Phone className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Medical Emergency? Call 108</span>
              </a>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="rounded-[var(--r-md)] border border-[var(--cmd-border)] bg-[var(--cmd-surface)] p-5 sm:p-7">
              {submittedRecord ? (
                <div role="status" aria-live="polite" className="space-y-5">
                  <div className="flex items-start gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--brand-emerald)]/20 text-[#34d399]">
                      <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
                    </div>
                    <div>
                      <p className="font-mono-num text-xs font-semibold tracking-[0.12em] text-[#34d399] uppercase">
                        Draft Captured · {submittedRecord.referenceId}
                      </p>
                      <h3 className="mt-1 font-display text-xl font-semibold text-white">
                        Pilot Request Ready
                      </h3>
                      <p className="mt-1 text-[13px] leading-relaxed text-[var(--cmd-ink-muted)]">
                        Thank you, {submittedRecord.name}. Your pilot brief has been recorded in
                        this browser session at {submittedRecord.submittedAt}.
                      </p>
                    </div>
                  </div>

                  <dl className="divide-y divide-[var(--cmd-border)] rounded-[var(--r-sm)] border border-[var(--cmd-border)] bg-[var(--cmd-bg)]/70 px-4 text-[13px]">
                    <div className="flex flex-col gap-0.5 py-3 sm:flex-row sm:justify-between sm:gap-4">
                      <dt className="text-[var(--cmd-ink-muted)]">Organization Type</dt>
                      <dd className="font-medium text-white">{submittedRecord.organizationType}</dd>
                    </div>
                    <div className="flex flex-col gap-0.5 py-3 sm:flex-row sm:justify-between sm:gap-4">
                      <dt className="text-[var(--cmd-ink-muted)]">Contact</dt>
                      <dd className="font-mono-num font-medium break-all text-white">
                        {submittedRecord.contact}
                      </dd>
                    </div>
                    {submittedRecord.city && (
                      <div className="flex flex-col gap-0.5 py-3 sm:flex-row sm:justify-between sm:gap-4">
                        <dt className="text-[var(--cmd-ink-muted)]">City / Region</dt>
                        <dd className="font-medium text-white">{submittedRecord.city}</dd>
                      </div>
                    )}
                  </dl>

                  <p className="rounded-[var(--r-xs)] border border-[#0d9488]/35 bg-[#0d9488]/10 px-3.5 py-2.5 text-[12px] leading-relaxed text-[#99f6e4]">
                    Preview mode: request captured locally in this browser session — live submission
                    activates upon deployment.
                  </p>

                  <button
                    type="button"
                    onClick={handleReset}
                    className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-[var(--r-xs)] border border-[var(--cmd-border)] bg-[var(--cmd-elevated)] px-4 text-[14px] font-semibold text-white transition-colors duration-150 hover:border-[#5eead4] hover:bg-[#193645]"
                  >
                    <RotateCcw className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>Submit Another Request</span>
                  </button>
                </div>
              ) : (
                <form noValidate onSubmit={handleSubmit} className="space-y-4">
                  <div className="border-b border-[var(--cmd-border)] pb-4">
                    <h3 className="font-display text-xl font-semibold text-white">
                      Request a Pilot Walkthrough
                    </h3>
                    <p className="mt-1 text-[13px] text-[var(--cmd-ink-muted)]">
                      Preview mode: request captured locally in this browser session — live
                      submission activates upon deployment.
                    </p>
                  </div>

                  <div>
                    <label
                      htmlFor={nameId}
                      className="block text-[13px] font-medium text-[#dcebed]"
                    >
                      Full Name <span className="text-[#fca5a5]">*</span>
                    </label>
                    <input
                      id={nameId}
                      name="name"
                      type="text"
                      autoComplete="name"
                      required
                      value={values.name}
                      onChange={(e) => updateField('name', e.target.value)}
                      placeholder="Dr. Ananya Kulkarni"
                      aria-invalid={Boolean(errors.name)}
                      aria-describedby={errors.name ? `${nameId}-error` : undefined}
                      className={`mt-1.5 min-h-[44px] w-full rounded-[var(--r-xs)] border bg-[var(--cmd-bg)] px-3.5 text-[14px] text-white placeholder:text-[#6f8d96] transition-colors focus:border-[#2dd4bf] focus:outline-none ${
                        errors.name ? 'border-[#f87171]' : 'border-[var(--cmd-border)]'
                      }`}
                    />
                    {errors.name && (
                      <p
                        id={`${nameId}-error`}
                        role="alert"
                        className="mt-1.5 flex items-center gap-1.5 text-[12px] text-[#fca5a5]"
                      >
                        <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>{errors.name}</span>
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor={contactId}
                      className="block text-[13px] font-medium text-[#dcebed]"
                    >
                      Work Email or Phone <span className="text-[#fca5a5]">*</span>
                    </label>
                    <input
                      id={contactId}
                      name="contact"
                      type="text"
                      autoComplete="email"
                      required
                      value={values.contact}
                      onChange={(e) => updateField('contact', e.target.value)}
                      placeholder="ananya@districthealth.gov.in or +91 98200 00000"
                      aria-invalid={Boolean(errors.contact)}
                      aria-describedby={errors.contact ? `${contactId}-error` : undefined}
                      className={`mt-1.5 min-h-[44px] w-full rounded-[var(--r-xs)] border bg-[var(--cmd-bg)] px-3.5 text-[14px] text-white placeholder:text-[#6f8d96] transition-colors focus:border-[#2dd4bf] focus:outline-none ${
                        errors.contact ? 'border-[#f87171]' : 'border-[var(--cmd-border)]'
                      }`}
                    />
                    {errors.contact && (
                      <p
                        id={`${contactId}-error`}
                        role="alert"
                        className="mt-1.5 flex items-center gap-1.5 text-[12px] text-[#fca5a5]"
                      >
                        <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>{errors.contact}</span>
                      </p>
                    )}
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor={orgId}
                        className="flex items-center gap-1.5 text-[13px] font-medium text-[#dcebed]"
                      >
                        <Building2 className="h-3.5 w-3.5 text-[#5eead4]" aria-hidden="true" />
                        <span>Organization Type</span>
                      </label>
                      <select
                        id={orgId}
                        name="organizationType"
                        value={values.organizationType}
                        onChange={(e) =>
                          updateField('organizationType', e.target.value as OrganizationType)
                        }
                        aria-invalid={Boolean(errors.organizationType)}
                        className="mt-1.5 min-h-[44px] w-full rounded-[var(--r-xs)] border border-[var(--cmd-border)] bg-[var(--cmd-bg)] px-3 text-[14px] text-white transition-colors focus:border-[#2dd4bf] focus:outline-none"
                      >
                        {ORGANIZATION_TYPES.map((type) => (
                          <option key={type} value={type} className="bg-[#08131a] text-white">
                            {type}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor={cityId}
                        className="flex items-center gap-1.5 text-[13px] font-medium text-[#dcebed]"
                      >
                        <MapPin className="h-3.5 w-3.5 text-[#5eead4]" aria-hidden="true" />
                        <span>City / Region</span>
                        <span className="text-xs font-normal text-[var(--cmd-ink-muted)]">
                          (optional)
                        </span>
                      </label>
                      <input
                        id={cityId}
                        name="city"
                        type="text"
                        value={values.city}
                        onChange={(e) => updateField('city', e.target.value)}
                        placeholder="Pune, Maharashtra"
                        className="mt-1.5 min-h-[44px] w-full rounded-[var(--r-xs)] border border-[var(--cmd-border)] bg-[var(--cmd-bg)] px-3.5 text-[14px] text-white placeholder:text-[#6f8d96] transition-colors focus:border-[#2dd4bf] focus:outline-none"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="brand-gradient-bg mt-2 inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-[var(--r-xs)] px-5 text-[14px] font-semibold text-white transition-opacity duration-150 hover:opacity-95 focus-visible:outline-[#5eead4]"
                  >
                    <Send className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>Request Pilot Access</span>
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
