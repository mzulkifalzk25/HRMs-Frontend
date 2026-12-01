// HR employee-record sheet import (D-104, HR only). The sheet HR already keeps is uploaded as-is:
// the server finds the columns by their headers, ignores sensitive ones (ID card, address, bank,
// documents), and creates records WITHOUT login accounts. Preview first (nothing changes), then
// import; accounts are created afterwards with one click (D-103).
import { CircleCheck, FileSpreadsheet, Upload } from 'lucide-react'
import { useId, useState } from 'react'
import { Link } from 'react-router'
import { NativeSelect } from '@/components/forms/native-select'
import { PageHeader } from '@/components/shared/page-header'
import { SectionCard } from '@/components/shared/section-card'
import { StatusBadge, type StatusTone } from '@/components/shared/status-badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useDepartments } from '@/features/organization'
import { userMessage } from '@/services/api'
import { useImportRecords } from '../api/use-employees'
import { CreateAccountsButton } from '../components/create-accounts-button'
import type { RecordImportResult, RecordImportRow } from '../schemas/employee.schema'

const MAX_BYTES = 10 * 1024 * 1024

const ACTION_TONES: Record<RecordImportRow['action'], StatusTone> = {
  create: 'success',
  skip: 'neutral',
  error: 'danger',
}
const ACTION_LABELS: Record<RecordImportRow['action'], string> = {
  create: 'Create',
  skip: 'Skip',
  error: 'Error',
}

function fileProblem(file: File | null): string | null {
  if (!file) return 'Choose the Excel file to import.'
  if (!/\.(xlsx|xls)$/i.test(file.name)) return 'Choose an Excel file (.xlsx or .xls).'
  if (file.size === 0) return 'The file is empty.'
  if (file.size > MAX_BYTES) return 'The file is larger than 10 MB.'
  return null
}

function ResultTable({ result }: { result: RecordImportResult }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <caption className="sr-only">Result for each row of the sheet</caption>
        <thead>
          <tr className="border-b text-left text-xs text-muted-foreground">
            <th scope="col" className="py-2 pr-3 font-medium">
              Row
            </th>
            <th scope="col" className="py-2 pr-3 font-medium">
              Result
            </th>
            <th scope="col" className="py-2 pr-3 font-medium">
              Person
            </th>
            <th scope="col" className="py-2 font-medium">
              Details
            </th>
          </tr>
        </thead>
        <tbody>
          {result.rows.map((row) => (
            <tr key={row.row} className="border-b last:border-0 align-top">
              <td className="py-2 pr-3 tabular-nums">{row.row}</td>
              <td className="py-2 pr-3">
                <StatusBadge tone={ACTION_TONES[row.action]}>
                  {ACTION_LABELS[row.action]}
                </StatusBadge>
              </td>
              <td className="py-2 pr-3 break-all">{row.key}</td>
              <td className="py-2 text-muted-foreground">{row.messages.join(' ')}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export function EmployeeImportPage() {
  const ids = { file: useId(), department: useId() }
  const departments = useDepartments()
  const importRecords = useImportRecords()
  const [file, setFile] = useState<File | null>(null)
  const [departmentId, setDepartmentId] = useState('')
  const [problem, setProblem] = useState<string | null>(null)
  const [preview, setPreview] = useState<RecordImportResult | null>(null)
  const [done, setDone] = useState<RecordImportResult | null>(null)

  function run(dryRun: boolean) {
    const issue = fileProblem(file)
    setProblem(issue)
    if (issue || !file) return
    importRecords.mutate(
      { file, dryRun, departmentId: departmentId || null },
      {
        onSuccess: (result) => (dryRun ? setPreview(result) : setDone(result)),
        onError: (error) => setProblem(userMessage(error)),
      },
    )
  }

  function reset() {
    setFile(null)
    setPreview(null)
    setDone(null)
    setProblem(null)
  }

  if (done) {
    return (
      <div className="space-y-6">
        <PageHeader title="Import HR sheet" />
        <SectionCard title="Import finished">
          <p role="status" className="mb-4 flex items-start gap-3 text-sm">
            <CircleCheck aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-success" />
            {done.summary.create} employee record(s) created, {done.summary.skip} skipped,{' '}
            {done.summary.error} with errors. Nobody has been emailed yet.
          </p>
          <div className="flex flex-wrap gap-2">
            <CreateAccountsButton
              variant="default"
              input={{ allWithoutAccount: true }}
              label="Create accounts"
              description="Everyone who has no login yet gets an email with their login email and a temporary password. They choose their own password when they first sign in."
            />
            <Button variant="outline" asChild>
              <Link to="/employees?account=none">Choose people in the directory</Link>
            </Button>
            <Button variant="ghost" onClick={reset}>
              Import another sheet
            </Button>
          </div>
        </SectionCard>
        {done.summary.error > 0 ? (
          <SectionCard
            title="Rows to fix"
            description="Correct these rows in the sheet and upload it again: people already imported are skipped."
          >
            <ResultTable
              result={{ ...done, rows: done.rows.filter((r) => r.action === 'error') }}
            />
          </SectionCard>
        ) : null}
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Import HR sheet"
        description="Create employee records from your HR Excel sheet. Accounts are created afterwards, when you choose."
      />
      <SectionCard
        title="1. Choose the sheet"
        description="Needed columns: Full Name, Email (Assigned Email), Designation, Joining date. Emp.ID and Status are used when present. ID card numbers, documents, addresses and bank details are ignored and never stored."
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor={ids.file}>Excel file</Label>
            <Input
              id={ids.file}
              type="file"
              accept=".xlsx,.xls"
              aria-invalid={Boolean(problem)}
              onChange={(event) => {
                setFile(event.target.files?.[0] ?? null)
                setPreview(null)
                setProblem(null)
              }}
            />
            <p className="text-xs text-muted-foreground">
              .xlsx or .xls, up to 10 MB and 5,000 rows.
            </p>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor={ids.department}>Department for everyone (optional)</Label>
            <NativeSelect
              id={ids.department}
              placeholder="No department"
              value={departmentId}
              options={(departments.data ?? [])
                .filter((d) => d.status === 'active')
                .map((d) => ({ value: d.id, label: d.name }))}
              onChange={(event) => {
                setDepartmentId(event.target.value)
                setPreview(null)
              }}
            />
            <p className="text-xs text-muted-foreground">
              Used for rows without a department column. You can change departments later.
            </p>
          </div>
        </div>
        {problem ? (
          <p role="alert" className="mt-4 text-sm text-destructive">
            {problem}
          </p>
        ) : null}
        <div className="mt-4 flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => run(true)} disabled={importRecords.isPending}>
            <FileSpreadsheet aria-hidden="true" />
            {importRecords.isPending && !preview ? 'Checking…' : 'Preview'}
          </Button>
        </div>
      </SectionCard>

      {preview ? (
        <SectionCard
          title="2. Check and import"
          description={`${preview.summary.create} to create, ${preview.summary.skip} to skip, ${preview.summary.error} with errors${preview.summary.designationsCreated ? `, ${preview.summary.designationsCreated} new designation(s)` : ''}. Nothing has been changed yet.`}
        >
          <ResultTable result={preview} />
          <div className="mt-4">
            <Button
              onClick={() => run(false)}
              disabled={importRecords.isPending || preview.summary.create === 0}
            >
              <Upload aria-hidden="true" />
              {importRecords.isPending
                ? 'Importing…'
                : `Import ${preview.summary.create} employee${preview.summary.create === 1 ? '' : 's'}`}
            </Button>
          </div>
        </SectionCard>
      ) : null}
    </div>
  )
}
