export type RbacPermissionSeed = {
  moduleId: 'yt_ams' | 'hr_talent' | 'platform' | 'raydar'
  permissionKey: string
  description: string
}

export type RbacRoleSeed = {
  moduleId: 'yt_ams' | 'hr_talent' | 'platform' | 'raydar'
  roleName: string
  displayName: string
  description: string
  permissionKeys: string[]
}

export const RBAC_PERMISSIONS: RbacPermissionSeed[] = [
  { moduleId: 'yt_ams', permissionKey: 'yt.read.channel', description: 'View channel list, stats, metrics time-series' },
  { moduleId: 'yt_ams', permissionKey: 'yt.write.channel', description: 'Connect/disconnect YouTube channels, manage OAuth tokens' },
  { moduleId: 'yt_ams', permissionKey: 'yt.read.video', description: 'View video stats, trend scores' },
  { moduleId: 'yt_ams', permissionKey: 'yt.read.song', description: 'View song catalog, leaderboard, song analytics & forecasts' },
  { moduleId: 'yt_ams', permissionKey: 'yt.read.ugc', description: 'View Content ID claims, UGC creators, UGC videos, revenue' },
  { moduleId: 'yt_ams', permissionKey: 'yt.read.competitor', description: 'View competitor channels, benchmarks, time-series metrics' },
  { moduleId: 'yt_ams', permissionKey: 'yt.write.competitor', description: 'Add, remove, approve competitor channels for tracking' },
  { moduleId: 'yt_ams', permissionKey: 'yt.read.dashboard', description: 'View overview dashboard (summary KPIs only)' },
  { moduleId: 'yt_ams', permissionKey: 'yt.read.dashboard.detail', description: 'Full drill-down into all dashboard tabs and charts' },
  { moduleId: 'yt_ams', permissionKey: 'yt.read.chat', description: 'List chat sessions, read message history' },
  { moduleId: 'yt_ams', permissionKey: 'yt.write.chat', description: 'Create sessions, send messages, pin/rename sessions' },
  { moduleId: 'yt_ams', permissionKey: 'yt.delete.chat', description: 'Hard-delete chat sessions and messages' },
  { moduleId: 'yt_ams', permissionKey: 'yt.read.report', description: 'View report templates, list runs, download completed PDFs' },
  { moduleId: 'yt_ams', permissionKey: 'yt.write.report', description: 'Create/edit report templates, trigger manual runs' },
  { moduleId: 'yt_ams', permissionKey: 'yt.receive.report', description: 'Receive scheduled report emails (passive — no UI action)' },
  { moduleId: 'yt_ams', permissionKey: 'yt.export.data', description: 'Download CSV/XLSX/PDF exports (channels, songs, UGC claims)' },
  { moduleId: 'yt_ams', permissionKey: 'yt.read.agent', description: 'View agent health dashboard, run history, alerts' },
  { moduleId: 'yt_ams', permissionKey: 'yt.write.agent', description: 'Start/stop agents, acknowledge alerts' },
  { moduleId: 'yt_ams', permissionKey: 'yt.write.agent.config', description: 'Modify agent schedules, thresholds, parameters' },
  { moduleId: 'yt_ams', permissionKey: 'yt.read.agent.log', description: 'Access detailed agent execution logs' },
  { moduleId: 'hr_talent', permissionKey: 'hr.read.position', description: 'View position list and detail' },
  { moduleId: 'hr_talent', permissionKey: 'hr.write.position', description: 'Create, update, close/pause positions' },
  { moduleId: 'hr_talent', permissionKey: 'hr.write.position.assign', description: 'Assign HR users to positions' },
  { moduleId: 'hr_talent', permissionKey: 'hr.write.position.prompt', description: 'Use AI prompt-to-JD extraction flow' },
  { moduleId: 'hr_talent', permissionKey: 'hr.read.candidate', description: 'View candidate list, detail, AI scores, flags, recommendations' },
  { moduleId: 'hr_talent', permissionKey: 'hr.read.candidate.contact', description: 'View PII — email, phone, LinkedIn URL (DPDP-scoped)' },
  { moduleId: 'hr_talent', permissionKey: 'hr.write.candidate', description: 'Edit HR fields: CTC, notes, interest level, call date' },
  { moduleId: 'hr_talent', permissionKey: 'hr.write.candidate.bulk', description: 'Bulk shortlist, drop, send email to candidates' },
  { moduleId: 'hr_talent', permissionKey: 'hr.write.candidate.stage', description: 'Move candidates through pipeline stages' },
  { moduleId: 'hr_talent', permissionKey: 'hr.read.sourcing', description: 'View sourcing job status, history, SSE progress stream' },
  { moduleId: 'hr_talent', permissionKey: 'hr.write.sourcing', description: 'Trigger sourcing runs (LinkedIn + Naukri)' },
  { moduleId: 'hr_talent', permissionKey: 'hr.read.interview', description: 'View scheduled interviews' },
  { moduleId: 'hr_talent', permissionKey: 'hr.write.interview', description: 'Schedule, reschedule, cancel interviews' },
  { moduleId: 'hr_talent', permissionKey: 'hr.write.interview.feedback', description: 'Request feedback from interviewers' },
  { moduleId: 'hr_talent', permissionKey: 'hr.read.interview.feedback', description: 'View submitted feedback & AI summaries' },
  { moduleId: 'hr_talent', permissionKey: 'hr.write.share', description: 'Create token-based candidate share links for colleagues' },
  { moduleId: 'hr_talent', permissionKey: 'hr.read.share', description: 'View share history and colleague selections' },
  { moduleId: 'hr_talent', permissionKey: 'hr.read.negotiation', description: 'View CTC negotiation thread' },
  { moduleId: 'hr_talent', permissionKey: 'hr.write.negotiation', description: 'Add offers, counter-offers, notes to negotiation' },
  { moduleId: 'hr_talent', permissionKey: 'hr.read.email', description: 'View email templates and send logs' },
  { moduleId: 'hr_talent', permissionKey: 'hr.write.email', description: 'Send outreach, JD, rejection, interview invite emails' },
  { moduleId: 'hr_talent', permissionKey: 'hr.write.email.template', description: 'Create/edit reusable email templates' },
  { moduleId: 'hr_talent', permissionKey: 'hr.read.agent', description: 'View HR agent health, run history' },
  { moduleId: 'hr_talent', permissionKey: 'hr.write.agent', description: 'Start/stop HR sourcing/scoring agents' },
  { moduleId: 'hr_talent', permissionKey: 'hr.write.agent.config', description: 'Modify HR agent parameters and thresholds' },
  { moduleId: 'platform', permissionKey: 'platform.read.audit', description: 'View audit logs across all modules' },
  { moduleId: 'platform', permissionKey: 'platform.read.user', description: 'View user list and details' },
  { moduleId: 'platform', permissionKey: 'platform.write.user', description: 'Create, update, suspend, activate, delete users' },
  { moduleId: 'platform', permissionKey: 'platform.write.role', description: 'Assign and revoke roles to/from users' },
  { moduleId: 'platform', permissionKey: 'platform.write.channel.access', description: 'Manage per-user YouTube channel ACLs' },
  { moduleId: 'platform', permissionKey: 'platform.read.health', description: 'View system health dashboard' },
  { moduleId: 'platform', permissionKey: 'platform.admin', description: 'Full superadmin — bypasses all permission checks' },
  { moduleId: 'raydar', permissionKey: 'raydar.read.home', description: 'View Raydar home dashboard' },
  { moduleId: 'raydar', permissionKey: 'raydar.write.home', description: 'Create or update Raydar home workflows' },
  { moduleId: 'raydar', permissionKey: 'raydar.read.library', description: 'View content library' },
  { moduleId: 'raydar', permissionKey: 'raydar.write.library', description: 'Create or update content library data' },
  { moduleId: 'raydar', permissionKey: 'raydar.read.trends', description: 'View trends dashboards' },
  { moduleId: 'raydar', permissionKey: 'raydar.write.trends', description: 'Create or update trends workflows' },
  { moduleId: 'raydar', permissionKey: 'raydar.read.tv', description: 'View TV mode' },
  { moduleId: 'raydar', permissionKey: 'raydar.write.tv', description: 'Create or update TV mode content' },
  { moduleId: 'raydar', permissionKey: 'raydar.read.admin', description: 'View Raydar admin workspace' },
  { moduleId: 'raydar', permissionKey: 'raydar.write.admin', description: 'Modify Raydar admin settings' },
]

