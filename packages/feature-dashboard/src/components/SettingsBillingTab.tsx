import React, { useState } from 'react';
import { Download, FileSpreadsheet, ShieldAlert, Trash2 } from 'lucide-react';
import {
  BillingPlanCatalogItem,
  BillingPlanTier,
  BusinessSettings,
  DeliveryChannel,
  SubscriptionSummary,
  TeamMemberItem,
  UpdateBusinessSettingsInput,
} from '@vouchflow/core-domain';
import {
  Card,
  OutlinePillButton,
  PrimaryPillButton,
  StatusBadge,
} from '@vouchflow/core-ui';

export interface SettingsBillingTabProps {
  settings: BusinessSettings;
  subscription: SubscriptionSummary | null;
  plans: BillingPlanCatalogItem[];
  isSubmitting: boolean;
  isSuspended?: boolean;
  canManageTeam?: boolean;
  teamMembers?: TeamMemberItem[];
  onInviteTeamMember?: (payload: { name: string; email: string }) => Promise<void>;
  onRemoveTeamMember?: (userId: string) => Promise<void>;
  onSaveSettings: (payload: UpdateBusinessSettingsInput) => Promise<void>;
  onUpgradePlan: (plan: BillingPlanTier) => Promise<void>;
  onDownloadRequestsCsv: () => Promise<void>;
  onDownloadCustomersCsv: () => Promise<void>;
  onExportComplianceData: () => Promise<void>;
  onDeleteBusinessAccount: (payload: {
    confirmBusinessName: string;
    password: string;
  }) => Promise<void>;
}

