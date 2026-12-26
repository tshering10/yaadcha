import type { InputHTMLAttributes } from "react";

const inputClass =
  "h-11 w-full rounded-md border border-line bg-paper px-3 text-sm text-ink placeholder:text-stone focus:border-ink focus:outline-none focus:ring-[3px] focus:ring-gold/30";

type TextFieldProps = InputHTMLAttributes<HTMLInputElement> & {
  id: string;
  label: string;
  hint?: string;
};

export function TextField({
  id,
  label,
  hint,
  className = "",
  ...inputProps
}: TextFieldProps) {
  const hintId = hint ? `${id}-hint` : undefined;

  return (
    <div className="space-y-1.5">
      <label className="block text-sm font-medium text-ink" htmlFor={id}>
        {label}
        {inputProps.required && (
          <span aria-hidden="true" className="ml-1 text-terracotta-deep">
            *
          </span>
        )}
      </label>
      <input
        aria-describedby={hintId}
        className={`${inputClass} ${className}`.trim()}
        id={id}
        name={inputProps.name ?? id}
        {...inputProps}
      />
      {hint && (
        <p className="text-xs leading-5 text-stone" id={hintId}>
          {hint}
        </p>
      )}
    </div>
  );
}
