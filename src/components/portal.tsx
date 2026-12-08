import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { api, ApiError, defaultNotificationPreferences, formatAvailability, parseAvailability, validateAboutMe, type Application, type Assignment, type CommunityConnections, type CommunityPerson, type CommunityPost, type Contributions, type Me, type NotificationPreferences, type Opportunity, type PortalNotification } from "../api";
import { useDemoStore } from "./demoStore";
import { readNavigationState, updateNavigationState } from "./navigationState";

type Selected = { kind: "project" | "event"; id: string } | null;
type PortalValue = {
  me: Me | null;
  opportunities: Opportunity[];
  applications: Application[];
  assignments: Assignment[];
  contributions: Contributions;
  notifications: PortalNotification[];
  notificationPreferences: NotificationPreferences;
  updateNotificationPreferences: (preferences: NotificationPreferences) => Promise<void>;
  communityPosts: CommunityPost[];
  communityPeople: CommunityPerson[];
  communityConnections: CommunityConnections;
  profileSyncError: string;
  reloadCommunity: () => Promise<void>;
  readIds: string[];
  markRead: (ids: string[]) => void;
  markUnread: (ids: string[]) => void;
  reload: () => Promise<void>;
  selected: Selected;
  select: (s: Selected) => void;
  selectedApplicationId: string;
  selectApplication: (id: string) => void;
  selectedAssignmentId: string;
  selectAssignment: (id: string) => void;
  updateCommunityVisibility: (visible: boolean) => Promise<void>;
  saveProfile: () => Promise<void>;
};

const PortalContext = createContext<PortalValue | null>(null);
const READ_KEY = "volunteer-portal-read-notifications";
const BROWSER_DELIVERED_KEY = "volunteer-portal-browser-delivered";
const emptyContrib: Contributions = {
  items: [],
  monthly: [],
  byKind: [],
  summary: { currentMonth: 0, previousMonth: 0, currentYear: 0, previousYear: 0, attendanceRate: 0 },
  recognitions: [],
};
const emptyConnections: CommunityConnections = { incoming: [], outgoing: [], accepted: [] };

function reminderNotifications(assignments: Assignment[], preferences: NotificationPreferences, now = new Date()): PortalNotification[] {
  if (!preferences.eventReminders) return [];
  const reminders = preferences.reminderTiming === "both"
    ? [{ label: "day-before", offset: 24 * 60 * 60 * 1000, phrase: "tomorrow" }, { label: "hour-before", offset: 60 * 60 * 1000, phrase: "in about an hour" }]
    : preferences.reminderTiming === "hour-before"
      ? [{ label: "hour-before", offset: 60 * 60 * 1000, phrase: "in about an hour" }]
      : [{ label: "day-before", offset: 24 * 60 * 60 * 1000, phrase: "tomorrow" }];

  return assignments.flatMap((assignment) => {
    if (assignment.group !== "Upcoming") return [];
    const start = assignment.startsAt
      ? new Date(assignment.startsAt)
      : assignment.startsOn
        ? new Date(`${assignment.startsOn}T09:00:00`)
        : null;
    if (!start || Number.isNaN(start.getTime()) || start <= now) return [];
    return reminders.flatMap((reminder) => {
      const remindAt = new Date(start.getTime() - reminder.offset);
      if (now < remindAt) return [];
      return [{
        id: `reminder-${assignment.id}-${reminder.label}`,
        title: "Your next volunteer shift is coming up",
        body: `${assignment.title} starts ${reminder.phrase}${assignment.location ? ` at ${assignment.location}` : ""}.`,
        at: remindAt.toISOString(),
      }];
    });
  });
}

function notificationEnabled(notification: PortalNotification, preferences: NotificationPreferences) {
  if (notification.id.startsWith("reminder-")) return preferences.eventReminders;
  if (notification.id.startsWith("app-")) return preferences.applicationUpdates;
  if (notification.id.startsWith("asg-") || notification.id.startsWith("att-") || notification.id.startsWith("coord-")) return preferences.assignmentUpdates;
  if (notification.id.startsWith("community-")) return preferences.communityNotifications;
  return true;
}