export function SettingsBillingTab({
  settings,
  subscription,
  plans,
  isSubmitting,
  isSuspended = false,
  canManageTeam = true,
  teamMembers = [],
  onInviteTeamMember,
  onRemoveTeamMember,
  onSaveSettings,
  onUpgradePlan,
  onDownloadRequestsCsv,
  onDownloadCustomersCsv,
  onExportComplianceData,
  onDeleteBusinessAccount,
}: SettingsBillingTabProps) {
  const [name, setName] = useState(settings.name);
  const [staffName, setStaffName] = useState("");
  const [staffEmail, setStaffEmail] = useState("");
  const [reviewUrl, setReviewUrl] = useState(settings.reviewUrl);
  const [defaultChannel, setDefaultChannel] = useState<DeliveryChannel>(
    settings.defaultChannel
  );
  const [cooldownDays, setCooldownDays] = useState(settings.cooldownDays);
  const [messageTemplate, setMessageTemplate] = useState(
    settings.messageTemplate
  );

  const [confirmBusinessName, setConfirmBusinessName] = useState('');
  const [deletePassword, setDeletePassword] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSaveSettings({
      name: name.trim(),
      reviewUrl: reviewUrl.trim(),
      defaultChannel,
      cooldownDays,
      messageTemplate: messageTemplate.trim(),
    });
  };

  const handleDeleteSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (
      confirmBusinessName.trim() !== settings.name ||
      !deletePassword.trim()
    ) {
      return;
    }
    await onDeleteBusinessAccount({
      confirmBusinessName: confirmBusinessName.trim(),
      password: deletePassword,
    });
  };

  const usagePercent =
    subscription && subscription.monthlyLimit > 0
      ? Math.min(
          100,
          Math.round(
            (subscription.usedThisPeriod / subscription.monthlyLimit) * 100
          )
        )
      : 0;

  const canConfirmDeletion =
    confirmBusinessName.trim() === settings.name &&
    deletePassword.trim().length > 0;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <Card>
        <h2 style={{ margin: '0 0 4px', fontSize: '18px', fontWeight: 600 }}>
          Business &amp; Message Template Settings
        </h2>
        <p
          style={{
            margin: '0 0 16px',
            fontSize: '13px',
            color: 'var(--vf-text-muted-surface)',
          }}
        >
          Your message template must include the <code>{'{{link}}'}</code> placeholder.
        </p>

        <form
          onSubmit={handleSubmit}
          style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}
        >
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
              gap: '14px',
            }}
          >
            <label className="vf-auth-label">
              <span>Business name</span>
              <input
                type="text"
                className="vf-auth-input"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </label>

            <label className="vf-auth-label">
              <span>Public review destination URL</span>
              <input
                type="url"
                className="vf-auth-input"
                value={reviewUrl}
                onChange={(e) => setReviewUrl(e.target.value)}
                required
              />
            </label>

            <label className="vf-auth-label">
              <span>Default channel</span>
              <select
                className="vf-auth-input"
                value={defaultChannel}
                onChange={(e) =>
                  setDefaultChannel(e.target.value as DeliveryChannel)
                }
              >
                <option value="EMAIL">EMAIL</option>
                <option value="SMS">SMS</option>
                <option value="BOTH">BOTH</option>
              </select>
            </label>

            <label className="vf-auth-label">
              <span>Customer cooldown (days)</span>
              <input
                type="number"
                min={1}
                max={365}
                className="vf-auth-input"
                value={cooldownDays}
                onChange={(e) => setCooldownDays(Number(e.target.value) || 30)}
                required
              />
            </label>
          </div>

          <label className="vf-auth-label">
            <span>Review request message template</span>
            <textarea
              className="vf-auth-input"
              rows={3}
              value={messageTemplate}
              onChange={(e) => setMessageTemplate(e.target.value)}
              style={{ height: 'auto', padding: '10px 14px' }}
              required
            />
          </label>

          <div>
            <PrimaryPillButton type="submit" disabled={isSubmitting}>
              {isSubmitting ? 'Saving...' : 'Save Business Settings'}
            </PrimaryPillButton>
          </div>
        </form>
      </Card>

      {subscription ? (
        <Card>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: '12px',
            }}
          >
            <div>
              <h2 style={{ margin: 0, fontSize: '18px', fontWeight: 600 }}>
                Subscription &amp; Monthly Quota
              </h2>
              <p
                style={{
                  margin: '4px 0 0',
                  fontSize: '13px',
                  color: 'var(--vf-text-muted-surface)',
                }}
              >
                {subscription.usedThisPeriod} of {subscription.monthlyLimit} review requests used this period
              </p>
            </div>
            <StatusBadge
              tone={
                subscription.status === 'ACTIVE' ||
                subscription.status === 'TRIALING'
                  ? 'ok'
                  : 'warn'
              }
            >
              {subscription.plan} · {subscription.status}
            </StatusBadge>
          </div>

          <div
            style={{
              width: '100%',
              height: '8px',
              borderRadius: '9999px',
              background: 'var(--vf-surface-subtle)',
              overflow: 'hidden',
              marginBottom: '18px',
            }}
          >
            <div
              style={{
                width: `${usagePercent}%`,
                height: '100%',
                background: 'var(--vf-action)',
              }}
            />
          </div>

          {plans.length > 0 ? (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                gap: '12px',
              }}
            >
              {plans.map((planItem) => {
                const isCurrent = planItem.plan === subscription.plan;
                return (
                  <div
                    key={planItem.plan}
                    style={{
                      padding: '14px',
                      borderRadius: '14px',
                      border: '1px solid var(--vf-border-strong)',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                      gap: '10px',
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 600, fontSize: '14px' }}>
                        {planItem.name}
                      </div>
                      <div
                        style={{
                          fontSize: '12px',
                          color: 'var(--vf-text-muted-surface)',
                          marginTop: '4px',
                        }}
                      >
                        {planItem.monthlyLimit.toLocaleString()} messages / mo
                      </div>
                    </div>
                    <OutlinePillButton
                      type="button"
                      disabled={isCurrent || isSubmitting}
                      onClick={() => onUpgradePlan(planItem.plan)}
                    >
                      {isCurrent ? 'Current Plan' : `Switch to ${planItem.plan}`}
                    </OutlinePillButton>
                  </div>
                );
              })}
            </div>
          ) : null}
        </Card>
      ) : null}

      <Card>
        <h2 style={{ margin: '0 0 4px', fontSize: '18px', fontWeight: 600 }}>
          CSV Reports &amp; GDPR Data Portability
        </h2>
        <p
          style={{
            margin: '0 0 16px',
            fontSize: '13px',
            color: 'var(--vf-text-muted-surface)',
          }}
        >
          Export your review dispatch history, customer suppression list, or complete tenant GDPR JSON archive.
        </p>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
          <OutlinePillButton
            type="button"
            disabled={isSubmitting}
            onClick={() => void onDownloadRequestsCsv()}
          >
            <FileSpreadsheet size={14} />
            Download requests.csv
          </OutlinePillButton>

          <OutlinePillButton
            type="button"
            disabled={isSubmitting}
            onClick={() => void onDownloadCustomersCsv()}
          >
            <FileSpreadsheet size={14} />
            Download customers.csv
          </OutlinePillButton>

          <OutlinePillButton
            type="button"
            disabled={isSubmitting}
            onClick={() => void onExportComplianceData()}
          >
            <Download size={14} />
            Export Full GDPR Archive (JSON)
          </OutlinePillButton>
        </div>
      </Card>

      <Card>
        <h2 style={{ margin: "0 0 4px", fontSize: "16px", fontWeight: 600 }}>
          Team &amp; Staff Access
        </h2>
        <p
          style={{
            margin: "0 0 14px",
            fontSize: "13px",
            color: "var(--vf-text-muted-surface)",
          }}
        >
          Invite staff members (STAFF role) to dispatch review requests and manage customers without sharing your owner credentials.
        </p>

        {canManageTeam && onInviteTeamMember ? (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!staffName.trim() || !staffEmail.trim()) return;
              await onInviteTeamMember({
                name: staffName.trim(),
                email: staffEmail.trim(),
              });
              setStaffName("");
              setStaffEmail("");
            }}
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: "8px",
              marginBottom: "14px",
            }}
          >
            <input
              type="text"
              className="vf-auth-input"
              placeholder="Staff full name"
              value={staffName}
              onChange={(e) => setStaffName(e.target.value)}
              disabled={isSubmitting || isSuspended}
            />
            <input
              type="email"
              className="vf-auth-input"
              placeholder="staff@clinic.co.uk"
              value={staffEmail}
              onChange={(e) => setStaffEmail(e.target.value)}
              disabled={isSubmitting || isSuspended}
            />
            <PrimaryPillButton
              type="submit"
              disabled={isSubmitting || isSuspended || !staffName.trim() || !staffEmail.trim()}
            >
              Invite Staff
            </PrimaryPillButton>
          </form>
        ) : null}

        {teamMembers.length === 0 ? (
          <p
            style={{
              margin: 0,
              fontSize: "13px",
              color: "var(--vf-text-muted-surface)",
            }}
          >
            Only the primary owner account is currently active on this workspace.
          </p>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table
              style={{
                width: "100%",
                borderCollapse: "collapse",
                fontSize: "13px",
              }}
            >
              <thead>
                <tr
                  style={{
                    textAlign: "left",
                    borderBottom: "1px solid var(--vf-border-subtle)",
                    color: "var(--vf-text-muted-surface)",
                  }}
                >
                  <th style={{ padding: "8px" }}>Name</th>
                  <th style={{ padding: "8px" }}>Email</th>
                  <th style={{ padding: "8px" }}>Role</th>
                  <th style={{ padding: "8px" }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {teamMembers.map((member) => (
                  <tr
                    key={member.id}
                    style={{
                      borderBottom: "1px solid var(--vf-border-subtle)",
                    }}
                  >
                    <td style={{ padding: "8px", fontWeight: 500 }}>
                      {member.name || "Team Member"}
                    </td>
                    <td style={{ padding: "8px" }}>{member.email}</td>
                    <td style={{ padding: "8px" }}>
                      <StatusBadge tone={member.role === "OWNER" ? "ok" : "neutral"}>
                        {member.role}
                      </StatusBadge>
                    </td>
                    <td style={{ padding: "8px" }}>
                      {canManageTeam && member.role === "STAFF" && onRemoveTeamMember ? (
                        <OutlinePillButton
                          type="button"
                          disabled={isSubmitting || isSuspended}
                          onClick={() => void onRemoveTeamMember(member.id)}
                        >
                          Remove
                        </OutlinePillButton>
                      ) : (
                        <span style={{ fontSize: "12px", color: "var(--vf-text-muted-surface)" }}>
                          Primary Owner
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Card
        style={{
          borderColor: 'var(--vf-err-border)',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            color: 'var(--vf-err-text)',
            marginBottom: '6px',
          }}
        >
          <ShieldAlert size={18} />
          <h2 style={{ margin: 0, fontSize: '18px', fontWeight: 600 }}>
            Danger Zone — Permanent Business Deletion
          </h2>
        </div>

        <p
          style={{
            margin: '0 0 16px',
            fontSize: '13px',
            color: 'var(--vf-text-secondary)',
          }}
        >
          Permanently erases <strong>{settings.name}</strong>, all customers, review logs, API keys, and subscription records. This action cannot be undone.
        </p>

        <form
          onSubmit={handleDeleteSubmit}
          style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}
        >
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
              gap: '12px',
            }}
          >
            <label className="vf-auth-label">
              <span>
                Type <strong>{settings.name}</strong> to confirm
              </span>
              <input
                type="text"
                className="vf-auth-input"
                placeholder={settings.name}
                value={confirmBusinessName}
                onChange={(e) => setConfirmBusinessName(e.target.value)}
                required
              />
            </label>

            <label className="vf-auth-label">
              <span>Current owner password</span>
              <input
                type="password"
                className="vf-auth-input"
                placeholder="Enter your password"
                value={deletePassword}
                onChange={(e) => setDeletePassword(e.target.value)}
                required
              />
            </label>
          </div>

          <div>
            <button
              type="submit"
              disabled={!canConfirmDeletion || isSubmitting}
              className="vf-btn-outline"
              style={{
                borderColor: 'var(--vf-err-border)',
                color: 'var(--vf-err-text)',
                background: 'var(--vf-err-bg)',
                opacity: !canConfirmDeletion || isSubmitting ? 0.55 : 1,
              }}
            >
              <Trash2 size={14} />
              {isSubmitting
                ? 'Deleting Business...'
                : 'Permanently Delete Business Account'}
            </button>
          </div>
        </form>
      </Card>
    </div>
  );
}
