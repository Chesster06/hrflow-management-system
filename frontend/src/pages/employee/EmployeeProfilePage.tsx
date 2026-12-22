import { Pencil, Save, UserRound, X } from 'lucide-react'
import { useEffect, useEffectEvent, useState } from 'react'
import { api } from '../../api/Api'
import { accessStatus, formatTimestamp } from '../../data/Employees'
import type { Employee } from '../../types/EmployeeTypes'
import type { PageKey } from '../../types/PageTypes'

type EmployeeProfilePageProps = {
  employee: Employee
  onEmployeeUpdated: (employee: Employee) => void
  onEditStateChange: (isEditing: boolean) => void
  pendingNavigationPage: PageKey | null
  onCancelNavigation: () => void
  onCompleteNavigation: (page: PageKey) => void
}

type ProfileSection = 'overview' | 'employment'

function formatEmployeeDate(dateValue: string): string {
  if (!dateValue) return 'Not applicable'
  return new Date(`${dateValue}T00:00:00`).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
}

function Detail({ label, value }: { label: string; value?: string }) {
  return <div><span>{label}</span><strong>{value || 'Not provided'}</strong></div>
}

export function EmployeeProfilePage({ employee, onEmployeeUpdated, onEditStateChange, pendingNavigationPage, onCancelNavigation, onCompleteNavigation }: EmployeeProfilePageProps) {
  const [activeProfileSection, setActiveProfileSection] = useState<ProfileSection>('overview')
  const [draft, setDraft] = useState<{ phone: string; nationality: string } | null>(null)
  const [showSaveConfirmation, setShowSaveConfirmation] = useState(false)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const departmentName = employee.department.trim()
  const hasDepartment = departmentName.length > 0 && departmentName.toLowerCase() !== 'unassigned'
  const departmentLabel = hasDepartment ? departmentName : 'No Department'
  const accessLabel = { active: 'Active', pending: 'Pending', 'access-revoked': 'Access revoked' }[accessStatus(employee)]
  const refreshEmployee = useEffectEvent(onEmployeeUpdated)

  useEffect(() => {
    let cancelled = false
    api<Employee>('/profile')
      .then(profile => { if (!cancelled) refreshEmployee(profile) })
      .catch(reason => { if (!cancelled) setError(reason.message) })
      .finally(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  }, [employee.id])

  const editing = Boolean(draft)
  useEffect(() => {
    onEditStateChange(editing)
    if (!editing && pendingNavigationPage) onCompleteNavigation(pendingNavigationPage)
  }, [editing, pendingNavigationPage, onEditStateChange, onCompleteNavigation])

  const openEditProfile = () => {
    setActiveProfileSection('employment')
    setDraft({ phone: employee.phone ?? '', nationality: employee.nationality ?? '' })
    setError('')
  }

  const confirmingChanges = showSaveConfirmation || Boolean(pendingNavigationPage)

  const closeConfirmation = () => {
    setShowSaveConfirmation(false)
    onCancelNavigation()
  }

  const discard = () => {
    setShowSaveConfirmation(false)
    setDraft(null)
    setError('')
  }

  const save = async () => {
    if (!draft || busy) return
    setBusy(true)
    setError('')
    try {
      const saved = await api<Employee>('/profile', 'PATCH', draft)
      onEmployeeUpdated(saved)
      setDraft(null)
      setShowSaveConfirmation(false)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Unable to save your profile.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="page-content employee-profile-page">
      <section className="employee-profile-card" aria-labelledby="employee-profile-card-title">
        <div className="employee-profile-cover"><h1>Employee Profile</h1></div>
        <div className="employee-profile-hero">
          <div className="employee-profile-avatar"><UserRound size={34} /></div>
          <div className="employee-profile-identity">
            <h2 id="employee-profile-card-title">{employee.name}</h2>
            <p>{employee.position} <span>•</span> {departmentLabel}</p>
          </div>
          <div className="employee-profile-edit-actions">
            {draft ? (
              <>
                <button className="outline-button" type="button" disabled={busy} onClick={discard}><X size={15} /> Cancel</button>
                <button className="primary-button" type="button" disabled={busy} onClick={save}><Save size={15} /> Save changes</button>
              </>
            ) : (
              <button className="outline-button employee-profile-edit-button" type="button" disabled={loading} onClick={openEditProfile}><Pencil size={15} /> Edit profile</button>
            )}
          </div>
        </div>
        {!confirmingChanges && error && <p className="info-note form-helper-warning" role="alert">{error}</p>}
        <div className="employee-profile-tabs" role="tablist" aria-label="Employee profile sections">
          <button className={activeProfileSection === 'overview' ? 'is-active' : ''} type="button" role="tab" aria-selected={activeProfileSection === 'overview'} aria-controls="employee-profile-overview" onClick={() => setActiveProfileSection('overview')}>Overview</button>
          <button className={activeProfileSection === 'employment' ? 'is-active' : ''} type="button" role="tab" aria-selected={activeProfileSection === 'employment'} aria-controls="employee-profile-employment" onClick={() => setActiveProfileSection('employment')}>Employment details</button>
        </div>
        {activeProfileSection === 'overview' ? (
          <div className="employee-profile-sections" id="employee-profile-overview" role="tabpanel">
            <section className="employee-profile-section" aria-labelledby="personal-information-title">
              <div className="employee-profile-section-heading"><h3 id="personal-information-title">Personal information</h3><span>Basic profile</span></div>
              <div className="employee-profile-detail-list">
                <Detail label="Employee ID" value={employee.id} />
                <Detail label="Full name" value={employee.name} />
                <Detail label="Department" value={departmentLabel} />
                <Detail label="Position" value={employee.position} />
              </div>
            </section>
            <section className="employee-profile-section" aria-labelledby="employment-information-title">
              <div className="employee-profile-section-heading"><h3 id="employment-information-title">Employment information</h3><span>Work details</span></div>
              <div className="employee-profile-detail-list">
                <Detail label="Employment type" value={employee.employmentType} />
                <Detail label="Access status" value={accessLabel} />
                <Detail label="Start date" value={formatEmployeeDate(employee.startDate)} />
                <Detail label="End date" value={formatEmployeeDate(employee.endDate)} />
              </div>
            </section>
          </div>
        ) : (
          <div className="employee-profile-sections employee-profile-employment-details" id="employee-profile-employment" role="tabpanel">
            <section className="employee-profile-section" aria-labelledby="personal-details-title">
              <div className="employee-profile-section-heading"><h3 id="personal-details-title">Personal details</h3><span>Contact information</span></div>
              <div className="employee-profile-detail-list">
                <Detail label="Employee ID" value={employee.id} />
                <Detail label="Full name" value={employee.name} />
                <Detail label="Email" value={employee.email} />
                <div>
                  <span>Phone</span>
                  {draft ? (
                    <input aria-label="Phone" type="tel" className="employee-profile-inline-input" disabled={busy}
                      maxLength={40} value={draft.phone} onChange={event => setDraft({ ...draft, phone: event.target.value })} />
                  ) : <strong>{employee.phone || 'Not provided'}</strong>}
                </div>
                <div>
                  <span>Nationality</span>
                  {draft ? (
                    <input aria-label="Nationality" type="text" className="employee-profile-inline-input" disabled={busy}
                      maxLength={100} value={draft.nationality} onChange={event => setDraft({ ...draft, nationality: event.target.value })} />
                  ) : <strong>{employee.nationality || 'Not provided'}</strong>}
                </div>
              </div>
            </section>
            <section className="employee-profile-section" aria-labelledby="work-details-title">
              <div className="employee-profile-section-heading"><h3 id="work-details-title">Work details</h3><span>Current assignment</span></div>
              <div className="employee-profile-detail-list">
                <Detail label="Department" value={departmentLabel} />
                <Detail label="Position" value={employee.position} />
                <Detail label="Employment type" value={employee.employmentType} />
                <Detail label="Work location" value={employee.workLocation} />
                <Detail label="Work schedule" value={employee.workSchedule} />
              </div>
            </section>
            <section className="employee-profile-section" aria-labelledby="employment-timeline-title">
              <div className="employee-profile-section-heading"><h3 id="employment-timeline-title">Employment timeline</h3><span>Service record</span></div>
              <div className="employee-profile-detail-list">
                <Detail label="Start date" value={formatEmployeeDate(employee.startDate)} />
                <Detail label="End date" value={formatEmployeeDate(employee.endDate)} />
                <Detail label="Reporting manager" value={employee.managerName || (employee.role === 'admin' ? 'Not applicable' : undefined)} />
                <Detail label="Access status" value={accessLabel} />
              </div>
            </section>
            <section className="employee-profile-section" aria-labelledby="additional-information-title">
              <div className="employee-profile-section-heading"><h3 id="additional-information-title">Additional information</h3><span>Profile metadata</span></div>
              <div className="employee-profile-detail-list">
                <Detail label="Profile status" value={accessLabel} />
                <Detail label="Last updated" value={formatTimestamp(employee.updatedAt)} />
                <Detail label="Employee access" value={employee.role === 'admin' ? 'Administrator' : 'Employee'} />
                <Detail label="Profile source" value="HRFlow" />
              </div>
            </section>
          </div>
        )}
      </section>
      {confirmingChanges && (
        <div className="modal-overlay" role="presentation">
          <section className="modal-card employee-profile-save-confirmation-card" role="dialog" aria-modal="true" aria-labelledby="employee-profile-save-confirmation-title">
            <div className="employee-profile-save-copy">
              <h2 id="employee-profile-save-confirmation-title">Save changes?</h2>
              <p>Save your profile changes or discard them to keep your existing information.</p>
              {error && <p className="form-helper-warning" role="alert">{error}</p>}
            </div>
            <div className="employee-profile-save-actions">
              <button className="employee-profile-save-cancel" type="button" disabled={busy} onClick={discard}>Discard</button>
              <button className="primary-button" type="button" disabled={busy} onClick={save}>Save</button>
            </div>
          </section>
        </div>
      )}

    </main>
  )
}
