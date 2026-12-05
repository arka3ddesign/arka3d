import { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  ExternalLink,
  Loader2,
  Mail,
  MapPin,
  Phone,
  RefreshCw,
  Send,
} from 'lucide-react';
import { SITE_CONFIG } from '../data/siteConfig';
import { useReveal } from '../hooks/useReveal';
import { trackSiteEvent } from '../lib/analytics';
import { submitConsultationInquiry } from '../services/inquiriesApi';

export interface PrefillInquiry {
  projectType: string;
  budgetRange: string;
  timestamp: number;
}

interface ContactProps {
  prefill: PrefillInquiry | null;
}

interface FormValues {
  name: string;
  phone: string;
  email: string;
  projectType: string;
  budgetRange: string;
  message: string;
}

type FormErrors = Partial<Record<keyof FormValues, string>>;

const INITIAL_VALUES: FormValues = {
  name: '',
  phone: '',
  email: '',
  projectType: '',
  budgetRange: '',
  message: '',
};

const PROJECT_TYPES = [
  'Residential Interior',
  '3D Visualization Only',
  'Modular Kitchen & Wardrobe',
  'Commercial / Office',
  'Retail Boutique',
  'Turnkey Villa / Full Home',
];

const BUDGET_RANGES = [
  'Consultation / 3D Only',
  'Under ₹5 Lakhs',
  '₹5L – ₹12 Lakhs',
  '₹12L – ₹25 Lakhs',
  '₹25 Lakhs+',
];

function validateField(name: keyof FormValues, value: string, allValues?: FormValues): string {
  const trimmed = value.trim();
  switch (name) {
    case 'name':
      if (!trimmed) return 'Please enter your full name.';
      if (trimmed.length < 2) return 'Name must be at least 2 characters.';
      return '';
    case 'phone': {
      const otherEmail = allValues?.email.trim() ?? '';
      if (!trimmed) {
        return otherEmail ? '' : 'Please enter a phone number or email address.';
      }
      const digits = trimmed.replace(/\D/g, '');
      if (digits.length < 10 || digits.length > 15) {
        return 'Please enter a valid 10-digit phone number.';
      }
      return '';
    }
    case 'email': {
      const otherPhone = allValues?.phone.trim() ?? '';
      if (!trimmed) {
        return otherPhone ? '' : 'Please enter an email address or phone number.';
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmed)) {
        return 'Please enter a valid email address.';
      }
      return '';
    }
    case 'projectType':
      if (!trimmed) return 'Please select a project type.';
      return '';
    case 'budgetRange':
      if (!trimmed) return 'Please select an approximate budget range.';
      return '';
    case 'message':
      if (!trimmed) return 'Please share a few details about your space.';
      if (trimmed.length < 10) return 'Please write at least 10 characters.';
      return '';
    default:
      return '';
  }
}

function validateFormValues(values: FormValues): FormErrors {
  const nextErrors: FormErrors = {};
  (Object.keys(values) as (keyof FormValues)[]).forEach((key) => {
    const err = validateField(key, values[key], values);
    if (err) nextErrors[key] = err;
  });
  return nextErrors;
}

