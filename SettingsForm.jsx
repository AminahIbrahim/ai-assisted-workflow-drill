import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";

/**
 * User Settings Form
 * Stack: React + React Hook Form + Zod + Tailwind CSS
 * Deps to install:
 *   npm install react-hook-form zod @hookform/resolvers
 */

// ---------------------------------------------------------------------------
// Schema
// ---------------------------------------------------------------------------
// Password fields are optional at the field level, but cross-validated in
// superRefine so "new password" only becomes required once the user starts
// typing a new one (per the spec: current/confirm are conditionally required).
const settingsSchema = z
  .object({
    displayName: z
      .string()
      .trim()
      .min(3, "Display name must be at least 3 characters")
      .max(50, "Display name must be at most 50 characters"),
    email: z.string().trim().min(1, "Email is required").email("Enter a valid email address"),
    currentPassword: z.string().optional().or(z.literal("")),
    newPassword: z.string().optional().or(z.literal("")),
    confirmPassword: z.string().optional().or(z.literal("")),
    notificationFrequency: z.enum(["realtime", "daily", "weekly"], {
      errorMap: () => ({ message: "Select a notification frequency" }),
    }),
  })
  .superRefine((data, ctx) => {
    const wantsPasswordChange = data.newPassword && data.newPassword.length > 0;

    if (!wantsPasswordChange) return;

    if (data.newPassword.length < 8) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["newPassword"],
        message: "New password must be at least 8 characters",
      });
    }

    if (!data.currentPassword) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["currentPassword"],
        message: "Enter your current password to set a new one",
      });
    }

    if (!data.confirmPassword) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["confirmPassword"],
        message: "Please confirm your new password",
      });
    } else if (data.confirmPassword !== data.newPassword) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["confirmPassword"],
        message: "Passwords do not match",
      });
    }
  });

const defaultValues = {
  displayName: "",
  email: "",
  currentPassword: "",
  newPassword: "",
  confirmPassword: "",
  notificationFrequency: "daily",
};

// ---------------------------------------------------------------------------
// Reusable field wrapper — keeps markup DRY and error rendering consistent
// ---------------------------------------------------------------------------
function FieldError({ message }) {
  if (!message) return null;
  return (
    <p className="mt-1 text-sm text-red-600" role="alert">
      {message}
    </p>
  );
}

function TextField({ label, name, type = "text", register, error, placeholder, autoComplete }) {
  return (
    <div>
      <label htmlFor={name} className="block text-sm font-medium text-slate-700">
        {label}
      </label>
      <input
        id={name}
        type={type}
        placeholder={placeholder}
        autoComplete={autoComplete}
        aria-invalid={error ? "true" : "false"}
        className={`mt-1 block w-full rounded-lg border px-3 py-2 text-sm text-slate-900 shadow-sm
          focus:outline-none focus:ring-2 focus:ring-offset-0
          ${
            error
              ? "border-red-400 focus:border-red-500 focus:ring-red-200"
              : "border-slate-300 focus:border-indigo-500 focus:ring-indigo-200"
          }`}
        {...register(name)}
      />
      <FieldError message={error?.message} />
    </div>
  );
}

