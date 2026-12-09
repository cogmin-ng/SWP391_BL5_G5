import { useId } from "react";
import styles from "./FormField.module.css";
import { ui } from "../ui/Ui.jsx";
export function FormField({
  label,
  error,
  helper,
  as = "input",
  options,
  labelAction,
  controlAction,
  ...props
}) {
  const id = useId();
  const Tag = as;
  const fieldLabel = (
    <label htmlFor={id}>
      {label}
      {props.required ? " *" : ""}
    </label>
  );
  const control = (
    <Tag
      id={id}
      className={styles.control}
      aria-invalid={error ? true : undefined}
      aria-describedby={error || helper ? `${id}-help` : undefined}
      {...props}
    >
      {as === "select"
        ? options?.map((o) => (
            <option key={o.value ?? o} value={o.value ?? o}>
              {o.label ?? (o === "all" ? "Tất cả" : o)}
            </option>
          ))
        : undefined}
    </Tag>
  );
  return (
    <div className={styles.field}>
      {labelAction ? (
        <div className={styles.labelRow}>{fieldLabel}{labelAction}</div>
      ) : fieldLabel}
      {as === "select" ? (
        <div className={styles.select}>{control}</div>
      ) : controlAction ? (
        <div className={styles.controlRow}>{control}{controlAction}</div>
      ) : control}
      {(error || helper) && (
        <span id={`${id}-help`} className={error ? styles.error : styles.hint}>
          {error || helper}
        </span>
      )}
    </div>
  );
}
export function Checkbox({ label, ...props }) {
  return (
    <label className={styles.check}>
      <input type="checkbox" {...props} />
      {label}
    </label>
  );
}
export function ChoiceGroup({
  legend,
  options,
  value,
  onChange,
  disabled = false,
  name,
}) {
  const id = useId();
  return (
    <fieldset disabled={disabled}>
      <legend>{legend}</legend>
      <div className={ui.options}>
        {options.map((o) => (
          <label key={o.value ?? o} className={ui.option}>
            <input
              type="radio"
              name={name || id}
              value={o.value ?? o}
              checked={value === (o.value ?? o)}
              onChange={() => onChange(o.value ?? o)}
            />
            <span>{o.label ?? o}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