export function Contact({ prefill }: ContactProps) {
  const [values, setValues] = useState<FormValues>(INITIAL_VALUES);
  const [botcheck, setBotcheck] = useState('');
  const [errors, setErrors] = useState<FormErrors>({});
  const [touched, setTouched] = useState<Partial<Record<keyof FormValues, boolean>>>({});
  const [submittedData, setSubmittedData] = useState<FormValues | null>(null);
  const [formBannerError, setFormBannerError] = useState('');
  const [submitError, setSubmitError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const submittingRef = useRef(false);
  const nameInputRef = useRef<HTMLInputElement | null>(null);
  const { ref, visible } = useReveal(0.08);

  useEffect(() => {
    if (!prefill) return;
    setSubmittedData(null);
    setFormBannerError('');
    setSubmitError('');
    setValues((prev) => ({
      ...prev,
      projectType: prefill.projectType || prev.projectType,
      budgetRange: prefill.budgetRange || prev.budgetRange,
    }));
    setErrors((prev) => ({
      ...prev,
      projectType: prefill.projectType ? '' : prev.projectType,
      budgetRange: prefill.budgetRange ? '' : prev.budgetRange,
    }));
    const timer = window.setTimeout(() => {
      nameInputRef.current?.focus({ preventScroll: true });
    }, 450);
    return () => window.clearTimeout(timer);
  }, [prefill]);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>,
  ) => {
    const { name, value } = e.target;
    const key = name as keyof FormValues;
    const nextValues = { ...values, [key]: value };
    setValues(nextValues);

    if (touched[key] || ((key === 'phone' || key === 'email') && (touched.phone || touched.email))) {
      setErrors((prev) => {
        const updated = { ...prev };
        if (touched[key]) {
          updated[key] = validateField(key, value, nextValues);
        }
        if (key === 'phone' || key === 'email') {
          if (touched.phone || nextValues.phone.trim()) {
            updated.phone = validateField('phone', nextValues.phone, nextValues);
          } else {
            updated.phone = '';
          }
          if (touched.email || nextValues.email.trim()) {
            updated.email = validateField('email', nextValues.email, nextValues);
          } else {
            updated.email = '';
          }
        }
        return updated;
      });
    }
    if (formBannerError) setFormBannerError('');
    if (submitError) setSubmitError('');
  };

  const handleBlur = (
    e: React.FocusEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>,
  ) => {
    const { name, value } = e.target;
    const key = name as keyof FormValues;
    setTouched((prev) => ({ ...prev, [key]: true }));
    const err = validateField(key, value, values);
    setErrors((prev) => ({ ...prev, [key]: err }));
  };

  const performSubmit = async () => {
    if (submittingRef.current) return;

    const allTouched: Partial<Record<keyof FormValues, boolean>> = {};
    (Object.keys(values) as (keyof FormValues)[]).forEach((key) => {
      allTouched[key] = true;
    });
    const nextErrors = validateFormValues(values);

    setTouched(allTouched);
    setErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) {
      setFormBannerError('Please review the highlighted fields before submitting.');
      setSubmitError('');
      return;
    }

    setFormBannerError('');
    setSubmitError('');
    submittingRef.current = true;
    setIsSubmitting(true);

    const payloadSnapshot = { ...values };
    try {
      const result = await submitConsultationInquiry({
        ...payloadSnapshot,
        botcheck,
      });

      if (!result.blockedAsBot) {
        void trackSiteEvent('contact_submit', payloadSnapshot.projectType || 'Consultation Request');
      }

      setSubmittedData(payloadSnapshot);
      setValues(INITIAL_VALUES);
      setBotcheck('');
      setTouched({});
      setErrors({});
    } catch (err) {
      setSubmitError(
        err instanceof Error
          ? err.message
          : 'Unable to send your consultation request right now. Please check your connection and try again.',
      );
    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    void performSubmit();
  };

  return (
    <section
      id="contact"
      className="border-t border-[#E4DDD0] bg-[#F2ECE1]/60 py-20 sm:py-28 lg:py-32"
    >
      <div
        ref={ref}
        className={`reveal mx-auto max-w-7xl px-4 sm:px-6 lg:px-10 ${visible ? 'is-visible' : ''}`}
      >
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#8D6D3B]">
            Book a Consultation
          </p>
          <h2 className="mt-3 font-serif text-3xl leading-[1.15] font-medium text-[#1F1F1F] sm:text-4xl lg:text-[2.75rem]">
            Let’s visualize your space before you build.
          </h2>
          <p className="mt-3 text-base leading-relaxed text-[#4A4742]">
            Share your floor plan stage, timeline, and design goals. Our Kerala studio team will
            respond within one business day.
          </p>
        </div>

        <div className="mt-12 grid gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Studio Contact Info + Map */}
          <div className="space-y-6 lg:col-span-5">
            <div className="rounded-3xl border border-[#E4DDD0] bg-white p-7 shadow-[0_20px_50px_-34px_rgba(31,31,31,0.16)]">
              <h3 className="font-serif text-2xl font-medium text-[#1F1F1F]">
                Kerala Design Studio
              </h3>
              <p className="mt-1 text-xs uppercase tracking-[0.18em] text-[#8D6D3B]">
                Cherukole, Kerala
              </p>

              <dl className="mt-6 space-y-5 text-sm">
                <div className="flex items-start gap-3.5">
                  <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-[#8D6D3B]" aria-hidden="true" />
                  <div>
                    <dt className="font-semibold text-[#1F1F1F]">Studio Address</dt>
                    <dd className="mt-0.5 leading-relaxed text-[#4A4742]">{SITE_CONFIG.address}</dd>
                  </div>
                </div>

                <div className="flex items-start gap-3.5">
                  <Phone className="mt-0.5 h-5 w-5 shrink-0 text-[#8D6D3B]" aria-hidden="true" />
                  <div>
                    <dt className="font-semibold text-[#1F1F1F]">Phone &amp; WhatsApp</dt>
                    <dd className="mt-0.5">
                      <a
                        href={SITE_CONFIG.phoneHref}
                        className="text-[#4A4742] underline-offset-4 transition-colors hover:text-[#1F1F1F] hover:underline"
                      >
                        {SITE_CONFIG.phoneDisplay}
                      </a>
                    </dd>
                  </div>
                </div>

                <div className="flex items-start gap-3.5">
                  <Mail className="mt-0.5 h-5 w-5 shrink-0 text-[#8D6D3B]" aria-hidden="true" />
                  <div className="min-w-0">
                    <dt className="font-semibold text-[#1F1F1F]">Email</dt>
                    <dd className="mt-0.5 break-words">
                      <a
                        href={`mailto:${SITE_CONFIG.email}`}
                        className="text-[#4A4742] underline-offset-4 transition-colors hover:text-[#1F1F1F] hover:underline"
                      >
                        {SITE_CONFIG.email}
                      </a>
                    </dd>
                  </div>
                </div>
              </dl>
            </div>

            <div className="overflow-hidden rounded-3xl border border-[#E4DDD0] bg-white">
              <iframe
                title="Map showing Cherukole, Kerala"
                src={SITE_CONFIG.mapsEmbedUrl}
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                allowFullScreen
                className="h-64 w-full border-0"
              />
              <div className="flex flex-col justify-between gap-4 p-6 sm:flex-row sm:items-center">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#8D6D3B]">
                    Studio Location
                  </p>
                  <p className="mt-1 font-serif text-lg font-medium text-[#1F1F1F]">
                    Cherukole, Kerala
                  </p>
                </div>
                <a
                  href={SITE_CONFIG.mapsExternalUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex shrink-0 items-center gap-2 rounded-full bg-[#1F1F1F] px-4 py-2.5 text-xs font-semibold uppercase tracking-[0.12em] text-[#FAF7F2] transition-colors hover:bg-[#33312E]"
                >
                  Open in Google Maps
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              </div>
            </div>
          </div>

          {/* Consultation Inquiry Form */}
          <div className="rounded-3xl border border-[#E4DDD0] bg-white p-7 shadow-[0_24px_60px_-34px_rgba(31,31,31,0.18)] sm:p-10 lg:col-span-7">
            {submittedData ? (
              <div role="status" aria-live="polite" className="py-6">
                <div className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-[#8A9A86]/20 text-[#3F4E3C]">
                  <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
                </div>
                <h3 className="mt-5 font-serif text-3xl font-medium text-[#1F1F1F]">
                  Consultation request received.
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-[#4A4742]">
                  Thank you, <span className="font-semibold text-[#1F1F1F]">{submittedData.name}</span>.
                  We have received your inquiry
                  {submittedData.projectType ? (
                    <>
                      {' '}
                      for{' '}
                      <span className="font-semibold text-[#1F1F1F]">
                        {submittedData.projectType}
                      </span>
                    </>
                  ) : null}
                  {submittedData.budgetRange ? ` (${submittedData.budgetRange})` : ''}. Our Kerala
                  studio team will respond within one business day.
                </p>

                <div className="mt-7 flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setSubmittedData(null);
                      setSubmitError('');
                      setFormBannerError('');
                    }}
                    className="cursor-pointer rounded-full border border-[#D9D0C1] px-6 py-3 text-xs font-semibold uppercase tracking-[0.14em] text-[#1F1F1F] transition-colors hover:bg-[#FAF7F2]"
                  >
                    Submit Another Inquiry
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} noValidate className="relative space-y-5">
                {/* Honeypot field to trap automated spam bots */}
                <div aria-hidden="true" className="sr-only">
                  <label htmlFor="contact-botcheck">Leave this field blank</label>
                  <input
                    id="contact-botcheck"
                    name="botcheck"
                    type="text"
                    tabIndex={-1}
                    autoComplete="off"
                    value={botcheck}
                    onChange={(e) => setBotcheck(e.target.value)}
                  />
                </div>

                {(formBannerError || submitError) && (
                  <div
                    role="alert"
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#B94A48]/35 bg-[#FDF3F2] px-4 py-3 text-xs font-medium text-[#8C2D2B]"
                  >
                    <span>{submitError || formBannerError}</span>
                    {submitError && (
                      <button
                        type="button"
                        disabled={isSubmitting}
                        onClick={() => void performSubmit()}
                        className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full border border-[#B94A48]/40 bg-white px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#8C2D2B] transition-colors hover:bg-[#FDF3F2] disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        <RefreshCw className="h-3 w-3" aria-hidden="true" />
                        Retry
                      </button>
                    )}
                  </div>
                )}

                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="contact-name"
                      className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#4A4742]"
                    >
                      Full Name <span className="text-[#8D6D3B]">*</span>
                    </label>
                    <input
                      ref={nameInputRef}
                      id="contact-name"
                      name="name"
                      type="text"
                      autoComplete="name"
                      value={values.name}
                      onChange={handleChange}
                      onBlur={handleBlur}
                      aria-invalid={Boolean(errors.name)}
                      aria-describedby={errors.name ? 'contact-name-error' : undefined}
                      placeholder="e.g. Karthik Menon"
                      className={`mt-2 w-full rounded-xl border bg-[#FAF7F2]/60 px-4 py-3 text-sm text-[#1F1F1F] placeholder:text-[#8E8980] transition-colors ${
                        errors.name
                          ? 'border-[#B94A48] focus:border-[#B94A48]'
                          : 'border-[#D9D0C1] focus:border-[#1F1F1F]'
                      }`}
                    />
                    {errors.name && (
                      <p id="contact-name-error" className="mt-1.5 text-xs text-[#9E3331]">
                        {errors.name}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="contact-phone"
                      className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#4A4742]"
                    >
                      Phone / WhatsApp <span className="text-[#8D6D3B]">*</span>
                    </label>
                    <input
                      id="contact-phone"
                      name="phone"
                      type="tel"
                      autoComplete="tel"
                      value={values.phone}
                      onChange={handleChange}
                      onBlur={handleBlur}
                      aria-invalid={Boolean(errors.phone)}
                      aria-describedby={errors.phone ? 'contact-phone-error' : undefined}
                      placeholder="+91 7025313189"
                      className={`mt-2 w-full rounded-xl border bg-[#FAF7F2]/60 px-4 py-3 text-sm text-[#1F1F1F] placeholder:text-[#8E8980] transition-colors ${
                        errors.phone
                          ? 'border-[#B94A48] focus:border-[#B94A48]'
                          : 'border-[#D9D0C1] focus:border-[#1F1F1F]'
                      }`}
                    />
                    {errors.phone && (
                      <p id="contact-phone-error" className="mt-1.5 text-xs text-[#9E3331]">
                        {errors.phone}
                      </p>
                    )}
                  </div>
                </div>

                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="contact-email"
                      className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#4A4742]"
                    >
                      Email Address <span className="text-[#8D6D3B]">*</span>
                    </label>
                    <input
                      id="contact-email"
                      name="email"
                      type="email"
                      autoComplete="email"
                      value={values.email}
                      onChange={handleChange}
                      onBlur={handleBlur}
                      aria-invalid={Boolean(errors.email)}
                      aria-describedby={errors.email ? 'contact-email-error' : undefined}
                      placeholder="you@example.com"
                      className={`mt-2 w-full rounded-xl border bg-[#FAF7F2]/60 px-4 py-3 text-sm text-[#1F1F1F] placeholder:text-[#8E8980] transition-colors ${
                        errors.email
                          ? 'border-[#B94A48] focus:border-[#B94A48]'
                          : 'border-[#D9D0C1] focus:border-[#1F1F1F]'
                      }`}
                    />
                    {errors.email && (
                      <p id="contact-email-error" className="mt-1.5 text-xs text-[#9E3331]">
                        {errors.email}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="contact-project-type"
                      className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#4A4742]"
                    >
                      Project Type <span className="text-[#8D6D3B]">*</span>
                    </label>
                    <select
                      id="contact-project-type"
                      name="projectType"
                      value={values.projectType}
                      onChange={handleChange}
                      onBlur={handleBlur}
                      aria-invalid={Boolean(errors.projectType)}
                      aria-describedby={
                        errors.projectType ? 'contact-project-type-error' : undefined
                      }
                      className={`mt-2 w-full rounded-xl border bg-[#FAF7F2]/60 px-4 py-3 text-sm text-[#1F1F1F] transition-colors ${
                        errors.projectType
                          ? 'border-[#B94A48] focus:border-[#B94A48]'
                          : 'border-[#D9D0C1] focus:border-[#1F1F1F]'
                      }`}
                    >
                      <option value="">Select project type</option>
                      {PROJECT_TYPES.map((type) => (
                        <option key={type} value={type}>
                          {type}
                        </option>
                      ))}
                    </select>
                    {errors.projectType && (
                      <p id="contact-project-type-error" className="mt-1.5 text-xs text-[#9E3331]">
                        {errors.projectType}
                      </p>
                    )}
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="contact-budget"
                    className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#4A4742]"
                  >
                    Budget Range <span className="text-[#8D6D3B]">*</span>
                  </label>
                  <select
                    id="contact-budget"
                    name="budgetRange"
                    value={values.budgetRange}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    aria-invalid={Boolean(errors.budgetRange)}
                    aria-describedby={errors.budgetRange ? 'contact-budget-error' : undefined}
                    className={`mt-2 w-full rounded-xl border bg-[#FAF7F2]/60 px-4 py-3 text-sm text-[#1F1F1F] transition-colors ${
                      errors.budgetRange
                        ? 'border-[#B94A48] focus:border-[#B94A48]'
                        : 'border-[#D9D0C1] focus:border-[#1F1F1F]'
                    }`}
                  >
                    <option value="">Select approximate budget</option>
                    {BUDGET_RANGES.map((range) => (
                      <option key={range} value={range}>
                        {range}
                      </option>
                    ))}
                  </select>
                  {errors.budgetRange && (
                    <p id="contact-budget-error" className="mt-1.5 text-xs text-[#9E3331]">
                      {errors.budgetRange}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="contact-message"
                    className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#4A4742]"
                  >
                    Project Brief &amp; Location <span className="text-[#8D6D3B]">*</span>
                  </label>
                  <textarea
                    id="contact-message"
                    name="message"
                    rows={4}
                    value={values.message}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    aria-invalid={Boolean(errors.message)}
                    aria-describedby={errors.message ? 'contact-message-error' : undefined}
                    placeholder="Tell us your city in Kerala, approximate sq.ft, rooms or commercial scope, and target handover timeline..."
                    className={`mt-2 w-full resize-y rounded-xl border bg-[#FAF7F2]/60 px-4 py-3 text-sm text-[#1F1F1F] placeholder:text-[#8E8980] transition-colors ${
                      errors.message
                        ? 'border-[#B94A48] focus:border-[#B94A48]'
                        : 'border-[#D9D0C1] focus:border-[#1F1F1F]'
                    }`}
                  />
                  {errors.message && (
                    <p id="contact-message-error" className="mt-1.5 text-xs text-[#9E3331]">
                      {errors.message}
                    </p>
                  )}
                </div>

                <div className="pt-2">
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    aria-busy={isSubmitting}
                    className="inline-flex w-full cursor-pointer items-center justify-center gap-2.5 rounded-full bg-[#1F1F1F] px-7 py-4 text-xs font-semibold uppercase tracking-[0.16em] text-[#FAF7F2] transition-colors hover:bg-[#33312E] disabled:cursor-not-allowed disabled:opacity-65 sm:w-auto"
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                        Sending Request...
                      </>
                    ) : (
                      <>
                        Request Free Consultation
                        <Send className="h-4 w-4" aria-hidden="true" />
                      </>
                    )}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
