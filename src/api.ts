export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`/api${path}`, {
      ...init,
      credentials: "include",
      headers: { ...(init.body ? { "Content-Type": "application/json" } : {}), ...init.headers },
    });
  } catch {
    throw new ApiError(0, "The server is unavailable. Check that the Hope Foundation backend is running.");
  }
  if (response.status === 204) return undefined as T;
  const payload = (await response.json().catch(() => ({}))) as { detail?: string | { msg?: string }[]; message?: string };
  if (!response.ok) {
    const detail = typeof payload.detail === "string" ? payload.detail : payload.detail?.map((i) => i.msg).filter(Boolean).join(" ");
    throw new ApiError(response.status, payload.message || detail || `Request failed (${response.status}).`);
  }
  return payload as T;
}

export type AuthUser = { id: string; fullName: string; email: string; role: string };
export type Profile = { id: string; fullName: string; email: string; phone: string; location: string; about: string; skills: string[]; availability: string; communityVisible: boolean; status: string; joinedOn: string | null; role: string };
export type Stats = { hours: number; days: number; events: number; projects: number; applications: number; activeApplications: number; assignments: number };
export type Me = { profile: Profile; stats: Stats };
export type Opportunity = {
  id: string; kind: "project" | "event"; title: string; type: string; location: string; summary: string; description: string;
  startsAt: string | null; endsAt: string | null; status: string; organiser: string; skills: string[]; capacity: number | null; registered: number | null;
  myApplication?: { id: string; status: string } | null;
  myWaitlist?: { id: string; position: number } | null;
};
export type Application = { id: string; name: string; type: string; targetKind: string; targetId: string | null; status: string; appliedOn: string; updatedAt: string; motivation: string };
export type Assignment = {
  id: string; title: string; kind: string; role: string; responsibilities: string; startsOn: string | null; endsOn: string | null; startsAt: string | null; endsAt: string | null;
  location: string; status: string; group: "Current" | "Upcoming" | "Completed"; responseStatus: "Pending" | "Accepted" | "Declined"; responseAt: string | null; contactName: string; contactEmail: string | null;
};
export type AssignmentMessage = { id: string; senderRole: "Volunteer" | "Coordinator"; senderName: string; body: string; createdAt: string };
export type AssignmentUpdate = { id: string; body: string; createdAt: string; coordinatorName: string };
export type EventWaitlistEntry = { id: string; eventId: string; eventTitle: string; startsAt: string | null; volunteerName: string; volunteerEmail: string; createdAt: string; position: number };
export type CoordinatorAssignment = { id: string; volunteerName: string; title: string; kind: string; role: string; startsOn: string | null; location: string; status: string; responseStatus: "Pending" | "Accepted" | "Declined"; responseAt: string | null };
export type CoordinatorThread = { assignmentId: string; volunteerName: string; title: string; latestSenderRole: "Volunteer" | "Coordinator"; latestMessage: string; latestMessageAt: string; needsReply: boolean };
export type CoordinatorOverview = { assignments: CoordinatorAssignment[]; threads: CoordinatorThread[]; waitlist: EventWaitlistEntry[] };
export type Contributions = {
  items: { date: string; name: string; kind: string; role: string; hours: number; status: string }[];
  monthly: { month: string; hours: number }[];
  byKind: { kind: string; hours: number }[];
  summary?: { currentMonth: number; previousMonth: number; currentYear: number; previousYear: number; attendanceRate: number };
  recognitions?: { id: string; title: string; type: string; issuedOn: string | null }[];
};
export type PortalNotification = { id: string; title: string; body: string; at: string | null; read?: boolean };
export type NotificationPreferences = {
  applicationUpdates: boolean;
  assignmentUpdates: boolean;
  eventReminders: boolean;
  communityNotifications: boolean;
  inApp: boolean;
  browser: boolean;
  reminderTiming: "day-before" | "hour-before" | "both";
};
export const defaultNotificationPreferences: NotificationPreferences = {
  applicationUpdates: true,
  assignmentUpdates: true,
  eventReminders: true,
  communityNotifications: false,
  inApp: true,
  browser: false,
  reminderTiming: "day-before",
};
export type VolunteerRank = { id: string; name: string; location: string; projects: number; events: number; points: number; rank: number };
export type AssignmentFeedback = { id: string; rating: number; communication: number; comment: string; submittedAt: string };
export type CommunityComment = { id: string; authorId: string; authorName: string; body: string; createdAt: string };
export type CommunityPost = {
  id: string;
  authorId: string;
  name: string;
  place: string;
  createdAt: string;
  text: string;
  image: string | null;
  likesCount: number;
  likedByMe: boolean;
  reportedByMe: boolean;
  comments: CommunityComment[];
};
export type CommunityPerson = {
  id: string;
  name: string;
  place: string;
  skills: string[];
  initials: string;
  postCount: number;
  mutualConnections: number;
  connectionStatus: "none" | "pending_sent" | "pending_received" | "connected";
  connectionId: string | null;
};
export type CommunityConnection = { id: string; profileId: string; name: string; place: string; skills: string[]; createdAt: string };
export type CommunityConnections = { incoming: CommunityConnection[]; outgoing: CommunityConnection[]; accepted: CommunityConnection[] };
export type CommunityReport = { id: string; reason: string; createdAt: string; reporterName: string; post: CommunityPost };

