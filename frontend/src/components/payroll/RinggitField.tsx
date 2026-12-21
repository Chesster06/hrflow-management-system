import type { ComponentPropsWithoutRef } from 'react'

type RinggitFieldProps = ComponentPropsWithoutRef<'input'> & { label: string }

export function RinggitField({ label, ...props }: RinggitFieldProps) {
  return (
    <label className="form-field">
      <span>{label}</span>
      <span className="ringgit-input">
        <span className="ringgit-prefix">RM</span>
        <input className="form-input" inputMode="decimal" placeholder="0.00" {...props} />
      </span>
    </label>
  )
}
