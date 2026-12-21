import Field, { describedBy } from './Field'
import { CURRENCIES, todayIso } from '../lib/format'

export function validateRoom(values, { allowPastDate = false } = {}) {
  const errors = {}
  if (!values.name.trim()) errors.name = 'Give your room a name.'
  else if (values.name.trim().length > 60) errors.name = 'Keep the name under 60 characters.'
  if (!values.date) errors.date = 'Choose the exchange date.'
  else if (!allowPastDate && values.date < todayIso()) errors.date = 'The exchange date can’t be in the past.'
  const budget = Number(values.budget)
  if (values.budget === '' || Number.isNaN(budget) || budget < 0) errors.budget = 'Enter a budget of 0 or more.'
  else if (budget > 100000) errors.budget = 'That budget looks too high.'
  const max = Number(values.maxParticipants)
  if (!Number.isInteger(max) || max < 3 || max > 100) errors.maxParticipants = 'Choose between 3 and 100 people.'
  if (values.description.length > 300) errors.description = 'Keep the description under 300 characters.'
  return errors
}

export default function RoomFields({ values, errors, onChange }) {
  const bind = (name) => ({
    id: `room-${name}`,
    name,
    value: values[name],
    onChange: (e) => onChange(name, e.target.value),
  })

  return (
    <>
      <Field id="room-name" label="Room name" error={errors.name}>
        <input {...bind('name')} placeholder="e.g. Friends Secret Santa 2026" maxLength={80} autoComplete="off" {...describedBy('room-name', errors.name)} />
      </Field>

      <Field id="room-description" label="Message for your friends" optional error={errors.description}
        hint="Rules, theme or anything people should know.">
        <textarea {...bind('description')} rows={3} placeholder="e.g. Handmade gifts get bonus points!" {...describedBy('room-description', errors.description, true)} />
      </Field>

      <div className="field-row">
        <Field id="room-date" label="Exchange date" error={errors.date} hint="Shown in everyone’s local format.">
          <input type="date" {...bind('date')} {...describedBy('room-date', errors.date, true)} />
        </Field>
        <Field id="room-maxParticipants" label="Room size limit" hint="Nobody else can join once this many are in. You can change it later." error={errors.maxParticipants}>
          <input type="number" inputMode="numeric" min={3} max={100} {...bind('maxParticipants')} {...describedBy('room-maxParticipants', errors.maxParticipants, true)} />
        </Field>
      </div>

      <div className="field-row">
        <Field id="room-budget" label="Gift budget" error={errors.budget}>
          <input type="number" inputMode="decimal" min={0} step="1" {...bind('budget')} {...describedBy('room-budget', errors.budget)} />
        </Field>
        <Field id="room-currency" label="Currency">
          <select {...bind('currency')}>
            {CURRENCIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </Field>
      </div>
    </>
  )
}
