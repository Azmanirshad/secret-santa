import { COUNTRIES } from '../lib/format'

export default function Field({ id, label, hint, error, children, optional = false }) {
  return (
    <div className={`field${error ? ' has-error' : ''}`}>
      <label htmlFor={id}>
        {label} {optional && <span className="optional">(optional)</span>}
      </label>
      {children}
      {error ? (
        <p className="field-error" id={`${id}-error`} role="alert">{error}</p>
      ) : (
        hint && <p className="field-hint" id={`${id}-hint`}>{hint}</p>
      )}
    </div>
  )
}

// Props that link an input to its hint/error for screen readers.
export const describedBy = (id, error, hint) => ({
  'aria-invalid': error ? true : undefined,
  'aria-describedby': error ? `${id}-error` : hint ? `${id}-hint` : undefined,
})

export function CountryList() {
  return (
    <datalist id="country-list">
      {COUNTRIES.map((c) => <option key={c} value={c} />)}
    </datalist>
  )
}
