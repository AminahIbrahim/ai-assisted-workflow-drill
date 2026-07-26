import { useState, useCallback } from "react";

/**
 * SettingsForm
 * Controlled form with field-level + submit-time validation.
 * No external form libs — plain useState + a validator map, so it's easy
 * to swap in Zod/Yup later without touching the render tree.
 */

const VALIDATORS = {
  displayName: (v) => {
    if (!v.trim()) return "Display name is required.";
    if (v.trim().length < 2) return "Must be at least 2 characters.";
    if (v.trim().length > 40) return "Must be under 40 characters.";
    return "";
  },
  email: (v) => {
    if (!v.trim()) return "Email is required.";
    const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!re.test(v)) return "Enter a valid email address.";
    return "";
  },
  newPassword: (v) => {
    if (!v) return ""; // optional field
    if (v.length < 8) return "Password must be at least 8 characters.";
    if (!/[A-Z]/.test(v)) return "Include at least one uppercase letter.";
    if (!/[0-9]/.test(v)) return "Include at least one number.";
    return "";
  },
  confirmPassword: (v, values) => {
    if (!values.newPassword) return "";
    if (v !== values.newPassword) return "Passwords do not match.";
    return "";
  },
};

const FIELD_ORDER = ["displayName", "email", "newPassword", "confirmPassword"];

const INITIAL_VALUES = {
  displayName: "",
  email: "",
  newPassword: "",
  confirmPassword: "",
  emailNotifications: true,
};

export default function SettingsForm({ onSave }) {
  const [values, setValues] = useState(INITIAL_VALUES);
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [status, setStatus] = useState("idle"); // idle | saving | saved | error

  const validateField = useCallback(
    (name, nextValues) => {
      const validator = VALIDATORS[name];
      if (!validator) return "";
      return validator(nextValues[name], nextValues);
    },
    []
  );

  const validateAll = useCallback(
    (nextValues) => {
      const nextErrors = {};
      FIELD_ORDER.forEach((name) => {
        const msg = validateField(name, nextValues);
        if (msg) nextErrors[name] = msg;
      });
      return nextErrors;
    },
    [validateField]
  );

  const handleChange = (e) => {
    const { name, type, value, checked } = e.target;
    const nextValues = {
      ...values,
      [name]: type === "checkbox" ? checked : value,
    };
    setValues(nextValues);

    if (touched[name]) {
      setErrors((prev) => ({
        ...prev,
        [name]: validateField(name, nextValues),
        // re-check confirmPassword if newPassword changes
        ...(name === "newPassword"
          ? { confirmPassword: validateField("confirmPassword", nextValues) }
          : {}),
      }));
    }
  };

  const handleBlur = (e) => {
    const { name } = e.target;
    if (!VALIDATORS[name]) return;
    setTouched((prev) => ({ ...prev, [name]: true }));
    setErrors((prev) => ({ ...prev, [name]: validateField(name, values) }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const nextErrors = validateAll(values);
    setErrors(nextErrors);
    setTouched(
      FIELD_ORDER.reduce((acc, name) => ({ ...acc, [name]: true }), {})
    );

    if (Object.keys(nextErrors).length > 0) return;

    setStatus("saving");
    try {
      await onSave?.(values);
      setStatus("saved");
    } catch {
      setStatus("error");
    }
  };

  const inputClasses = (name) =>
    `w-full rounded-lg border px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400
     focus:outline-none focus:ring-2 focus:ring-offset-0 transition-colors
     ${
       errors[name] && touched[name]
         ? "border-red-400 focus:ring-red-300"
         : "border-slate-300 focus:ring-slate-400"
     }`;

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="mx-auto w-full max-w-md space-y-5 rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
    >
      <div>
        <h2 className="text-lg font-semibold text-slate-900">
          Account settings
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          Update your profile and security details.
        </p>
      </div>

      {/* Display name */}
      <div>
        <label
          htmlFor="displayName"
          className="mb-1 block text-sm font-medium text-slate-700"
        >
          Display name
        </label>
        <input
          id="displayName"
          name="displayName"
          type="text"
          value={values.displayName}
          onChange={handleChange}
          onBlur={handleBlur}
          className={inputClasses("displayName")}
          placeholder="Aminah Ibrahim"
          aria-invalid={Boolean(errors.displayName && touched.displayName)}
          aria-describedby="displayName-error"
        />
        {errors.displayName && touched.displayName && (
          <p id="displayName-error" className="mt-1 text-xs text-red-500">
            {errors.displayName}
          </p>
        )}
      </div>

      {/* Email */}
      <div>
        <label
          htmlFor="email"
          className="mb-1 block text-sm font-medium text-slate-700"
        >
          Email address
        </label>
        <input
          id="email"
          name="email"
          type="email"
          value={values.email}
          onChange={handleChange}
          onBlur={handleBlur}
          className={inputClasses("email")}
          placeholder="you@example.com"
          aria-invalid={Boolean(errors.email && touched.email)}
          aria-describedby="email-error"
        />
        {errors.email && touched.email && (
          <p id="email-error" className="mt-1 text-xs text-red-500">
            {errors.email}
          </p>
        )}
      </div>

      {/* New password */}
      <div>
        <label
          htmlFor="newPassword"
          className="mb-1 block text-sm font-medium text-slate-700"
        >
          New password
          <span className="ml-1 text-xs font-normal text-slate-400">
            (optional)
          </span>
        </label>
        <input
          id="newPassword"
          name="newPassword"
          type="password"
          value={values.newPassword}
          onChange={handleChange}
          onBlur={handleBlur}
          className={inputClasses("newPassword")}
          placeholder="••••••••"
          aria-invalid={Boolean(errors.newPassword && touched.newPassword)}
          aria-describedby="newPassword-error"
        />
        {errors.newPassword && touched.newPassword && (
          <p id="newPassword-error" className="mt-1 text-xs text-red-500">
            {errors.newPassword}
          </p>
        )}
      </div>

      {/* Confirm password */}
      <div>
        <label
          htmlFor="confirmPassword"
          className="mb-1 block text-sm font-medium text-slate-700"
        >
          Confirm new password
        </label>
        <input
          id="confirmPassword"
          name="confirmPassword"
          type="password"
          value={values.confirmPassword}
          onChange={handleChange}
          onBlur={handleBlur}
          className={inputClasses("confirmPassword")}
          placeholder="••••••••"
          aria-invalid={Boolean(
            errors.confirmPassword && touched.confirmPassword
          )}
          aria-describedby="confirmPassword-error"
        />
        {errors.confirmPassword && touched.confirmPassword && (
          <p id="confirmPassword-error" className="mt-1 text-xs text-red-500">
            {errors.confirmPassword}
          </p>
        )}
      </div>

      {/* Notifications toggle */}
      <label className="flex items-center gap-2 text-sm text-slate-700">
        <input
          type="checkbox"
          name="emailNotifications"
          checked={values.emailNotifications}
          onChange={handleChange}
          className="h-4 w-4 rounded border-slate-300 text-slate-900 focus:ring-slate-400"
        />
        Email me about account activity
      </label>

      {/* Submit */}
      <button
        type="submit"
        disabled={status === "saving"}
        className="w-full rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white
                   transition-colors hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {status === "saving" ? "Saving..." : "Save changes"}
      </button>

      {status === "saved" && (
        <p className="text-center text-sm text-green-600">
          Settings saved.
        </p>
      )}
      {status === "error" && (
        <p className="text-center text-sm text-red-500">
          Something went wrong. Try again.
        </p>
      )}
    </form>
  );
}
