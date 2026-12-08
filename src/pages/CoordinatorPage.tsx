import { useCallback, useEffect, useMemo, useState } from "react";
import { api, fmtDate, type AssignmentMessage, type CoordinatorOverview } from "../api";
import { Button, Icon, Logo } from "../components/shared";

type CoordinatorTab = "confirmations" | "questions" | "waitlist" | "improvements";
const emptyOverview: CoordinatorOverview = { assignments: [], threads: [], waitlist: [] };

function messageDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "Date unavailable"
    : new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short" }).format(date);
}

export function CoordinatorPage({ logout, onOpenModeration }: { logout: () => void; onOpenModeration?: () => void }) {
  const [overview, setOverview] = useState<CoordinatorOverview>(emptyOverview);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<CoordinatorTab>("confirmations");
  const [selectedThreadId, setSelectedThreadId] = useState("");
  const [messages, setMessages] = useState<AssignmentMessage[]>([]);
  const [reply, setReply] = useState("");
  const [replying, setReplying] = useState(false);
  const [selectedUpdateAssignmentId, setSelectedUpdateAssignmentId] = useState("");
  const [updateDraft, setUpdateDraft] = useState("");
  const [publishing, setPublishing] = useState(false);
  const [error, setError] = useState("");
  const [threadError, setThreadError] = useState("");
  const [threadNotice, setThreadNotice] = useState("");
  const [notice, setNotice] = useState("");

  const loadOverview = useCallback(async () => {
    try {
      const result = await api.coordinatorOverview();
      setOverview(result);
      setError("");
      setSelectedThreadId((current) => current && result.threads.some((thread) => thread.assignmentId === current)
        ? current
        : result.threads.find((thread) => thread.needsReply)?.assignmentId ?? result.threads[0]?.assignmentId ?? "");
      setSelectedUpdateAssignmentId((current) => current || result.assignments[0]?.id || "");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not load volunteer coordination.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadOverview();
    const timer = window.setInterval(() => void loadOverview(), 60000);
    return () => window.clearInterval(timer);
  }, [loadOverview]);

  const activeThread = useMemo(
    () => overview.threads.find((thread) => thread.assignmentId === selectedThreadId) ?? null,
    [overview.threads, selectedThreadId],
  );

  const loadThread = useCallback(async () => {
    if (!activeThread) {
      setMessages([]);
      return;
    }
    try {
      const result = await api.coordinatorAssignmentMessages(activeThread.assignmentId);
      setMessages(result.items);
      setThreadError("");
    } catch (reason) {
      setThreadError(reason instanceof Error ? reason.message : "Could not load this conversation.");
    }
  }, [activeThread]);

  useEffect(() => {
    void loadThread();
    const timer = window.setInterval(() => void loadThread(), 45000);
    return () => window.clearInterval(timer);
  }, [loadThread]);

  const sendReply = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!activeThread || !reply.trim() || replying) return;
    setReplying(true);
    setThreadError("");
    setThreadNotice("");
    setNotice("");
    try {
      const message = await api.sendCoordinatorAssignmentMessage(activeThread.assignmentId, reply.trim());
      setMessages((current) => [...current, message]);
      setReply("");
      setThreadNotice("Your reply was sent.");
      await loadOverview();
    } catch (reason) {
      setThreadError(reason instanceof Error ? reason.message : "Could not send your reply.");
    } finally {
      setReplying(false);
    }
  };

  const publishUpdate = async (event: React.FormEvent) => {
    event.preventDefault();
    const body = updateDraft.trim();
    if (!selectedUpdateAssignmentId || !body || publishing) return;
    setPublishing(true);
    setError("");
    setNotice("");
    try {
      await api.publishCoordinatorAssignmentUpdate(selectedUpdateAssignmentId, body);
      setUpdateDraft("");
      setNotice("Improvement update shared with the assigned volunteer.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not publish this update.");
    } finally {
      setPublishing(false);
    }
  };

  const pendingAssignments = overview.assignments.filter((assignment) => assignment.responseStatus === "Pending");
  const unansweredThreads = overview.threads.filter((thread) => thread.needsReply);

  return (
    <div className="coordinator-page">
      <header className="coordinator-header">
        <Logo />
        <div><span className="eyebrow">VOLUNTEER SUPPORT</span><h1>Coordination workspace</h1><p>Keep assignments, questions, and follow-through moving.</p></div>
        <div className="coordinator-header-actions">
          {onOpenModeration && <Button variant="secondary" onClick={onOpenModeration}>Community moderation</Button>}
          <Button variant="secondary" icon="logout" onClick={logout}>Sign out</Button>
        </div>
      </header>

      <main className="coordinator-content">
        <div className="coordinator-summary">
          <article><span className="coordinator-summary-icon"><Icon name="clock" /></span><div><strong>{pendingAssignments.length}</strong><small>Need volunteer confirmation</small></div></article>
          <article><span className="coordinator-summary-icon"><Icon name="message" /></span><div><strong>{unansweredThreads.length}</strong><small>Questions awaiting a reply</small></div></article>
          <article><span className="coordinator-summary-icon"><Icon name="users" /></span><div><strong>{overview.waitlist.length}</strong><small>People on event waitlists</small></div></article>
        </div>

        {error && <p className="form-error" role="alert">{error}</p>}
        {notice && <p className="coordinator-notice" role="status"><Icon name="check" size={16} />{notice}</p>}
        <nav className="coordinator-tabs" aria-label="Coordinator workspace sections">
          {([
            ["confirmations", "Assignment confirmations", pendingAssignments.length],
            ["questions", "Volunteer questions", overview.threads.length],
            ["waitlist", "Event waitlists", overview.waitlist.length],
            ["improvements", "Feedback improvements", null],
          ] as const).map(([id, label, count]) => (
            <button type="button" className={tab === id ? "active" : ""} key={id} onClick={() => setTab(id)}>
              {label}{count !== null && <span>{count}</span>}
            </button>
          ))}
          <button type="button" className="coordinator-refresh" onClick={() => void loadOverview()} disabled={loading}><Icon name="refresh" size={15} />Refresh</button>
        </nav>

        {loading ? <p className="coordinator-empty" role="status">Loading coordination details…</p> : (
          <>
            {tab === "confirmations" && (
              <section className="panel coordinator-panel">
                <div className="coordinator-panel-heading"><div><span className="eyebrow">ASSIGNMENT STATUS</span><h2>Confirmations needed</h2><p>Check in with volunteers who haven’t accepted or declined yet.</p></div></div>
                {pendingAssignments.length ? <div className="coordinator-record-list">
                  {pendingAssignments.map((assignment) => (
                    <article key={assignment.id}>
                      <span className="coordinator-record-icon"><Icon name={assignment.kind === "Event" ? "calendar" : "folder"} size={18} /></span>
                      <div><strong>{assignment.volunteerName}</strong><small>{assignment.title} · {assignment.role}</small></div>
                      <span className="coordinator-record-date">{fmtDate(assignment.startsOn)}</span>
                      <span className="coordinator-pending-tag">Awaiting response</span>
                    </article>
                  ))}
                </div> : <div className="coordinator-empty"><Icon name="check" size={22} /><strong>Everyone is up to date</strong><p>New assignment confirmations will appear here.</p></div>}
              </section>
            )}

            {tab === "questions" && (
              <section className="panel coordinator-panel">
                <div className="coordinator-panel-heading"><div><span className="eyebrow">ASSIGNMENT SUPPORT</span><h2>Volunteer conversations</h2><p>Volunteers choose to share these messages with the coordinator team. Attendee assessment responses are not shown here.</p></div></div>
                {overview.threads.length ? <div className="coordinator-thread-layout">
                  <div className="coordinator-thread-select" role="list" aria-label="Assignment conversations">
                    {[...overview.threads].sort((a, b) => Number(b.needsReply) - Number(a.needsReply)).map((thread) => (
                      <button type="button" role="listitem" className={activeThread?.assignmentId === thread.assignmentId ? "active" : ""} key={thread.assignmentId} onClick={() => { setSelectedThreadId(thread.assignmentId); setThreadNotice(""); }}>
                        <strong>{thread.volunteerName}</strong><small>{thread.title}</small><span>{thread.latestMessage}</span>{thread.needsReply && <i>Reply needed</i>}
                      </button>
                    ))}
                  </div>
                  {activeThread && <div className="coordinator-thread-content">
                    <div className="coordinator-thread-title"><div><strong>{activeThread.volunteerName}</strong><small>{activeThread.title}</small></div>{activeThread.needsReply && <span className="coordinator-pending-tag">Reply needed</span>}</div>
                    {threadError && <p className="form-error" role="alert">{threadError}</p>}
                    <div className="coordinator-message-history" aria-live="polite">
                      {messages.map((message) => (
                        <article className={message.senderRole === "Coordinator" ? "coordinator-own-message" : ""} key={message.id}>
                          <header><strong>{message.senderRole === "Coordinator" ? "Coordinator" : message.senderName}</strong><time>{messageDate(message.createdAt)}</time></header>
                          <p>{message.body}</p>
                        </article>
                      ))}
                    </div>
                    {threadNotice && <p className="coordinator-notice" role="status">{threadNotice}</p>}
                    <form className="coordinator-reply-form" onSubmit={(event) => void sendReply(event)}>
                      <label htmlFor="coordinator-reply">Reply to {activeThread.volunteerName}</label>
                      <textarea id="coordinator-reply" value={reply} maxLength={2000} onChange={(event) => setReply(event.currentTarget.value)} placeholder="Write a helpful response…" />
                      <Button type="submit" disabled={!reply.trim() || replying}>{replying ? "Sending…" : "Send reply"}</Button>
                    </form>
                  </div>}
                </div> : <div className="coordinator-empty"><Icon name="message" size={22} /><strong>No assignment conversations yet</strong><p>Volunteer questions will appear here when someone sends a message from their assignment details.</p></div>}
              </section>
            )}

            {tab === "waitlist" && (
              <section className="panel coordinator-panel">
                <div className="coordinator-panel-heading"><div><span className="eyebrow">EVENT CAPACITY</span><h2>Waitlist queue</h2><p>People are listed in the order they joined. Contact them when a place becomes available.</p></div></div>
                {overview.waitlist.length ? <div className="coordinator-record-list">
                  {overview.waitlist.map((entry) => (
                    <article key={entry.id}>
                      <span className="coordinator-record-icon"><strong>#{entry.position}</strong></span>
                      <div><strong>{entry.volunteerName}</strong><small>{entry.eventTitle} · Joined {messageDate(entry.createdAt)}</small></div>
                      <a className="coordinator-email-link" href={`mailto:${encodeURIComponent(entry.volunteerEmail)}?subject=${encodeURIComponent(`A place may be available: ${entry.eventTitle}`)}`}><Icon name="message" size={15} />Contact volunteer</a>
                    </article>
                  ))}
                </div> : <div className="coordinator-empty"><Icon name="users" size={22} /><strong>No one is waiting</strong><p>Waitlist entries for full events will appear here.</p></div>}
              </section>
            )}

            {tab === "improvements" && (
              <section className="panel coordinator-panel">
                <div className="coordinator-panel-heading"><div><span className="eyebrow">YOU SAID, WE DID</span><h2>Share an improvement update</h2><p>Publish a general change made after an activity. Do not copy private attendee assessment comments here.</p></div></div>
                {overview.assignments.length ? <form className="coordinator-improvement-form" onSubmit={(event) => void publishUpdate(event)}>
                  <label htmlFor="improvement-assignment">Project or event</label>
                  <select id="improvement-assignment" value={selectedUpdateAssignmentId} onChange={(event) => setSelectedUpdateAssignmentId(event.currentTarget.value)}>
                    {overview.assignments.map((assignment) => <option value={assignment.id} key={assignment.id}>{assignment.title} · {assignment.volunteerName}</option>)}
                  </select>
                  <label htmlFor="improvement-update">What changed?</label>
                  <textarea id="improvement-update" value={updateDraft} maxLength={1200} onChange={(event) => setUpdateDraft(event.currentTarget.value)} placeholder="For example: We added clearer check-in signs after the last event." />
                  <div><small>This update will appear to the volunteer assigned to this activity.</small><Button type="submit" disabled={!updateDraft.trim() || publishing}>{publishing ? "Sharing…" : "Share update"}</Button></div>
                </form> : <div className="coordinator-empty"><Icon name="check" size={22} /><strong>No active assignments yet</strong><p>Improvement updates can be shared once an assignment is available.</p></div>}
              </section>
            )}
          </>
        )}
      </main>
    </div>
  );
}