export const RBAC_ROLES: RbacRoleSeed[] = [
  {
    moduleId: 'yt_ams',
    roleName: 'yt.super_admin',
    displayName: 'YT Super Admin',
    description: 'Head of Digital / CTO / Platform Owner',
    permissionKeys: [
      'yt.read.channel', 'yt.write.channel', 'yt.read.video', 'yt.read.song',
      'yt.read.ugc', 'yt.read.competitor', 'yt.write.competitor',
      'yt.read.dashboard', 'yt.read.dashboard.detail',
      'yt.read.chat', 'yt.write.chat', 'yt.delete.chat',
      'yt.read.report', 'yt.write.report', 'yt.receive.report',
      'yt.export.data',
      'yt.read.agent', 'yt.write.agent', 'yt.write.agent.config', 'yt.read.agent.log',
      'platform.read.audit', 'platform.read.health',
    ],
  },
  {
    moduleId: 'yt_ams',
    roleName: 'yt.admin',
    displayName: 'YT Admin',
    description: 'YouTube Team Lead / Content Operations Manager',
    permissionKeys: [
      'yt.read.channel', 'yt.write.channel', 'yt.read.video', 'yt.read.song',
      'yt.read.ugc', 'yt.read.competitor', 'yt.write.competitor',
      'yt.read.dashboard', 'yt.read.dashboard.detail',
      'yt.read.chat', 'yt.write.chat', 'yt.delete.chat',
      'yt.read.report', 'yt.write.report',
      'yt.read.agent', 'yt.write.agent',
    ],
  },
  {
    moduleId: 'yt_ams',
    roleName: 'yt.analyst',
    displayName: 'YT Analyst',
    description: 'Data Analyst / Content Strategist',
    permissionKeys: [
      'yt.read.channel', 'yt.read.video', 'yt.read.song', 'yt.read.ugc',
      'yt.read.competitor',
      'yt.read.dashboard', 'yt.read.dashboard.detail',
      'yt.read.chat', 'yt.write.chat',
      'yt.read.report', 'yt.receive.report',
      'yt.export.data',
    ],
  },
  {
    moduleId: 'yt_ams',
    roleName: 'yt.viewer',
    displayName: 'YT Viewer',
    description: 'Label Partners / External Stakeholders / Executives',
    permissionKeys: ['yt.read.channel', 'yt.read.video', 'yt.read.dashboard', 'yt.receive.report'],
  },
  {
    moduleId: 'yt_ams',
    roleName: 'yt.agent_ops',
    displayName: 'YT Agent Ops',
    description: 'DevOps / ML Ops / Agent Infrastructure Team',
    permissionKeys: [
      'yt.read.agent', 'yt.write.agent', 'yt.write.agent.config', 'yt.read.agent.log',
      'platform.read.health',
    ],
  },
  {
    moduleId: 'hr_talent',
    roleName: 'hr.admin',
    displayName: 'HR Admin',
    description: 'HR Head / CHRO',
    permissionKeys: [
      'hr.read.position', 'hr.write.position', 'hr.write.position.assign', 'hr.write.position.prompt',
      'hr.read.candidate', 'hr.read.candidate.contact', 'hr.write.candidate', 'hr.write.candidate.bulk', 'hr.write.candidate.stage',
      'hr.read.sourcing', 'hr.write.sourcing',
      'hr.read.interview', 'hr.write.interview', 'hr.write.interview.feedback', 'hr.read.interview.feedback',
      'hr.write.share', 'hr.read.share',
      'hr.read.negotiation', 'hr.write.negotiation',
      'hr.read.email', 'hr.write.email', 'hr.write.email.template',
      'hr.read.agent', 'hr.write.agent', 'hr.write.agent.config',
    ],
  },
  {
    moduleId: 'hr_talent',
    roleName: 'hr.recruiter',
    displayName: 'HR Recruiter',
    description: 'Recruiter / Talent Acquisition Specialist',
    permissionKeys: [
      'hr.read.position', 'hr.write.position', 'hr.write.position.prompt',
      'hr.read.candidate', 'hr.read.candidate.contact', 'hr.write.candidate', 'hr.write.candidate.bulk', 'hr.write.candidate.stage',
      'hr.read.sourcing', 'hr.write.sourcing',
      'hr.read.interview', 'hr.write.interview', 'hr.write.interview.feedback', 'hr.read.interview.feedback',
      'hr.write.share', 'hr.read.share',
      'hr.read.negotiation', 'hr.write.negotiation',
      'hr.read.email', 'hr.write.email',
    ],
  },
  {
    moduleId: 'hr_talent',
    roleName: 'hr.hiring_manager',
    displayName: 'HR Hiring Manager',
    description: 'Department Head / Hiring Manager requesting the position',
    permissionKeys: [
      'hr.read.position',
      'hr.read.candidate', 'hr.write.candidate.stage',
      'hr.read.interview', 'hr.read.interview.feedback',
      'hr.read.share',
      'hr.read.negotiation',
    ],
  },
  {
    moduleId: 'hr_talent',
    roleName: 'hr.interviewer',
    displayName: 'HR Interviewer',
    description: 'Panel Interviewer (any internal employee)',
    permissionKeys: ['hr.read.candidate', 'hr.read.interview', 'hr.read.interview.feedback'],
  },
  {
    moduleId: 'hr_talent',
    roleName: 'hr.agent_ops',
    displayName: 'HR Agent Ops',
    description: 'ML Ops team managing sourcing/scoring agents',
    permissionKeys: ['hr.read.agent', 'hr.write.agent', 'hr.write.agent.config', 'hr.read.sourcing'],
  },
  {
    moduleId: 'platform',
    roleName: 'platform.super_admin',
    displayName: 'Platform Super Admin',
    description: 'CTO / IT Admin — cross-module system owner',
    permissionKeys: [
      'platform.read.audit', 'platform.read.user', 'platform.write.user',
      'platform.write.role', 'platform.write.channel.access',
      'platform.read.health', 'platform.admin',
    ],
  },
  {
    moduleId: 'platform',
    roleName: 'platform.auditor',
    displayName: 'Platform Auditor',
    description: 'Compliance / Internal Audit team',
    permissionKeys: ['platform.read.audit', 'platform.read.user', 'platform.read.health'],
  },
  {
    moduleId: 'platform',
    roleName: 'platform.access.pending',
    displayName: 'Platform Access Pending',
    description: 'Internal access-state role for pending users',
    permissionKeys: [],
  },
  {
    moduleId: 'platform',
    roleName: 'platform.access.approved',
    displayName: 'Platform Access Approved',
    description: 'Internal access-state role for approved users',
    permissionKeys: [],
  },
  {
    moduleId: 'platform',
    roleName: 'platform.access.rejected',
    displayName: 'Platform Access Rejected',
    description: 'Internal access-state role for rejected users',
    permissionKeys: [],
  },
  {
    moduleId: 'raydar',
    roleName: 'raydar.home.access',
    displayName: 'Raydar Home Access',
    description: 'Internal role for Raydar home module access',
    permissionKeys: ['raydar.read.home'],
  },
  {
    moduleId: 'raydar',
    roleName: 'raydar.library.access',
    displayName: 'Raydar Library Access',
    description: 'Internal role for Raydar library module access',
    permissionKeys: ['raydar.read.library'],
  },
  {
    moduleId: 'raydar',
    roleName: 'raydar.trends.access',
    displayName: 'Raydar Trends Access',
    description: 'Internal role for Raydar trends module access',
    permissionKeys: ['raydar.read.trends'],
  },
  {
    moduleId: 'raydar',
    roleName: 'raydar.tv.access',
    displayName: 'Raydar TV Access',
    description: 'Internal role for Raydar TV module access',
    permissionKeys: ['raydar.read.tv'],
  },
  {
    moduleId: 'raydar',
    roleName: 'raydar.admin.access',
    displayName: 'Raydar Admin Access',
    description: 'Internal role for Raydar admin module access',
    permissionKeys: ['raydar.read.admin'],
  },
  {
    moduleId: 'raydar',
    roleName: 'raydar.super_admin',
    displayName: 'Raydar Super Admin',
    description: 'Internal role for full Raydar module access',
    permissionKeys: [
      'raydar.read.home', 'raydar.write.home',
      'raydar.read.library', 'raydar.write.library',
      'raydar.read.trends', 'raydar.write.trends',
      'raydar.read.tv', 'raydar.write.tv',
      'raydar.read.admin', 'raydar.write.admin',
    ],
  },
]

