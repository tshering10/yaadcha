"use client";

import { Eye, EyeOff } from "lucide-react";
import { useState } from "react";

type PasswordFieldProps = {
  id: string;
  label?: string;
  autoComplete: string;
  minLength?: number;
  required?: boolean;
};

const inputClass =
  "h-11 w-full rounded-md border border-line bg-paper px-3 pr-12 text-sm text-ink placeholder:text-stone focus:border-ink focus:outline-none focus:ring-[3px] focus:ring-gold/30";

export function PasswordField({
  id,
  label,
  autoComplete,
  minLength,
  required = true,
}: PasswordFieldProps) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="space-y-1.5">
      {label && (
        <label className="block text-sm font-medium text-ink" htmlFor={id}>
          {label}
          {required && (
            <span aria-hidden="true" className="ml-1 text-terracotta-deep">
              *
            </span>
          )}
        </label>
      )}
      <div className="relative">
        <input
          autoComplete={autoComplete}
          className={inputClass}
          id={id}
          minLength={minLength}
          name={id}
          required={required}
          type={visible ? "text" : "password"}
        />
        <button
          aria-label={visible ? "Hide password" : "Show password"}
          aria-pressed={visible}
          className="absolute inset-y-0 right-0 inline-flex w-11 items-center justify-center rounded-r-md text-stone hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-[-3px] focus-visible:outline-gold"
          onClick={() => setVisible((isVisible) => !isVisible)}
          type="button"
        >
          {visible ? (
            <EyeOff aria-hidden="true" size={18} />
          ) : (
            <Eye aria-hidden="true" size={18} />
          )}
        </button>
      </div>
    </div>
  );
}
