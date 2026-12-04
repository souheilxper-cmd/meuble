import type { ReactNode } from "react";
import type { FieldErrors } from "@/lib/forms";
import { cn } from "@/lib/utils";

/** Attributs d'accessibilité d'un champ de formulaire validé. */
export function fieldProps(prefix: string, name: string, errors: FieldErrors) {
  const id = `${prefix}-${name}`;
  const error = errors[name];
  return {
    id,
    name,
    "aria-invalid": error ? true : undefined,
    "aria-describedby": error ? `${id}-error` : undefined,
  } as const;
}

export function Field({
  prefix,
  name,
  label,
  errors,
  hint,
  className,
  children,
}: {
  prefix: string;
  name: string;
  label: ReactNode;
  errors: FieldErrors;
  hint?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  const id = `${prefix}-${name}`;
  const error = errors[name];
  return (
    <div className={cn("grid content-start gap-2", className)}>
      <label htmlFor={id} className="text-[10px] font-bold">
        {label}
      </label>
      {children}
      {error ? (
        <p id={`${id}-error`} className="text-[10px] font-semibold text-destructive">
          {error}
        </p>
      ) : hint ? (
        <p className="text-[10px] leading-4 text-muted-foreground">{hint}</p>
      ) : null}
    </div>
  );
}

/** Met le focus sur le premier champ en erreur après une validation. */
export function focusFirstError(form: HTMLFormElement | null) {
  window.requestAnimationFrame(() => {
    form?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  });
}