export const RBAC_PERMISSION_KEYS = new Set(RBAC_PERMISSIONS.map((permission) => permission.permissionKey))
export const RBAC_ROLE_NAMES = new Set(RBAC_ROLES.map((role) => role.roleName))
export const LEGACY_ADMIN_FALLBACK_ROLE = 'platform.super_admin'
export const ACCESS_STATUS_ROLE_NAMES = [
  'platform.access.pending',
  'platform.access.approved',
  'platform.access.rejected',
] as const
export const ACCESS_STATUS_ROLE_NAME_SET = new Set<string>(ACCESS_STATUS_ROLE_NAMES)
export const RAYDAR_MODULE_ROLE_BY_MODULE = {
  'raydar.home': 'raydar.home.access',
  'raydar.library': 'raydar.library.access',
  'raydar.trends': 'raydar.trends.access',
  'raydar.tv': 'raydar.tv.access',
  'raydar.admin': 'raydar.admin.access',
} as const
export const RAYDAR_MODULE_ROLE_NAMES = Object.values(RAYDAR_MODULE_ROLE_BY_MODULE)
export const INTERNAL_ROLE_NAME_SET = new Set<string>([
  ...ACCESS_STATUS_ROLE_NAMES,
  ...RAYDAR_MODULE_ROLE_NAMES,
])