export const AVAILABILITY_DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const;
export const AVAILABILITY_TIMES = ["Morning", "Afternoon", "Evening"] as const;

export function parseAvailability(availability: string | null | undefined) {
  return availability?.split(",").map((slot) => slot.trim()).filter(Boolean) ?? [];
}

export function formatAvailability(slots: string[]) {
  const selected = new Set(slots);
  return AVAILABILITY_DAYS.flatMap((day) => AVAILABILITY_TIMES.map((time) => `${day}-${time}`))
    .filter((slot) => selected.has(slot))
    .join(", ");
}

export function getAboutLineCount(about: string) {
  return about.split(/\r?\n/).filter((line) => line.trim().length > 0).length;
}

export function validateAboutMe(about: string) {
  const lines = getAboutLineCount(about);
  return lines >= 4 ? "" : "About Me is required and must contain at least 4 lines.";
}

export function getProfileCompletion(profile: Pick<Profile, "fullName" | "phone" | "location" | "about" | "skills">) {
  const completedFields = [
    profile.fullName.trim().length > 0,
    profile.phone.trim().length > 0,
    profile.location.trim().length > 0,
    getAboutLineCount(profile.about) >= 4,
    profile.skills.length > 0,
  ].filter(Boolean).length;
  return Math.round((completedFields / 5) * 100);
}

