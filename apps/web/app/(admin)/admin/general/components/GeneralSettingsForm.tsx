"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { GeneralSettings } from "../types";
import {
  DATE_FORMAT_OPTIONS,
  TIME_FORMAT_OPTIONS,
  TIMEZONE_OPTIONS,
  LANGUAGE_OPTIONS,
  WEEK_START_OPTIONS,
} from "../types";
import {
  DEFAULT_ALT_INTRO_MIN_WORDS,
  MAX_ALLOWED_ALT_INTRO_MIN_WORDS,
  MIN_ALLOWED_ALT_INTRO_MIN_WORDS,
} from "@/lib/admin/geo-category-alt-intro";
import { saveGeneralSettings } from "../actions";
import MediaLibraryPicker from "@/components/admin/page-builder/MediaLibraryPicker";

export default function GeneralSettingsForm({ settings }: { settings: GeneralSettings }) {
  const router = useRouter();
  const [form, setForm] = useState(settings);
  const [saving, setSaving] = useState(false);
  const [uploadingIcon, setUploadingIcon] = useState(false);
  const [message, setMessage] = useState<{ type: "ok" | "error"; text: string } | null>(null);

  const set = <K extends keyof GeneralSettings>(key: K, value: GeneralSettings[K]) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  async function handleIconUpload(file: File) {
    setUploadingIcon(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/uploads", { method: "POST", body: fd });
      const json = (await res.json().catch(() => ({}))) as { url?: string; error?: string };
      if (!res.ok || !json.url) throw new Error(json.error ?? "Upload failed.");
      set("siteIconUrl", json.url);
    } catch (e) {
      setMessage({ type: "error", text: e instanceof Error ? e.message : "Upload failed." });
    } finally {
      setUploadingIcon(false);
    }
  }

  async function handleSave() {
    setSaving(true);
    setMessage(null);
    const fd = new FormData();
    fd.set("siteTitle", form.siteTitle);
    fd.set("tagline", form.tagline);
    fd.set("siteIconUrl", form.siteIconUrl);
    fd.set("siteLogoUrl", form.siteLogoUrl);
    fd.set("siteUrl", form.siteUrl);
    fd.set("adminEmail", form.adminEmail);
    fd.set("membership", form.membership ? "on" : "off");
    fd.set("defaultRole", form.defaultRole);
    fd.set("language", form.language);
    fd.set("timezone", form.timezone);
    fd.set("dateFormat", form.dateFormat);
    fd.set("customDateFormat", form.customDateFormat);
    fd.set("timeFormat", form.timeFormat);
    fd.set("customTimeFormat", form.customTimeFormat);
    fd.set("weekStartsOn", form.weekStartsOn);
    fd.set("shippingEnabled", form.shippingEnabled ? "on" : "off");
    fd.set("shippingFlatRate", String(form.shippingFlatRate));
    fd.set("shippingFreeOver", form.shippingFreeOver === null ? "" : String(form.shippingFreeOver));
    fd.set("pricesIncludeTax", form.pricesIncludeTax ? "on" : "off");
    fd.set("recaptchaEnabled", form.recaptchaEnabled ? "on" : "off");
    fd.set("recaptchaSiteKey", form.recaptchaSiteKey);
    fd.set("recaptchaSecretKey", form.recaptchaSecretKey);
    fd.set("recaptchaMinScore", String(form.recaptchaMinScore));
    fd.set("altIntroMinWords", String(form.altIntroMinWords));

    const result = await saveGeneralSettings(fd);
    setSaving(false);
    if (result.ok) {
      setMessage({ type: "ok", text: "Settings saved." });
      router.refresh();
    } else {
      setMessage({ type: "error", text: result.error });
    }
  }

  const labelCls = "block text-sm font-medium text-zinc-700";
  const inputCls =
    "mt-1 block w-full max-w-md rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 shadow-sm focus:border-zinc-500 focus:outline-none focus:ring-1 focus:ring-zinc-500";
  const selectCls =
    "mt-1 block w-full max-w-md rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 shadow-sm focus:border-zinc-500 focus:outline-none focus:ring-1 focus:ring-zinc-500";
  const hintCls = "mt-1 text-xs text-zinc-400";

  return (
    <div className="space-y-0">
      {/* ── Site Identity ─────────────────────────────────────────── */}
      <div className="rounded-t-lg border border-zinc-200 bg-white px-6 py-5">
        <h2 className="mb-4 text-base font-semibold text-zinc-900">Site Identity</h2>
        <div className="space-y-4">
          <div>
            <label className={labelCls}>Site Title</label>
            <input
              type="text"
              className={inputCls}
              value={form.siteTitle}
              onChange={(e) => set("siteTitle", e.target.value)}
            />
          </div>
          <div>
            <label className={labelCls}>Tagline</label>
            <input
              type="text"
              className={inputCls}
              value={form.tagline}
              onChange={(e) => set("tagline", e.target.value)}
            />
            <p className={hintCls}>
              In a few words, explain what this site is about. Example: &quot;Just another directory site.&quot;
            </p>
          </div>
          <div>
            <label className={labelCls}>Site Icon</label>
            <p className={hintCls}>
              The Site Icon is what you see in browser tabs, bookmark bars, and within mobile apps.
              It should be square and at least 512 by 512 pixels.
            </p>
            {form.siteIconUrl ? (
              <div className="mt-2 flex items-center gap-3">
                <img
                  src={form.siteIconUrl}
                  alt="Site icon preview"
                  className="h-16 w-16 rounded border border-zinc-200 object-cover"
                />
                <div className="flex flex-col gap-1">
                  <label className="cursor-pointer rounded-md border border-zinc-300 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50">
                    Change Site Icon
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
                      className="hidden"
                      disabled={uploadingIcon}
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) void handleIconUpload(file);
                      }}
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() => set("siteIconUrl", "")}
                    className="rounded-md border border-red-200 bg-white px-3 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50"
                  >
                    Remove Site Icon
                  </button>
                </div>
              </div>
            ) : (
              <label className="mt-2 flex cursor-pointer flex-col items-center rounded-lg border-2 border-dashed border-zinc-300 px-6 py-6 text-center hover:border-zinc-400 hover:bg-zinc-50">
                {uploadingIcon ? (
                  <p className="text-xs text-zinc-500">Uploading...</p>
                ) : (
                  <>
                    <svg
                      className="mb-2 h-8 w-8 text-zinc-400"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      strokeWidth={1.5}
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5"
                      />
                    </svg>
                    <span className="text-xs font-medium text-zinc-600">
                      Click to upload a site icon
                    </span>
                    <span className="text-[10px] text-zinc-400">JPG, PNG, WebP (square, 512x512+)</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
                      className="hidden"
                      disabled={uploadingIcon}
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) void handleIconUpload(file);
                      }}
                    />
                  </>
                )}
              </label>
            )}
            <div className="mt-4 max-w-md">
              <MediaLibraryPicker
                label="Site Logo"
                value={form.siteLogoUrl}
                onChange={(url) => set("siteLogoUrl", url)}
              />
              <p className={hintCls}>
                The Site Logo is used site-wide in the header and content builder blocks.
                It should be rectangular and at least 200x100 pixels.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* ── General ───────────────────────────────────────────────── */}
      <div className="border-x border-b border-zinc-200 bg-white px-6 py-5">
        <h2 className="mb-4 text-base font-semibold text-zinc-900">General</h2>
        <div className="space-y-4">
          <div>
            <label className={labelCls}>Site Address (URL)</label>
            <input
              type="url"
              className={inputCls}
              value={form.siteUrl}
              onChange={(e) => set("siteUrl", e.target.value)}
            />
            <p className={hintCls}>
              Enter the same address here unless you want your site home page to be different from
              your installation directory.
            </p>
          </div>
          <div>
            <label className={labelCls}>Administration Email Address</label>
            <input
              type="email"
              className={inputCls}
              value={form.adminEmail}
              onChange={(e) => set("adminEmail", e.target.value)}
            />
            <p className={hintCls}>
              This address is used for admin purposes. If you change this, an email will be sent to
              your new address to confirm it. The new address will not become active until confirmed.
            </p>
          </div>
        </div>
      </div>

      {/* ── GeoCategory Content ───────────────────────────────────── */}
      <div className="border-x border-b border-zinc-200 bg-white px-6 py-5">
        <h2 className="mb-4 text-base font-semibold text-zinc-900">GeoCategory Content</h2>
        <div>
          <label className={labelCls} htmlFor="altIntroMinWords">
            Alternate Intro Minimum Words
          </label>
          <input
            id="altIntroMinWords"
            type="number"
            min={MIN_ALLOWED_ALT_INTRO_MIN_WORDS}
            max={MAX_ALLOWED_ALT_INTRO_MIN_WORDS}
            step="10"
            className={inputCls}
            value={form.altIntroMinWords}
            onChange={(e) =>
              set(
                "altIntroMinWords",
                e.target.value === "" ? DEFAULT_ALT_INTRO_MIN_WORDS : Number(e.target.value),
              )
            }
          />
          <p className={hintCls}>
            Minimum enforced when generating and saving GeoCategory state/area and per-city alternate
            intros. Default: 600 words.
          </p>
        </div>
      </div>

      {/* ── Membership ────────────────────────────────────────────── */}
      <div className="border-x border-b border-zinc-200 bg-white px-6 py-5">
        <h2 className="mb-4 text-base font-semibold text-zinc-900">Membership</h2>
        <div className="space-y-4">
          <label className="flex items-center gap-3">
            <input
              type="checkbox"
              checked={form.membership}
              onChange={(e) => set("membership", e.target.checked)}
              className="h-4 w-4 rounded border-zinc-300 text-zinc-900 focus:ring-zinc-500"
            />
            <span className="text-sm text-zinc-700">Anyone can register</span>
          </label>
          <div>
            <label className={labelCls}>New User Default Role</label>
            <select
              className={selectCls}
              value={form.defaultRole}
              onChange={(e) => set("defaultRole", e.target.value)}
            >
              <option value="EDITOR">Editor</option>
              <option value="MARKETING">Marketing</option>
              <option value="REVIEWER">Reviewer</option>
              <option value="SALES_REP">Sales Rep</option>
              <option value="ADMIN">Administrator</option>
            </select>
          </div>
        </div>
      </div>

      {/* ── Localization ──────────────────────────────────────────── */}
      <div className="border-x border-b border-zinc-200 bg-white px-6 py-5">
        <h2 className="mb-4 text-base font-semibold text-zinc-900">Localization</h2>
        <div className="space-y-4">
          <div>
            <label className={labelCls}>Site Language</label>
            <select
              className={selectCls}
              value={form.language}
              onChange={(e) => set("language", e.target.value)}
            >
              {LANGUAGE_OPTIONS.map((l) => (
                <option key={l.value} value={l.value}>
                  {l.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelCls}>Timezone</label>
            <select
              className={selectCls}
              value={form.timezone}
              onChange={(e) => set("timezone", e.target.value)}
            >
              {TIMEZONE_OPTIONS.map((tz) => (
                <option key={tz} value={tz}>
                  {tz}
                </option>
              ))}
            </select>
            <p className={hintCls}>
              Choose either a city in the same timezone as you or a UTC (Coordinated Universal Time)
              time offset.
            </p>
          </div>
        </div>
      </div>

      {/* ── Date Format ───────────────────────────────────────────── */}
      <div className="border-x border-b border-zinc-200 bg-white px-6 py-5">
        <h2 className="mb-4 text-base font-semibold text-zinc-900">Date Format</h2>
        <div className="space-y-2">
          {DATE_FORMAT_OPTIONS.map((opt) => (
            <label key={opt.value} className="flex items-center gap-3">
              <input
                type="radio"
                name="dateFormat"
                value={opt.value}
                checked={form.dateFormat === opt.value && !form.customDateFormat}
                onChange={() => {
                  set("dateFormat", opt.value);
                  set("customDateFormat", "");
                }}
                className="h-4 w-4 border-zinc-300 text-zinc-900 focus:ring-zinc-500"
              />
              <span className="text-sm text-zinc-700">{opt.label}</span>
              <code className="rounded bg-zinc-100 px-1.5 py-0.5 text-xs text-zinc-500">
                {opt.value}
              </code>
            </label>
          ))}
          <label className="flex items-center gap-3">
            <input
              type="radio"
              name="dateFormat"
              value="custom"
              checked={!!form.customDateFormat}
              onChange={() => set("dateFormat", "")}
              className="h-4 w-4 border-zinc-300 text-zinc-900 focus:ring-zinc-500"
            />
            <span className="text-sm text-zinc-700">Custom:</span>
            <input
              type="text"
              className="w-32 rounded-md border border-zinc-300 px-2 py-1 text-sm text-zinc-900 focus:border-zinc-500 focus:outline-none focus:ring-1 focus:ring-zinc-500"
              value={form.customDateFormat}
              onChange={(e) => set("customDateFormat", e.target.value)}
              placeholder="F j, Y"
            />
          </label>
        </div>
      </div>

      {/* ── Time Format ───────────────────────────────────────────── */}
      <div className="border-x border-b border-zinc-200 bg-white px-6 py-5">
        <h2 className="mb-4 text-base font-semibold text-zinc-900">Time Format</h2>
        <div className="space-y-2">
          {TIME_FORMAT_OPTIONS.map((opt) => (
            <label key={opt.value} className="flex items-center gap-3">
              <input
                type="radio"
                name="timeFormat"
                value={opt.value}
                checked={form.timeFormat === opt.value && !form.customTimeFormat}
                onChange={() => {
                  set("timeFormat", opt.value);
                  set("customTimeFormat", "");
                }}
                className="h-4 w-4 border-zinc-300 text-zinc-900 focus:ring-zinc-500"
              />
              <span className="text-sm text-zinc-700">{opt.label}</span>
              <code className="rounded bg-zinc-100 px-1.5 py-0.5 text-xs text-zinc-500">
                {opt.value}
              </code>
            </label>
          ))}
          <label className="flex items-center gap-3">
            <input
              type="radio"
              name="timeFormat"
              value="custom"
              checked={!!form.customTimeFormat}
              onChange={() => set("timeFormat", "")}
              className="h-4 w-4 border-zinc-300 text-zinc-900 focus:ring-zinc-500"
            />
            <span className="text-sm text-zinc-700">Custom:</span>
            <input
              type="text"
              className="w-32 rounded-md border border-zinc-300 px-2 py-1 text-sm text-zinc-900 focus:border-zinc-500 focus:outline-none focus:ring-1 focus:ring-zinc-500"
              value={form.customTimeFormat}
              onChange={(e) => set("customTimeFormat", e.target.value)}
              placeholder="g:i a"
            />
          </label>
        </div>
      </div>

      {/* ── Week Starts On ────────────────────────────────────────── */}
      <div className="rounded-lg border-x border-t border-zinc-200 bg-white px-6 py-5">
        <h2 className="mb-4 text-base font-semibold text-zinc-900">Week Starts On</h2>
        <select
          className={selectCls}
          value={form.weekStartsOn}
          onChange={(e) => set("weekStartsOn", e.target.value)}
        >
          {WEEK_START_OPTIONS.map((day) => (
            <option key={day} value={day}>
              {day}
            </option>
          ))}
        </select>
      </div>

      {/* ── Shipping & Tax ─────────────────────────────────────────── */}
      <div className="border-x border-b border-zinc-200 bg-white px-6 py-5">
        <h2 className="mb-1 text-base font-semibold text-zinc-900">Shipping &amp; Tax</h2>
        <p className="mb-4 text-sm text-zinc-500">
          Flat-rate shipping shown in the cart and applied at checkout. Coupons with free
          shipping and orders over the threshold ship free.
        </p>
        <label className="flex items-center gap-2 text-sm text-zinc-700">
          <input
            type="checkbox"
            checked={form.shippingEnabled}
            onChange={(e) => set("shippingEnabled", e.target.checked)}
            className="h-4 w-4 rounded border-zinc-400"
          />
          Enable shipping charges
        </label>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <label className={labelCls} htmlFor="shippingFlatRate">
              Flat rate ($)
            </label>
            <input
              id="shippingFlatRate"
              type="number"
              min="0"
              step="0.01"
              value={form.shippingFlatRate}
              onChange={(e) => set("shippingFlatRate", Number(e.target.value) || 0)}
              className={inputCls}
            />
            <p className={hintCls}>0 = free standard shipping for everyone.</p>
          </div>
          <div>
            <label className={labelCls} htmlFor="shippingFreeOver">
              Free shipping over ($)
            </label>
            <input
              id="shippingFreeOver"
              type="number"
              min="0"
              step="0.01"
              value={form.shippingFreeOver ?? ""}
              onChange={(e) =>
                set("shippingFreeOver", e.target.value === "" ? null : Number(e.target.value) || 0)
              }
              className={inputCls}
              placeholder="No threshold"
            />
            <p className={hintCls}>Blank = threshold disabled.</p>
          </div>
        </div>

        <label className="mt-5 flex items-center gap-2 text-sm text-zinc-700">
          <input
            type="checkbox"
            checked={form.pricesIncludeTax}
            onChange={(e) => set("pricesIncludeTax", e.target.checked)}
            className="h-4 w-4 rounded border-zinc-400"
          />
          Product prices include tax
        </label>
        <p className={hintCls}>
          When enabled, the tax rate is extracted from the entered price instead of added on top
          (tax-inclusive pricing). Use this when your listed prices already contain VAT/sales tax.
        </p>
      </div>

      {/* ── Spam Protection (reCAPTCHA v3) ────────────────────────── */}
      <div className="rounded-b-lg border-x border-b border-zinc-200 bg-white px-6 py-5">
        <h2 className="mb-1 text-base font-semibold text-zinc-900">Spam Protection</h2>
        <p className="mb-4 text-sm text-zinc-500">
          Invisible Google reCAPTCHA v3 for public forms (contact/lead, apply, newsletter). Get keys
          from the{" "}
          <a
            href="https://www.google.com/recaptcha/admin/create"
            target="_blank"
            rel="noreferrer"
            className="text-zinc-700 underline"
          >
            reCAPTCHA admin console
          </a>
          .
        </p>
        <label className="flex items-center gap-2 text-sm text-zinc-700">
          <input
            type="checkbox"
            checked={form.recaptchaEnabled}
            onChange={(e) => set("recaptchaEnabled", e.target.checked)}
            className="h-4 w-4 rounded border-zinc-400"
          />
          Enable reCAPTCHA v3 on public forms
        </label>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <label className={labelCls}>Site key</label>
            <input
              type="text"
              className={inputCls}
              value={form.recaptchaSiteKey}
              onChange={(e) => set("recaptchaSiteKey", e.target.value)}
              placeholder="6Lc…"
            />
          </div>
          <div>
            <label className={labelCls}>Secret key</label>
            <input
              type="password"
              className={inputCls}
              value={form.recaptchaSecretKey}
              onChange={(e) => set("recaptchaSecretKey", e.target.value)}
              placeholder="6Lc…"
              autoComplete="off"
            />
          </div>
          <div>
            <label className={labelCls}>Minimum score</label>
            <input
              type="number"
              min="0"
              max="1"
              step="0.1"
              className={inputCls}
              value={form.recaptchaMinScore}
              onChange={(e) => set("recaptchaMinScore", Number(e.target.value))}
            />
            <p className={hintCls}>0 = allow all, 1 = most strict. Google recommends 0.5.</p>
          </div>
        </div>
      </div>

      {/* ── Save ──────────────────────────────────────────────────── */}
      <div className="mt-6 flex items-center gap-3">
        <button
          onClick={handleSave}
          disabled={saving}
          className="rounded-lg bg-zinc-900 px-6 py-2 text-sm font-medium text-white hover:bg-zinc-800 disabled:opacity-50"
        >
          {saving ? "Saving…" : "Save Changes"}
        </button>
        {message && (
          <span
            className={`text-sm ${
              message.type === "ok" ? "text-green-600" : "text-red-600"
            }`}
          >
            {message.text}
          </span>
        )}
      </div>
    </div>
  );
}