// ---------------------------------------------------------------------------
// Main component
// ---------------------------------------------------------------------------
export default function UserSettingsForm() {
  const [submitState, setSubmitState] = useState({ status: "idle", message: "" });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting, isDirty },
  } = useForm({
    resolver: zodResolver(settingsSchema),
    defaultValues,
    mode: "onBlur", // errors surface after the user leaves a field
    reValidateMode: "onChange", // once flagged, live-update as they fix it
  });

  const onSubmit = async (data) => {
    setSubmitState({ status: "idle", message: "" });
    try {
      // Replace with your real endpoint.
      const res = await fetch("/api/user/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          displayName: data.displayName,
          email: data.email,
          notificationFrequency: data.notificationFrequency,
          ...(data.newPassword
            ? { currentPassword: data.currentPassword, newPassword: data.newPassword }
            : {}),
        }),
      });

      if (!res.ok) throw new Error("Request failed");

      setSubmitState({ status: "success", message: "Settings saved successfully." });
      reset({
        ...data,
        currentPassword: "",
        newPassword: "",
        confirmPassword: "",
      });
    } catch (err) {
      setSubmitState({
        status: "error",
        message: "Something went wrong while saving. Please try again.",
      });
    }
  };

  return (
    <div className="min-h-screen w-full bg-slate-50 px-4 py-10">
      <div className="mx-auto max-w-xl">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <div className="mb-6">
            <h1 className="text-xl font-semibold text-slate-900">Account settings</h1>
            <p className="mt-1 text-sm text-slate-500">
              Update your profile, email, password, and notification preferences.
            </p>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-6">
            {/* Profile section */}
            <div className="space-y-4">
              <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                Profile
              </h2>

              <TextField
                label="Display name"
                name="displayName"
                register={register}
                error={errors.displayName}
                placeholder="Aminah Ibrahim"
                autoComplete="name"
              />

              <TextField
                label="Email"
                name="email"
                type="email"
                register={register}
                error={errors.email}
                placeholder="you@example.com"
                autoComplete="email"
              />
            </div>

            {/* Password section */}
            <div className="space-y-4 border-t border-slate-100 pt-6">
              <div>
                <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                  Password
                </h2>
                <p className="mt-1 text-xs text-slate-400">
                  Leave blank to keep your current password.
                </p>
              </div>

              <TextField
                label="Current password"
                name="currentPassword"
                type="password"
                register={register}
                error={errors.currentPassword}
                placeholder="••••••••"
                autoComplete="current-password"
              />

              <TextField
                label="New password"
                name="newPassword"
                type="password"
                register={register}
                error={errors.newPassword}
                placeholder="••••••••"
                autoComplete="new-password"
              />

              <TextField
                label="Confirm new password"
                name="confirmPassword"
                type="password"
                register={register}
                error={errors.confirmPassword}
                placeholder="••••••••"
                autoComplete="new-password"
              />
            </div>

            {/* Notifications section */}
            <div className="space-y-3 border-t border-slate-100 pt-6">
              <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                Notifications
              </h2>

              <div className="space-y-2">
                {[
                  { value: "realtime", label: "Real-time", hint: "Notify me as things happen" },
                  { value: "daily", label: "Daily digest", hint: "One summary per day" },
                  { value: "weekly", label: "Weekly digest", hint: "One summary per week" },
                ].map((option) => (
                  <label
                    key={option.value}
                    className="flex cursor-pointer items-start gap-3 rounded-lg border border-slate-200 p-3 text-sm hover:bg-slate-50 has-[:checked]:border-indigo-400 has-[:checked]:bg-indigo-50"
                  >
                    <input
                      type="radio"
                      value={option.value}
                      className="mt-0.5 h-4 w-4 text-indigo-600 focus:ring-indigo-500"
                      {...register("notificationFrequency")}
                    />
                    <span>
                      <span className="block font-medium text-slate-800">{option.label}</span>
                      <span className="block text-xs text-slate-500">{option.hint}</span>
                    </span>
                  </label>
                ))}
              </div>
              <FieldError message={errors.notificationFrequency?.message} />
            </div>

            {/* Submit feedback */}
            {submitState.status === "success" && (
              <div className="rounded-lg bg-green-50 px-3 py-2 text-sm text-green-700">
                {submitState.message}
              </div>
            )}
            {submitState.status === "error" && (
              <div className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
                {submitState.message}
              </div>
            )}

            {/* Actions */}
            <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-6">
              <button
                type="button"
                onClick={() => reset(defaultValues)}
                disabled={isSubmitting}
                className="rounded-lg px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 disabled:opacity-50"
              >
                Reset
              </button>
              <button
                type="submit"
                disabled={isSubmitting || !isDirty}
                className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isSubmitting && (
                  <svg
                    className="h-4 w-4 animate-spin text-white"
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                  >
                    <circle
                      className="opacity-25"
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="4"
                    />
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"
                    />
                  </svg>
                )}
                {isSubmitting ? "Saving..." : "Save changes"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