export function PortalProvider({ children, logout }: { children: React.ReactNode; logout: () => void }) {
  const { data, setData } = useDemoStore();
  const [me, setMe] = useState<Me | null>(null);
  const [opportunities, setOpportunities] = useState<Opportunity[]>([]);
  const [applications, setApplications] = useState<Application[]>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [contributions, setContributions] = useState<Contributions>(emptyContrib);
  const [notifications, setNotifications] = useState<PortalNotification[]>([]);
  const [notificationPreferences, setNotificationPreferences] = useState<NotificationPreferences>(defaultNotificationPreferences);
  const [communityPosts, setCommunityPosts] = useState<CommunityPost[]>([]);
  const [communityPeople, setCommunityPeople] = useState<CommunityPerson[]>([]);
  const [communityConnections, setCommunityConnections] = useState<CommunityConnections>(emptyConnections);
  const [readIds, setReadIds] = useState<string[]>(() => { try { return JSON.parse(localStorage.getItem(READ_KEY) || "[]"); } catch { return []; } });
  const [selected, setSelected] = useState<Selected>(() => readNavigationState().selected);
  const [selectedApplicationId, setSelectedApplicationId] = useState(() => readNavigationState().selectedApplicationId);
  const [selectedAssignmentId, setSelectedAssignmentId] = useState(() => readNavigationState().selectedAssignmentId);
  const [error, setError] = useState("");
  const [profileSyncError, setProfileSyncError] = useState("");
  const [communityError, setCommunityError] = useState("");
  const [notificationError, setNotificationError] = useState("");
  const [ready, setReady] = useState(false);
  const synced = useRef("");
  const syncedPreferences = useRef("");
  const notificationIds = useRef(new Set<string>());
  const notificationsLoaded = useRef(false);

  const select = useCallback((value: Selected) => {
    setSelected(value);
    updateNavigationState({ selected: value });
  }, []);
  const selectApplication = useCallback((id: string) => {
    setSelectedApplicationId(id);
    updateNavigationState({ selectedApplicationId: id });
  }, []);
  const selectAssignment = useCallback((id: string) => {
    setSelectedAssignmentId(id);
    updateNavigationState({ selectedAssignmentId: id });
  }, []);

  const snapshot = (p: { fullName: string; phone: string; location: string; about: string; skills: string[]; availability: string[] }) => JSON.stringify([p.fullName, p.phone, p.location, p.about, p.skills, p.availability]);

  const reloadCommunity = useCallback(async () => {
    try {
      const [posts, people, connections] = await Promise.all([api.communityPosts(), api.communityPeople(), api.communityConnections()]);
      setCommunityPosts(posts.items);
      setCommunityPeople(people.items);
      setCommunityConnections(connections);
      setCommunityError("");
    } catch (e) {
      setCommunityError(e instanceof Error ? e.message : "Could not load the volunteer community.");
    }
  }, []);

  const reload = useCallback(async () => {
    try {
      const [m, o, a, s, c, n, prefs] = await Promise.all([api.portalMe(), api.opportunities(), api.applications(), api.assignments(), api.contributions(), api.notifications(), api.notificationPreferences()]);
      setMe(m); setOpportunities(o.items); setApplications(a.items); setAssignments(s.items); setContributions(c); setNotifications(n.items);
      setNotificationPreferences(prefs);
      const filteredNotifications = n.items.filter((item) => notificationEnabled(item, prefs));
      const reminders = reminderNotifications(s.items, prefs);
      const nextNotifications = [...filteredNotifications, ...reminders].sort((first, second) => (second.at ?? "").localeCompare(first.at ?? ""));
      if (prefs.browser && typeof Notification !== "undefined" && Notification.permission === "granted") {
        let delivered: Set<string>;
        try {
          delivered = new Set<string>(JSON.parse(localStorage.getItem(BROWSER_DELIVERED_KEY) || "[]"));
        } catch {
          delivered = new Set<string>();
        }
        const newServerNotifications = notificationsLoaded.current
          ? filteredNotifications.filter((item) => !notificationIds.current.has(item.id))
          : [];
        for (const notification of [...newServerNotifications, ...reminders]) {
          if (delivered.has(notification.id)) continue;
          try {
            new Notification(notification.title, { body: notification.body, tag: notification.id });
            delivered.add(notification.id);
          } catch {
            setNotificationError("Browser alerts could not be shown. Check your browser notification settings.");
          }
        }
        try {
          localStorage.setItem(BROWSER_DELIVERED_KEY, JSON.stringify([...delivered].slice(-300)));
        } catch {
          setNotificationError("Browser alert history could not be saved in this browser.");
        }
      }
      notificationIds.current = new Set(n.items.map((item) => item.id));
      notificationsLoaded.current = true;
      setNotifications(prefs.inApp ? nextNotifications : []);
      const communityReadStates = new Map(n.items.filter((item) => item.id.startsWith("community-")).map((item) => [item.id, Boolean(item.read)]));
      setReadIds((current) => {
        const next = current.filter((id) => !communityReadStates.has(id));
        n.items.forEach((item) => { if (item.id.startsWith("community-") && item.read) next.push(item.id); });
        try { localStorage.setItem(READ_KEY, JSON.stringify(next)); } catch { /* browser storage is optional */ }
        return next;
      });
      const p = m.profile;
      const availability = parseAvailability(p.availability);
      const next = { fullName: p.fullName, phone: p.phone, location: p.location, about: p.about, skills: p.skills, availability };
      synced.current = snapshot(next);
      syncedPreferences.current = JSON.stringify([p.skills, formatAvailability(availability)]);
      setData((cur) => ({ ...cur, profile: { ...cur.profile, fullName: p.fullName, email: p.email, phone: p.phone, location: p.location, about: p.about, skills: p.skills }, availability }));
      setError("");
      await reloadCommunity();
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) logout();
      else setError(e instanceof Error ? e.message : "Could not load your portal.");
    } finally {
      setReady(true);
    }
  }, [logout, reloadCommunity, setData]);
  useEffect(() => { void reload(); }, [reload]);
  useEffect(() => { const t = window.setInterval(() => void reload(), 60000); return () => window.clearInterval(t); }, [reload]);

  const saveProfile = useCallback(async () => {
    const next = { fullName: data.profile.fullName, phone: data.profile.phone, location: data.profile.location, about: data.profile.about, skills: data.profile.skills, availability: data.availability };
    const aboutError = validateAboutMe(next.about);
    if (aboutError) throw new Error(aboutError);
    if (snapshot(next) === synced.current || !ready) return;
    const saved = await api.updateProfile({ ...next, availability: formatAvailability(next.availability) });
    synced.current = snapshot({ ...next, fullName: saved.fullName });
    syncedPreferences.current = JSON.stringify([saved.skills, saved.availability]);
    setMe((cur) => (cur ? { ...cur, profile: saved } : cur));
    setProfileSyncError("");
  }, [data.profile, data.availability, ready]);
  const savePreferences = useCallback(async () => {
    const availability = formatAvailability(data.availability);
    const nextSnapshot = JSON.stringify([data.profile.skills, availability]);
    if (!ready || nextSnapshot === syncedPreferences.current) return;
    const saved = await api.updateProfile({ skills: data.profile.skills, availability });
    syncedPreferences.current = JSON.stringify([saved.skills, saved.availability]);
    setMe((cur) => (cur ? { ...cur, profile: { ...cur.profile, skills: saved.skills, availability: saved.availability } } : cur));
    setProfileSyncError("");
  }, [data.profile.skills, data.availability, ready]);
  const updateCommunityVisibility = useCallback(async (visible: boolean) => {
    const saved = await api.updateProfile({ communityVisible: visible });
    if (saved.communityVisible !== visible) {
      throw new Error("The Hope Foundation backend needs to be restarted to update profile visibility.");
    }
    setMe((current) => (current ? { ...current, profile: saved } : current));
  }, []);
  const updateNotificationPreferences = useCallback(async (preferences: NotificationPreferences) => {
    const saved = await api.updateNotificationPreferences(preferences);
    setNotificationPreferences(saved);
    setNotifications((current) => saved.inApp ? current.filter((item) => notificationEnabled(item, saved)) : []);
    setNotificationError("");
  }, []);

  // Skills and availability save automatically without blocking on the required About Me field.
  useEffect(() => {
    if (!ready) return;
    const t = window.setTimeout(() => {
      void savePreferences().catch((e) => {
        setProfileSyncError(e instanceof Error ? e.message : "Could not save your skills and availability.");
      });
    }, 1200);
    return () => window.clearTimeout(t);
  }, [data.profile.skills, data.availability, ready, savePreferences]);

  const persistReadState = (ids: string[], isRead: boolean) => {
    const communityIds = ids.filter((id) => id.startsWith("community-"));
    if (!communityIds.length) return;
    void api.markCommunityNotifications(communityIds, isRead).then(() => setNotificationError("")).catch((e) => {
      setNotificationError(e instanceof Error ? e.message : "Could not update notification status.");
    });
  };
  const markRead = (ids: string[]) => {
    setReadIds((cur) => {
      const next = [...new Set([...cur, ...ids])];
      try { localStorage.setItem(READ_KEY, JSON.stringify(next)); } catch { /* browser storage is optional */ }
      return next;
    });
    persistReadState(ids, true);
  };
  const markUnread = (ids: string[]) => {
    setReadIds((cur) => {
      const unread = new Set(ids);
      const next = cur.filter((id) => !unread.has(id));
      try { localStorage.setItem(READ_KEY, JSON.stringify(next)); } catch { /* browser storage is optional */ }
      return next;
    });
    persistReadState(ids, false);
  };

  if (!ready) return <div className="page"><p role="status">Loading your volunteer portal…</p></div>;
  if (error && !me) return <div className="page"><h1>We couldn’t open your portal</h1><p role="alert" className="form-error">{error}</p><button className="btn btn-secondary" onClick={logout}>Back to sign in</button></div>;

  return (
    <PortalContext.Provider value={{ me, opportunities, applications, assignments, contributions, notifications, notificationPreferences, updateNotificationPreferences, communityPosts, communityPeople, communityConnections, profileSyncError, reloadCommunity, readIds, markRead, markUnread, reload, selected, select, selectedApplicationId, selectApplication, selectedAssignmentId, selectAssignment, updateCommunityVisibility, saveProfile }}>
      {children}
      {communityError && <p role="alert" className="toast">{communityError}</p>}
      {notificationError && <p role="alert" className="toast">{notificationError}</p>}
    </PortalContext.Provider>
  );
}

export function usePortal() {
  const v = useContext(PortalContext);
  if (!v) throw new Error("usePortal must be used within PortalProvider");
  return v;
}
