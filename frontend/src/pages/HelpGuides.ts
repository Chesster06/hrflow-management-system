function guide(question: string, answer: string, keywords = '') {
  return { question, answer, keywords }
}

export const starterGuides = [
  guide('How do I submit a leave request?', 'Open Leave management and choose Annual, Sick, Emergency or Unpaid Leave. Enter the dates and reason, add supporting files if needed, then select Submit leave.'),
  guide('Where can I view my payslip?', 'Open Payroll and select Payslip. Find the pay period you need and download the PDF to view your salary details.'),
  guide('How do I submit a reimbursement claim?', 'Open Reimbursement Claim under Payroll. Choose the expense type, enter the date, amount and description, add your receipts and submit.'),
  guide('How does OT approval work?', 'Submit your hours through OT Appeal. Another reviewer checks the date, hours and reason in OT Approval and approves or rejects the request. Check OT Appeal for the decision.'),
  guide('How do I clock in and clock out in My Attendance?', 'Open My Attendance and select Clock In when you start work. Select Clock Out when you finish. Check This week for both entries.'),
  guide('What if I forgot my password?', 'Select Forgot password on the login page for reset instructions. Contact your HRFlow administrator to verify your identity and reset your password. After signing in, change it in Settings.'),
]

const guides = [
  ...starterGuides,
  guide('How do I use Help and Support?', 'Search the Help and Support page for HRFlow instructions. Start with the common questions or enter a topic such as attendance, leave, payroll or reports.', 'help support guides faq'),
  guide('What is HRFlow and how do I use the dashboard?', 'Use Quick actions to open common HR tasks. The dashboard shows today’s attendance and your recent activity. If you review requests, select a queue under Pending reviews to open it.'),
  guide('How do I sign in to my account?', 'Enter your Employee ID and password on the login page. If you do not know your ID, ask HR to confirm it.'),
  guide('Why can’t I log in?', 'Check your Employee ID and password. If you still cannot sign in, ask your administrator to check your account status and employment end date.'),
  guide('How do I change my password in Settings?', 'Open Settings and select Change password. Enter your current password and confirm a new one of 10 to 128 characters. This signs you out of other sessions.'),
  guide('How do I sign out of another device?', 'In Settings, open Active sessions. Check the last activity in Malaysia time, select the logout control for that session and confirm. Change your password if you do not recognise the device.'),
  guide('How do I edit my employee profile?', 'Open Employee Profile and select Edit profile. Update the available fields and save. Ask HR to correct any locked employment details.'),
  guide('Why is a page missing from my sidebar?', 'An administrator can check your department and its page permissions in Manage Permission. Tell them the name of the page you need.'),
  guide('Why does a link show a 404 page?', 'Return to the dashboard and open the page from the sidebar. Replace any old bookmark with the new address. If the sidebar link also fails, send its address to your administrator.'),
  guide('How do I contact support about a problem?', 'Tell your HRFlow administrator the page name, time, steps and exact error. Hide personal and salary details in screenshots. Never send your password.'),
  guide('Where can I check notifications?', 'Select the bell in the top bar to check notifications. Open the relevant request page to confirm its latest status.'),
  guide('Which time zone does attendance use?', 'My Attendance shows Kuala Lumpur time (MYT). Compare your clock entries with the date and time shown on that page.'),
  guide('Can I clock in more than once a day?', 'Yes. My Attendance lists each clock event for the week. After you clock out, a new clock-in starts another session on the same date.'),
  guide('How do I submit an attendance correction for clock in or clock out?', 'Open Attendance Correction, find the week and select the pencil for the session. Check the corrected date and both times, enter a reason and select Submit correction.'),
  guide('What if I forgot to clock out or a clock entry is missing?', 'Check My Attendance and the correct week in Attendance Correction. The correction form needs a clock-in and clock-out pair. If one is missing, tell HR the date and missing time.'),
  guide('Where can I check my attendance correction status?', 'Find the session in Attendance Correction and select the eye icon to see the original times, proposed changes and decision.'),
  guide('How do I review a request in Correction Approval?', 'Open Correction Approval and review Pending requests. Compare the original and proposed times and the reason before choosing a decision.'),
  guide('How do I revoke a correction approval?', 'In Correction Approval, open Settled requests and view the approved correction. Select Revoke approval and confirm to restore the original times and mark the request Rejected.'),
  guide('How do I request remote attendance for work from home?', 'Open Remote Attendance. Enter the start and end dates and times, explain the arrangement in Remark and select Submit remote attendance. Check the request list for its status.'),
  guide('How do I review requests in Remote Attendance Approval?', 'Open Remote Attendance Approval and check Pending requests. Review the requested period and remark before making a decision.'),
  guide('How do I revoke remote attendance approval?', 'In Remote Attendance Approval, select Settled requests. View the approved request, select Revoke approval and confirm. The status changes to Rejected.'),
  guide('Can I approve my own attendance request?', 'If you have access to the relevant approval page, you can review your own correction or remote attendance request. Follow your organisation’s approval policy.'),
  guide('How do I print my attendance record?', 'Open Attendance Record, select the period and generate the attendance report. Use Download PDF in the preview, then print the file from your PDF viewer.'),
  guide('How do I apply for annual leave?', 'Select Annual Leave in Leave management. Enter your first and last day away and a reason, then submit. Check the same page for approval.'),
  guide('Where do I upload a medical certificate for sick leave?', 'Open Sick Leave and enter the dates and reason. Attach your medical certificate before selecting Submit leave.'),
  guide('How do I request emergency leave?', 'Open Emergency Leave, enter the dates and reason, attach any supporting documents and submit. Follow your team’s urgent notification process too.'),
  guide('How do I apply for unpaid leave?', 'Open Unpaid Leave, enter the dates and reason and submit. Ask HR how the absence will affect your pay.'),
  guide('How do I request one day of leave?', 'Choose the same start and end date for a single day. For a longer request, choose the last day of leave as the end date.'),
  guide('Where can I check my leave status?', 'Return to the leave type you submitted and find the dates in your request history. Pending means a reviewer has yet to decide.'),
  guide('Where can I check my remaining leave balance?', 'Your leave history shows submitted requests. Ask HR for your current entitlement and remaining days before planning your next leave.'),
  guide('How do I cancel or change a submitted leave request?', 'Contact the leave reviewer with the leave type and dates. For an approved request, ask them to review whether the approval should be revoked before you submit a replacement.'),
  guide('How do I review requests in Leave Approval?', 'Open Leave Approval and select Pending requests. Filter by leave type, review the dates, reason and attachments, then select Approve or Reject.'),
  guide('How do I revoke leave approval?', 'Open Leave Approval and find the approved request under Settled requests. View its details, verify the employee and dates, then select Revoke approval.'),
  guide('Which files can I attach to leave or reimbursement requests?', 'Select up to five PDF, PNG or JPEG files. Each file must be 5 MB or smaller, with a combined maximum of 10 MB. Check the format and size if an upload fails.'),
  guide('Why is my payslip missing?', 'Check the pay period in Payslip. If the month is missing, ask payroll to confirm that the PDF was assigned to your employee ID for that month.'),
  guide('How do I assign a payslip to an employee?', 'Open Assign Payslip. Select the employee and pay month, enter gross pay and deductions in RM, check net pay and attach the correct PDF before assigning.'),
  guide('What are gross pay, deductions and net pay?', 'Gross pay is the amount before deductions. Subtract deductions to get net pay. If the amounts are unavailable or look incorrect, check the payslip PDF and contact payroll.'),
  guide('How do I submit an overtime request?', 'Open OT Appeal under Payroll. Choose the OT date, start and end times, add a remark and submit.'),
  guide('Why is my OT end time invalid?', 'OT Appeal expects the end time to be later than the start time on the same day. For work across midnight, ask payroll how to record the hours.'),
  guide('Where can I check my OT history and status?', 'Open OT Appeal and find the entry by work date. Check the hours and decision before submitting another request for the same period.'),
  guide('How do I approve my own OT request?', 'Open OT Approval, select View Details on your pending request, then choose Approve or Reject in the detail window.'),
  guide('How do I revoke OT approval?', 'In OT Approval, select View Details on an approved overtime request. Check the employee, date and hours, then select Revoke approval and confirm. The request stays in OT history as Rejected and no longer counts towards approved hours.'),
  guide('Which reimbursement claim type should I select?', 'Choose Travel, Meals or Office supplies when applicable. Choose Other and specify the expense if none fits. Confirm eligible expenses with HR.'),
  guide('Where can I check my reimbursement status?', 'Open Reimbursement List and search by claim ID or claim type. Use the status filter to find pending, approved or rejected claims.'),
  guide('How do I approve or reject a reimbursement claim?', 'In Reimbursement Approval, open Pending requests. View the claim and check the receipt, amount and expense date before choosing Approve or Reject. Find reviewed claims under Settled requests.'),
  guide('When will an approved claim be paid?', 'Use Reimbursement List to find the approved claim ID and amount. Give these details to payroll to confirm the payment date.'),
  guide('How do I export reports to PDF?', 'Under Reports, choose a report and apply your filters. Select Preview & Print PDF. In the preview, use Print for a paper copy or Download to save a file.'),
  guide('Why is the report PDF preview disabled or blocked?', 'Select Apply filters after changing the period or department. Wait for the table to update. If the preview window does not open, allow pop-ups for HRFlow and try again.'),
  guide('Why does my report show no data?', 'Check the From and To dates and department. Widen the period or select All departments, then select Apply filters again.'),
  guide('What does the Employee Report show?', 'Use Employee Report to check employee IDs, departments, positions, join dates and status for the selected filters.'),
  guide('Where can I see attendance by department?', 'Attendance Report shows employees and days with scans, plus clock-in and clock-out counts by department. For your own times, open Attendance Record.'),
  guide('Where can I see approved leave days?', 'Leave Report groups requests by leave type and shows approved and pending counts and approved days.'),
  guide('Where can I see payroll totals?', 'Payroll Report shows employee counts, gross payroll, deductions and net payroll by department in RM.'),
  guide('Where can I see approved OT hours?', 'Overtime Report shows request counts by status and approved hours by department for the chosen period.'),
  guide('Where can I see total approved reimbursement expenses?', 'Reimbursement Report lists claim counts by status and approved amounts in RM by department.'),
  guide('How do I add an employee?', 'Open Add Employee, complete the identity and employment details, assign a department and set the initial password. Check the employee ID and work email before saving.'),
  guide('How do I edit an employee’s job or department?', 'In All Employees, search for the employee. Select the pencil icon, update their work details and save. Check the new department’s permissions if you move someone.'),
  guide('How can an administrator reset an employee password?', 'Verify the employee’s identity. Open All Employees, find the correct employee ID and select Reset password. Resetting signs the employee out on all devices.'),
  guide('What happens after an employee’s end date?', 'HRFlow automatically revokes access after the employment end date. Check the employee’s details in All Employees if access ended unexpectedly.'),
  guide('How do I create a department?', 'Open Create Department, enter its code and name and complete the department details. Check All Departments after saving and assign page permissions.'),
  guide('Where can I find all departments and department heads?', 'Open All Departments and find the department. Check Department head or ask HR if no head has been assigned.'),
  guide('How do I manage department permissions?', 'Open Manage Permission, then select Add Permission or the pencil beside a department. Choose the pages and select Save permission. Only administrators can change Management access. Everyone has Dashboard, Settings and Help and Support.'),
  guide('How do I check the audit trail and IP address?', 'Open Audit Trail, search for activity and filter by module. Review the time in MYT, user, action, target and recorded IP address. Use Load more for earlier entries.'),
  guide('How do I export the audit log?', 'Apply the required search and module filters in Audit Trail, then select Export log to download a CSV file.'),
]

