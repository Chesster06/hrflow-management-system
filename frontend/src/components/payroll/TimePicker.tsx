import { Clock3, Keyboard } from 'lucide-react'
import { useEffect, useState } from 'react'

type TimePeriod = 'AM' | 'PM'
type TimePart = 'hour' | 'minute'

type TimeDraft = {
  hour: number
  minute: number
  period: TimePeriod
}

type TimePickerProps = {
  label: string
  value: string
  onChange: (value: string) => void
}

const hourValues = [12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]
const minuteValues = Array.from({ length: 12 }, (_, index) => index * 5)

function padTimeValue(value: number) {
  return String(value).padStart(2, '0')
}

function parseTimeValue(value: string): TimeDraft {
  const [hourText, minuteText] = value.split(':')
  const hour24 = Number(hourText)
  const minute = Number(minuteText)

  if (!Number.isInteger(hour24) || hour24 < 0 || hour24 > 23 || !Number.isInteger(minute) || minute < 0 || minute > 59) {
    return { hour: 7, minute: 0, period: 'AM' }
  }

  return {
    hour: hour24 % 12 || 12,
    minute,
    period: hour24 >= 12 ? 'PM' : 'AM',
  }
}

function formatTimeValue({ hour, minute, period }: TimeDraft) {
  const hour24 = period === 'PM' ? (hour % 12) + 12 : hour % 12
  return `${padTimeValue(hour24)}:${padTimeValue(minute)}`
}

function getClockAngle(part: TimePart, draft: TimeDraft) {
  return part === 'hour' ? (draft.hour % 12) * 30 : draft.minute * 6
}

export function TimePicker({ label, value, onChange }: TimePickerProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [selectedPart, setSelectedPart] = useState<TimePart>('hour')
  const [draft, setDraft] = useState<TimeDraft>(() => parseTimeValue(value))

  useEffect(() => {
    if (!isOpen) return

    const closeWithEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsOpen(false)
    }

    window.addEventListener('keydown', closeWithEscape)
    return () => window.removeEventListener('keydown', closeWithEscape)
  }, [isOpen])

  const openPicker = () => {
    setDraft(parseTimeValue(value))
    setSelectedPart('hour')
    setIsOpen(true)
  }

  const chooseClockValue = (clockValue: number) => {
    if (selectedPart === 'hour') {
      setDraft((current) => ({ ...current, hour: clockValue }))
      setSelectedPart('minute')
      return
    }

    setDraft((current) => ({ ...current, minute: clockValue }))
  }

  const confirmTime = () => {
    onChange(formatTimeValue(draft))
    setIsOpen(false)
  }

  const clockValues = selectedPart === 'hour' ? hourValues : minuteValues
  const selectedClockValue = selectedPart === 'hour' ? draft.hour : draft.minute
  const clockAngle = getClockAngle(selectedPart, draft)
  const clockRadius = selectedPart === 'hour' ? 67 : 65
  const displayValue = value ? parseTimeValue(value) : undefined

  return (
    <div className="form-field time-picker-field">
      <span>{label}</span>
      <button className="time-picker-trigger" type="button" onClick={openPicker} aria-haspopup="dialog">
        <span className={displayValue ? '' : 'time-picker-placeholder'}>
          {displayValue ? `${padTimeValue(displayValue.hour)}:${padTimeValue(displayValue.minute)} ${displayValue.period}` : 'Select time'}
        </span>
        <Clock3 size={16} />
      </button>

      {isOpen && (
        <div className="time-picker-overlay" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && setIsOpen(false)}>
          <div className="time-picker-dialog" role="dialog" aria-modal="true" aria-label={`${label} picker`}>
            <div className="time-picker-title">SELECT TIME</div>

            <div className="time-picker-display-row">
              <button className={`time-picker-segment ${selectedPart === 'hour' ? 'is-active' : ''}`} type="button" onClick={() => setSelectedPart('hour')}>
                {padTimeValue(draft.hour)}
              </button>
              <span className="time-picker-colon">:</span>
              <button className={`time-picker-segment ${selectedPart === 'minute' ? 'is-active' : ''}`} type="button" onClick={() => setSelectedPart('minute')}>
                {padTimeValue(draft.minute)}
              </button>
              <div className="time-picker-period">
                {(['AM', 'PM'] as TimePeriod[]).map((period) => (
                  <button className={draft.period === period ? 'is-active' : ''} key={period} type="button" onClick={() => setDraft((current) => ({ ...current, period }))}>
                    {period}
                  </button>
                ))}
              </div>
            </div>

            <div className="time-picker-clock" aria-label={`Select ${selectedPart}`}>
              <div className="time-picker-hand" style={{ transform: `translate(-50%, -100%) rotate(${clockAngle}deg)` }} />
              <div className="time-picker-center" />
              {clockValues.map((clockValue, index) => {
                const angle = (index / clockValues.length) * 360
                const x = Math.sin((angle * Math.PI) / 180) * clockRadius
                const y = -Math.cos((angle * Math.PI) / 180) * clockRadius

                return (
                  <button
                    className={`time-picker-clock-number ${selectedClockValue === clockValue ? 'is-selected' : ''}`}
                    key={clockValue}
                    type="button"
                    onClick={() => chooseClockValue(clockValue)}
                    style={{ transform: `translate(-50%, -50%) translate(${x}px, ${y}px)` }}
                  >
                    {selectedPart === 'hour' ? clockValue : padTimeValue(clockValue)}
                  </button>
                )
              })}
            </div>

            <div className="time-picker-actions">
              <Keyboard size={16} aria-hidden="true" />
              <div>
                <button type="button" onClick={() => setIsOpen(false)}>CANCEL</button>
                <button type="button" onClick={confirmTime}>OK</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
