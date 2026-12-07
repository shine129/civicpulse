import { useState } from 'react';
import {
  Building2,
  CheckCircle2,
  ImagePlus,
  Lock,
  Send,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastProvider';
import {
  assignIssueToDepartment,
  setResolutionEvidence,
  updateIssueStatus,
  uploadIssueImage,
  validateImageFile,
} from '@/lib/api';
import { STATUS_FLOW, STATUS_META } from '@/lib/constants';
import type { Department, IssueStatus, IssueWithMeta } from '@/lib/types';
import { cn, safeErrorMessage } from '@/lib/utils';
import { Button } from '@/components/ui/Button';
import { Field, Select, Textarea } from '@/components/ui/Form';
import { ConfirmDialog } from '@/components/ui/Modal';
import { Card } from '@/components/ui/Primitives';

function nextStatus(current: IssueStatus): IssueStatus {
  const index = STATUS_FLOW.indexOf(current);
  return STATUS_FLOW[Math.min(index + 1, STATUS_FLOW.length - 1)] ?? 'under_review';
}

export function OfficerActions({
  issue,
  departments,
  onUpdated,
}: {
  issue: IssueWithMeta;
  departments: Department[];
  onUpdated: () => Promise<void> | void;
}) {
  const { user, profile, isAdmin, isStaff } = useAuth();
  const toast = useToast();
  const [status, setStatus] = useState<IssueStatus>(
    isAdmin ? nextStatus(issue.status) : issue.status === 'resolved' ? 'resolved' : 'in_progress',
  );
  const [remarks, setRemarks] = useState('');
  const [saving, setSaving] = useState(false);
  const [assigning, setAssigning] = useState(false);
  const [departmentId, setDepartmentId] = useState(issue.assigned_department ?? '');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [evidenceUploading, setEvidenceUploading] = useState(false);

  const staffStatuses: IssueStatus[] = ['in_progress', 'resolved'];
  const allowedStatuses = isAdmin ? STATUS_FLOW : staffStatuses;

  async function applyStatus() {
    if (!status) return;
    setSaving(true);
    try {
      await updateIssueStatus({
        issueId: issue.id,
        status,
        remarks,
        departmentId: departmentId || null,
      });
      setConfirmOpen(false);
      setRemarks('');
      toast.success('Issue updated', `Status is now “${STATUS_META[status].label}”. The reporter was notified.`);
      await onUpdated();
    } catch (caught) {
      toast.error('Could not update the issue', safeErrorMessage(caught));
    } finally {
      setSaving(false);
    }
  }

  function handleSubmit() {
    if (status === 'resolved') {
      setConfirmOpen(true);
      return;
    }
    void applyStatus();
  }

  async function handleAssign() {
    if (!departmentId) {
      toast.error('Choose a department first');
      return;
    }
    setAssigning(true);
    try {
      await assignIssueToDepartment(issue.id, departmentId);
      toast.success('Department assigned', 'The department staff can now see this work order.');
      await onUpdated();
    } catch (caught) {
      toast.error('Could not assign the department', safeErrorMessage(caught));
    } finally {
      setAssigning(false);
    }
  }

  async function handleEvidence(file: File | null) {
    if (!file || !user) return;
    const validationError = validateImageFile(file);
    if (validationError) {
      toast.error('Invalid image', validationError);
      return;
    }
    setEvidenceUploading(true);
    try {
      const url = await uploadIssueImage(file, user.id);
      await setResolutionEvidence(issue.id, url);
      toast.success('Resolution evidence uploaded');
      await onUpdated();
    } catch (caught) {
      toast.error('Could not upload evidence', safeErrorMessage(caught));
    } finally {
      setEvidenceUploading(false);
    }
  }

  return (
    <Card className="overflow-hidden">
      <div className="flex items-center gap-2 border-b border-slate-100 bg-navy px-5 py-3.5 text-white">
        <ShieldCheck className="h-4 w-4 text-teal-300" />
        <h2 className="text-sm font-bold">Officer actions</h2>
        <span className="ml-auto rounded-full bg-white/10 px-2 py-0.5 text-[10.5px] font-bold uppercase tracking-wide text-teal-300">
          {isAdmin ? 'Administrator' : 'Department staff'}
        </span>
      </div>

      <div className="space-y-5 p-5">
        <div>
          <p className="text-[12px] font-semibold uppercase tracking-wide text-ink-muted">Department</p>
          <div className="mt-2 flex flex-col gap-2 sm:flex-row">
            <Select
              value={departmentId}
              onChange={(event) => setDepartmentId(event.target.value)}
              aria-label="Assigned department"
              disabled={!isAdmin}
            >
              <option value="">Not assigned</option>
              {departments.map((department) => (
                <option key={department.id} value={department.id}>
                  {department.name}
                </option>
              ))}
            </Select>
            {isAdmin ? (
              <Button
                type="button"
                variant="outline"
                onClick={handleAssign}
                loading={assigning}
                disabled={!departmentId || departmentId === issue.assigned_department}
                className="shrink-0"
              >
                <Building2 className="h-4 w-4" /> Assign
              </Button>
            ) : (
              <span className="inline-flex h-11 shrink-0 items-center gap-1.5 rounded-xl bg-slate-50 px-3 text-[12px] font-medium text-slate-500">
                <Lock className="h-3.5 w-3.5" /> Admin only
              </span>
            )}
          </div>
          {isStaff && !profile?.department_id ? (
            <p className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-[12px] text-amber-800">
              You are not linked to a department yet. Ask an administrator to assign your department.
            </p>
          ) : null}
        </div>

        <div className="rounded-xl border border-slate-200 bg-surface p-4">
          <Field label="Update status" htmlFor="next-status">
            <Select
              id="next-status"
              value={status}
              onChange={(event) => setStatus(event.target.value as IssueStatus)}
            >
              {allowedStatuses.map((option) => (
                <option key={option} value={option}>
                  {STATUS_META[option].label}
                </option>
              ))}
            </Select>
          </Field>
          <div className="mt-3">
            <Field label="Official remark" htmlFor="remarks" hint="Visible to the reporter and the public.">
              <Textarea
                id="remarks"
                rows={3}
                maxLength={1000}
                value={remarks}
                onChange={(event) => setRemarks(event.target.value)}
                placeholder="e.g. Site inspected, work order issued to the roads division…"
                className="min-h-[88px]"
              />
            </Field>
          </div>
          <div className="mt-3 flex items-center justify-between gap-3">
            <p className="text-[11.5px] text-ink-muted">
              Current: <span className="font-semibold text-heading">{STATUS_META[issue.status].label}</span>
            </p>
            <Button type="button" size="sm" onClick={handleSubmit} loading={saving}>
              <Send className="h-3.5 w-3.5" /> Update issue
            </Button>
          </div>
        </div>

        <div>
          <p className="text-[12px] font-semibold uppercase tracking-wide text-ink-muted">
            Resolution evidence
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            {issue.resolution_image_url ? (
              <img
                src={issue.resolution_image_url}
                alt="Resolution evidence"
                className="h-16 w-24 rounded-lg object-cover ring-1 ring-slate-200"
              />
            ) : (
              <span className="grid h-16 w-24 place-items-center rounded-lg bg-slate-100 text-slate-400">
                <ImagePlus className="h-5 w-5" />
              </span>
            )}
            <label
              className={cn(
                'inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-card px-3.5 text-[13px] font-semibold text-heading transition hover:border-brand-300 hover:bg-brand-50/60',
                evidenceUploading && 'pointer-events-none opacity-60',
              )}
            >
              <Upload className="h-3.5 w-3.5" />
              {evidenceUploading ? 'Uploading…' : issue.resolution_image_url ? 'Replace photo' : 'Upload photo'}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={(event) => void handleEvidence(event.target.files?.[0] ?? null)}
              />
            </label>
          </div>
          <p className="mt-2 text-[11.5px] leading-relaxed text-ink-muted">
            Photos of completed work give citizens verifiable proof of the fix.
          </p>
        </div>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={applyStatus}
        title="Mark this issue as resolved?"
        description={
          <>
            <span className="mb-2 flex items-center gap-2 rounded-lg bg-emerald-50 p-2.5 text-[12.5px] text-emerald-800">
              <CheckCircle2 className="h-4 w-4" /> The reporter receives a resolution notification.
            </span>
            This closes the report and records the change in the public status history. Make sure the work
            is actually complete{issue.resolution_image_url ? '' : ' — no resolution photo has been uploaded yet'}.
          </>
        }
        confirmLabel="Mark resolved"
        loading={saving}
      />
    </Card>
  );
}
