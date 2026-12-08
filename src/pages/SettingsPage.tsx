import { useEffect, useState } from "react";
import type { NotificationPreferences } from "../api";
import { Button, Detail, Icon, Toggle } from "../components/shared";
import { useDemoStore } from "../components/demoStore";
import { usePortal } from "../components/portal";

const settingsTabs = [
  { label: "Account", icon: "user" },
  { label: "Security", icon: "shield" },
  { label: "Notifications", icon: "bell" },
  { label: "Privacy", icon: "users" },
] as const;

export function SettingsPage() {
  const { data, setData } = useDemoStore();
  const [activeTab, setActiveTab] = useState("Account");
  const [editing, setEditing] = useState(false);
  const [saved, setSaved] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [notificationDraft, setNotificationDraft] = useState<NotificationPreferences | null>(null);
  const [notificationSaving, setNotificationSaving] = useState(false);
  const [notificationSaveError, setNotificationSaveError] = useState("");
  const [notificationSaved, setNotificationSaved] = useState(false);
  const { me, saveProfile, updateCommunityVisibility, notificationPreferences, updateNotificationPreferences } = usePortal();
  useEffect(() => setNotificationDraft(notificationPreferences), [notificationPreferences]);
  const updateProfile = (field: keyof typeof data.profile, value: string) => setData((current) => ({ ...current, profile: { ...current.profile, [field]: value } }));
  const save = async () => {
    try {
      await saveProfile();
      setEditing(false);
      setSaveError("");
      setSaved(true);
      window.setTimeout(() => setSaved(false), 2200);
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : "Could not save your settings.");
    }
  };
  const saveNotifications = async () => {
    if (!notificationDraft) return;
    setNotificationSaving(true);
    setNotificationSaveError("");
    try {
      await updateNotificationPreferences(notificationDraft);
      setNotificationSaved(true);
      window.setTimeout(() => setNotificationSaved(false), 2400);
    } catch (error) {
      setNotificationSaveError(error instanceof Error ? error.message : "Could not save your notification preferences.");
    } finally {
      setNotificationSaving(false);
    }
  };
  const toggleNotificationPreference = (key: keyof Omit<NotificationPreferences, "reminderTiming">, checked: boolean) => {
    setNotificationDraft((current) => current ? { ...current, [key]: checked } : current);
    setNotificationSaved(false);
    setNotificationSaveError("");
  };
  const toggleBrowserAlerts = async (enabled: boolean) => {
    if (!enabled) {
      toggleNotificationPreference("browser", false);
      return;
    }
    if (typeof Notification === "undefined") {
      setNotificationSaveError("Browser notifications aren’t supported here. In-app updates will still work.");
      return;
    }
    try {
      const permission = Notification.permission === "default"
        ? await Notification.requestPermission()
        : Notification.permission;
      if (permission !== "granted") {
        setNotificationSaveError("Allow notifications in your browser to turn on browser alerts.");
        return;
      }
      toggleNotificationPreference("browser", true);
    } catch {
      setNotificationSaveError("Could not request browser notification permission.");
    }
  };

  return (
    <div className="page settings-page">
      <div className="settings-title-row">
        <span className="settings-title-icon"><Icon name="settings" size={38} /></span>
        <div><h1>Settings</h1><p>Manage your account, privacy, and volunteer notifications.</p></div>
        <Button icon="check" onClick={save}>Save changes</Button>
      </div>
      {saveError && <p role="alert" className="form-error">{saveError}</p>}
      {saved && <div role="status" className="toast"><Icon name="check" />Settings saved.</div>}

      <section className="panel settings-overview">
        <span className="settings-overview-icon"><Icon name="sparkle" size={27} /></span>
        <div className="settings-overview-copy">
          <span className="eyebrow">YOUR VOLUNTEER SPACE</span>
          <h2>A better fit, for you</h2>
          <p>Keep your details current and choose how you stay connected to the causes you care about.</p>
        </div>
        <button className="settings-preferences-link" onClick={() => setActiveTab("Notifications")}>Update your preferences <Icon name="arrow" size={17} /></button>
      </section>

      <div className="settings-layout">
        <aside className="panel settings-nav">
          <div className="settings-nav-heading"><span><Icon name="settings" size={19} /></span><div><strong>Navigation</strong><small>Quick access to your account sections</small></div></div>
          <nav aria-label="Settings sections">
            {settingsTabs.map(({ label, icon }) => (
              <button key={label} className={activeTab === label ? "active" : ""} onClick={() => setActiveTab(label)} aria-current={activeTab === label ? "page" : undefined}>
                <Icon name={icon} /><span>{label}</span><Icon name="chevron" size={15} />
              </button>
            ))}
          </nav>
          <div className="settings-help-card"><span><Icon name="heart" size={19} /></span><div><strong>Need help?</strong><small>Reach out to your volunteer coordinator for support.</small></div></div>
        </aside>

        <main className="settings-main">
          {activeTab === "Account" && (
            <section className="panel settings-section">
              <div className="settings-section-heading">
                <span className="settings-section-icon"><Icon name="user" size={23} /></span>
                <div><h2>Account information</h2><p>Your personal and contact details.</p></div>
                <Button variant="secondary" icon={editing ? "check" : "edit"} onClick={() => setEditing(!editing)}>{editing ? "Done" : "Edit"}</Button>
              </div>
              <div className="details-grid">
                <Detail label="Full name" value={data.profile.fullName} editing={editing} onChange={(value) => updateProfile("fullName", value)} />
                <Detail label="Email address" value={data.profile.email} editing={false} type="email" />
                <Detail label="Phone number" value={data.profile.phone} editing={editing} onChange={(value) => updateProfile("phone", value)} type="tel" />
                <Detail label="Location" value={data.profile.location} editing={editing} onChange={(value) => updateProfile("location", value)} />
              </div>
            </section>
          )}
          {activeTab === "Security" && (
            <section className="panel settings-section">
              <div className="settings-section-heading"><span className="settings-section-icon"><Icon name="shield" size={23} /></span><div><h2>Security</h2><p>Keep your account safe.</p></div></div>
              <p>Passwords are managed by the Hope Foundation team. Contact your volunteer coordinator or an administrator to change yours.</p>
            </section>
          )}
          {activeTab === "Notifications" && (
            <section className="panel settings-section">
              <div className="settings-section-heading"><span className="settings-section-icon"><Icon name="bell" size={23} /></span><div><h2>Notifications</h2><p>Choose what reaches you and when.</p></div></div>
              <div className="notification-preference-group">
                <span className="eyebrow">UPDATES</span>
                <Toggle label="Application updates" detail="Status changes and decisions" checked={notificationDraft?.applicationUpdates ?? true} onChange={(checked) => toggleNotificationPreference("applicationUpdates", checked)} />
                <Toggle label="Assignment updates" detail="New assignments and verified contribution records" checked={notificationDraft?.assignmentUpdates ?? true} onChange={(checked) => toggleNotificationPreference("assignmentUpdates", checked)} />
                <Toggle label="Upcoming reminders" detail="A heads-up before a scheduled project or event" checked={notificationDraft?.eventReminders ?? true} onChange={(checked) => toggleNotificationPreference("eventReminders", checked)} />
                <label className="notification-timing-select">
                  <span>Remind me</span>
                  <select
                    value={notificationDraft?.reminderTiming ?? "day-before"}
                    disabled={!notificationDraft?.eventReminders}
                    onChange={(event) => {
                      const value = event.currentTarget.value;
                      if (value === "day-before" || value === "hour-before" || value === "both") {
                        setNotificationDraft((current) => current ? { ...current, reminderTiming: value } : current);
                        setNotificationSaved(false);
                      }
                    }}
                  >
                    <option value="day-before">The day before</option>
                    <option value="hour-before">About an hour before</option>
                    <option value="both">Both times</option>
                  </select>
                </label>
                <Toggle label="Community notifications" detail="Reactions, comments, and connection requests" checked={notificationDraft?.communityNotifications ?? false} onChange={(checked) => toggleNotificationPreference("communityNotifications", checked)} />
              </div>
              <div className="notification-preference-group">
                <span className="eyebrow">CHANNELS</span>
                <Toggle label="In-app inbox" detail="Keep selected updates in your portal notifications" checked={notificationDraft?.inApp ?? true} onChange={(checked) => toggleNotificationPreference("inApp", checked)} />
                <Toggle label="Browser alerts" detail="Show pop-up alerts while the portal is open" checked={notificationDraft?.browser ?? false} onChange={(checked) => void toggleBrowserAlerts(checked)} />
                <p className="notification-channel-note">Browser alerts need your permission and only appear while you’re using the portal. Your choices are saved to your volunteer account.</p>
              </div>
              {notificationSaveError && <p className="form-error" role="alert">{notificationSaveError}</p>}
              {notificationSaved && <p className="notification-saved" role="status"><Icon name="check" size={15} /> Notification preferences saved.</p>}
              <Button icon="check" disabled={notificationSaving || !notificationDraft} onClick={() => void saveNotifications()}>{notificationSaving ? "Saving preferences…" : "Save notification preferences"}</Button>
            </section>
          )}
          {activeTab === "Privacy" && (
            <section className="panel settings-section">
              <div className="settings-section-heading"><span className="settings-section-icon"><Icon name="users" size={23} /></span><div><h2>Privacy</h2><p>Choose how your volunteer profile is shared.</p></div></div>
              <Toggle
                label="Show profile in volunteer search"
                detail="Let other volunteers find your active volunteer profile"
                checked={me?.profile.communityVisible ?? true}
                onChange={(checked) => {
                  void updateCommunityVisibility(checked).catch((error: unknown) => {
                    setSaveError(error instanceof Error ? error.message : "Could not update your profile visibility.");
                  });
                }}
              />
              <Toggle label="Share skills with organisers" detail="Include your skills when applying to an opportunity" checked={data.privacyPreferences[1]} onChange={(checked) => setData((current) => ({ ...current, privacyPreferences: [current.privacyPreferences[0], checked] }))} />
            </section>
          )}
        </main>
      </div>
    </div>
  );
}