export const api = {
  me: () => request<{ user: AuthUser }>("/auth/me"),
  login: (email: string, password: string) => request<{ user: AuthUser }>("/auth/login", { method: "POST", body: JSON.stringify({ email, password }) }),
  register: (fullName: string, email: string, password: string) => request<{ user: AuthUser }>("/auth/register", { method: "POST", body: JSON.stringify({ fullName, email, password }) }),
  logout: () => request<void>("/auth/logout", { method: "POST" }),
  portalMe: () => request<Me>("/portal/me"),
  updateProfile: (body: Partial<Pick<Profile, "fullName" | "phone" | "location" | "about" | "skills" | "availability" | "communityVisible">>) => request<Profile>("/portal/me", { method: "PATCH", body: JSON.stringify(body) }),
  opportunities: (kind: "project" | "event" | "all" = "all") => request<{ items: Opportunity[] }>(`/portal/opportunities?kind=${kind}`),
  opportunity: (kind: "project" | "event", id: string) => request<Opportunity>(`/portal/opportunities/${kind}/${id}`),
  apply: (kind: "project" | "event", targetId: string, motivation = "") => request<{ id: string; status: string }>("/portal/applications", { method: "POST", body: JSON.stringify({ kind, targetId, motivation }) }),
  applications: () => request<{ items: Application[] }>("/portal/applications"),
  withdraw: (id: string) => request<void>(`/portal/applications/${id}`, { method: "DELETE" }),
  joinEventWaitlist: (eventId: string) => request<{ id: string; eventId: string; eventTitle: string; position: number }>("/portal/waitlist", { method: "POST", body: JSON.stringify({ eventId }) }),
  leaveEventWaitlist: (id: string) => request<void>(`/portal/waitlist/${encodeURIComponent(id)}`, { method: "DELETE" }),
  assignments: () => request<{ items: Assignment[] }>("/portal/assignments"),
  respondToAssignment: (id: string, response: "Accepted" | "Declined") => request<{ responseStatus: Assignment["responseStatus"]; responseAt: string }>(`/portal/assignments/${encodeURIComponent(id)}/response`, { method: "PATCH", body: JSON.stringify({ response }) }),
  assignmentMessages: (id: string) => request<{ items: AssignmentMessage[] }>(`/portal/assignments/${encodeURIComponent(id)}/messages`),
  sendAssignmentMessage: (id: string, body: string) => request<AssignmentMessage>(`/portal/assignments/${encodeURIComponent(id)}/messages`, { method: "POST", body: JSON.stringify({ body }) }),
  assignmentUpdates: (id: string) => request<{ items: AssignmentUpdate[] }>(`/portal/assignments/${encodeURIComponent(id)}/updates`),
  coordinatorOverview: () => request<CoordinatorOverview>("/portal/coordinator/overview"),
  coordinatorAssignmentMessages: (id: string) => request<{ items: AssignmentMessage[] }>(`/portal/coordinator/assignments/${encodeURIComponent(id)}/messages`),
  sendCoordinatorAssignmentMessage: (id: string, body: string) => request<AssignmentMessage>(`/portal/coordinator/assignments/${encodeURIComponent(id)}/messages`, { method: "POST", body: JSON.stringify({ body }) }),
  publishCoordinatorAssignmentUpdate: (id: string, body: string) => request<AssignmentUpdate>(`/portal/coordinator/assignments/${encodeURIComponent(id)}/updates`, { method: "POST", body: JSON.stringify({ body }) }),
  leaderboard: () => request<{ items: VolunteerRank[]; myRank: number | null }>("/portal/leaderboard"),
  submitAssignmentFeedback: (assignmentId: string, rating: number, communication: number, comment: string) =>
    request<{ id: string; submittedAt: string }>("/portal/feedback", {
      method: "POST",
      body: JSON.stringify({ assignmentId, rating, communication, comment }),
    }),
  assignmentFeedbackContext: (assignmentId: string) =>
    request<{ volunteerName: string; activityTitle: string }>(`/portal/feedback/${encodeURIComponent(assignmentId)}`),
  assignmentFeedback: (assignmentId: string) =>
    request<{ items: AssignmentFeedback[]; count: number; average: number | null }>(`/portal/assignments/${encodeURIComponent(assignmentId)}/feedback`),
  contributions: () => request<Contributions>("/portal/contributions"),
  notifications: () => request<{ items: PortalNotification[] }>("/portal/notifications"),
  notificationPreferences: () => request<NotificationPreferences>("/portal/notification-preferences"),
  updateNotificationPreferences: (preferences: NotificationPreferences) =>
    request<NotificationPreferences>("/portal/notification-preferences", { method: "PATCH", body: JSON.stringify(preferences) }),
  communityPosts: () => request<{ items: CommunityPost[] }>("/community/posts"),
  createCommunityPost: (text: string, image?: string) => request<CommunityPost>("/community/posts", { method: "POST", body: JSON.stringify({ text, image }) }),
  likeCommunityPost: (id: string) => request<{ liked: boolean }>(`/community/posts/${id}/likes`, { method: "POST" }),
  unlikeCommunityPost: (id: string) => request<void>(`/community/posts/${id}/likes`, { method: "DELETE" }),
  commentCommunityPost: (id: string, text: string) => request<CommunityComment>(`/community/posts/${id}/comments`, { method: "POST", body: JSON.stringify({ text }) }),
  reportCommunityPost: (id: string, reason: string) => request<{ id: string; status: string }>(`/community/posts/${id}/reports`, { method: "POST", body: JSON.stringify({ reason }) }),
  communityPeople: () => request<{ items: CommunityPerson[] }>("/community/people"),
  communityConnections: () => request<CommunityConnections>("/community/connections"),
  requestCommunityConnection: (profileId: string) => request<{ id: string; status: string }>("/community/connections", { method: "POST", body: JSON.stringify({ profileId }) }),
  decideCommunityConnection: (id: string, action: "accept" | "decline") => request<{ id: string; status: string }>(`/community/connections/${id}`, { method: "PATCH", body: JSON.stringify({ action }) }),
  markCommunityNotifications: (ids: string[], isRead: boolean) => request<{ updated: number }>("/community/notifications/read", { method: "PATCH", body: JSON.stringify({ ids: ids.map((id) => id.replace(/^community-/, "")), isRead }) }),
  moderationReports: () => request<{ items: CommunityReport[] }>("/community/admin/reports"),
  decideCommunityReport: (id: string, action: "dismiss" | "remove", note = "") => request<{ id: string; status: string }>(`/community/admin/reports/${id}/decision`, { method: "POST", body: JSON.stringify({ action, note }) }),
};

export const tones = { Pending: "info", "Under review": "warning", Approved: "success", Rejected: "danger" } as const;
export const toneFor = (status: string) => (tones as Record<string, "info" | "warning" | "success" | "danger">)[status] ?? "neutral";

export function fmtDate(iso: string | null | undefined, opts: Intl.DateTimeFormatOptions = { day: "numeric", month: "short", year: "numeric" }) {
  if (!iso) return "TBC";
  const d = new Date(iso.length === 10 ? `${iso}T00:00:00` : iso);
  return Number.isNaN(d.getTime()) ? "TBC" : new Intl.DateTimeFormat("en-IN", opts).format(d);
}
export const fmtTime = (iso: string | null | undefined) => (iso && iso.length > 10 ? fmtDate(iso, { hour: "numeric", minute: "2-digit" }) : "");
export function ago(iso: string | null | undefined) {
  if (!iso) return "";
  const mins = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins} min ago`;
  if (mins < 1440) return `${Math.round(mins / 60)} hr ago`;
  return `${Math.round(mins / 1440)} d ago`;
}