const ignored = new Set('a an the i me my can do does to how where what is are for of or and on in it you hrflow why please this with from if have want need get find check see show about'.split(' '))

function words(text: string) {
  return (text.toLowerCase().match(/[a-z0-9]+/g) ?? []).map(word => word.replace(/^(report|permission|employee|department|payslip|claim|request|approval|record|session)s$/, '$1'))
}

const index = guides.map(item => ({
  item,
  title: words(item.question),
  tags: words(item.keywords),
  body: words(item.answer),
}))

export function searchHelp(query: string) {
  const input = query.trim().toLowerCase()
  if (!input) return starterGuides
  const exact = guides.find(item => item.question.toLowerCase() === input)
  if (exact) return [exact]

  const terms = [...new Set(words(input).filter(word => !ignored.has(word)))]
  if (!terms.length) return []
  return index.map(({ item, title, tags, body }) => {
    let score = 0
    let matches = 0
    for (const term of terms) {
      const match = (word: string) => term.length <= 2 ? word === term : word.startsWith(term)
      const weight = title.some(match) ? 4 : tags.some(match) ? 3 : body.some(match) ? 1 : 0
      if (weight) matches++
      score += weight
    }
    return { item, score, matches }
  }).filter(result => result.matches >= Math.ceil(terms.length * 0.7))
    .sort((a, b) => b.matches - a.matches || b.score - a.score)
    .map(result => result.item)
}
