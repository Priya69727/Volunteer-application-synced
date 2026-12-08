import { useCallback, useEffect, useState } from "react";
import { api, type AssignmentMessage, type AssignmentUpdate } from "../api";
import { Button, Icon } from "./shared";

function messageDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "Date unavailable"
    : new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short" }).format(date);
}

export function AssignmentConversation({ assignmentId }: { assignmentId: string }) {
  const [messages, setMessages] = useState<AssignmentMessage[]>([]);
  const [updates, setUpdates] = useState<AssignmentUpdate[]>([]);
  const [draft, setDraft] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const load = useCallback(async () => {
    try {
      const [thread, coordinatorUpdates] = await Promise.all([
        api.assignmentMessages(assignmentId),
        api.assignmentUpdates(assignmentId),
      ]);
      setMessages(thread.items);
      setUpdates(coordinatorUpdates.items);
      setError("");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not load assignment follow-up.");
    } finally {
      setLoading(false);
    }
  }, [assignmentId]);

  useEffect(() => {
    void load();
    const timer = window.setInterval(() => void load(), 45000);
    return () => window.clearInterval(timer);
  }, [load]);

  const send = async (event: React.FormEvent) => {
    event.preventDefault();
    const body = draft.trim();
    if (!body || sending) return;
    setSending(true);
    setError("");
    setNotice("");
    try {
      const message = await api.sendAssignmentMessage(assignmentId, body);
      setMessages((current) => [...current, message]);
      setDraft("");
      setNotice("Your message was sent to the coordinator team.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not send your message.");
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="assignment-follow-up-grid">
      <section className="panel assignment-conversation">
        <div className="assignment-follow-up-heading">
          <span className="assignment-follow-up-icon"><Icon name="message" size={20} /></span>
          <div><span className="eyebrow">ASSIGNMENT SUPPORT</span><h2>Message your coordinator</h2></div>
        </div>
        <p className="assignment-follow-up-intro">Ask about this assignment or share a scheduling concern. Messages you send here are shared with the coordinator team and kept separate from private attendee assessments.</p>
        {error && <p className="form-error" role="alert">{error}</p>}
        {loading ? <p className="assignment-thread-empty" role="status">Loading your conversation…</p> : messages.length ? (
          <div className="assignment-message-list" aria-live="polite">
            {messages.map((message) => (
              <article className={`assignment-message ${message.senderRole === "Volunteer" ? "from-volunteer" : "from-coordinator"}`} key={message.id}>
                <header><strong>{message.senderRole === "Volunteer" ? "You" : message.senderName}</strong><time dateTime={message.createdAt}>{messageDate(message.createdAt)}</time></header>
                <p>{message.body}</p>
              </article>
            ))}
          </div>
        ) : !loading ? <p className="assignment-thread-empty">No messages yet. Send a question if you need help with this assignment.</p> : null}
        {notice && <p className="assignment-message-notice" role="status"><Icon name="check" size={14} />{notice}</p>}
        <form className="assignment-message-form" onSubmit={(event) => void send(event)}>
          <label htmlFor="assignment-message-draft">Your message</label>
          <textarea id="assignment-message-draft" value={draft} maxLength={2000} onChange={(event) => setDraft(event.currentTarget.value)} placeholder="Ask a question or let the coordinator know what you need…" />
          <div><small>{draft.length} / 2000</small><Button type="submit" disabled={!draft.trim() || sending}>{sending ? "Sending…" : "Send message"} <Icon name="arrow" size={15} /></Button></div>
        </form>
      </section>

      <section className="panel assignment-coordinator-updates">
        <div className="assignment-follow-up-heading">
          <span className="assignment-follow-up-icon"><Icon name="sparkle" size={20} /></span>
          <div><span className="eyebrow">YOU SAID, WE DID</span><h2>How we’re improving</h2></div>
        </div>
        <p className="assignment-follow-up-intro">Coordinators share general changes made after activities. Individual attendee assessments remain private to you.</p>
        {updates.length ? <div className="assignment-update-list">
          {updates.map((update) => (
            <article key={update.id}>
              <time dateTime={update.createdAt}>{messageDate(update.createdAt)}</time>
              <p>{update.body}</p>
              <small>Shared by {update.coordinatorName}</small>
            </article>
          ))}
        </div> : <p className="assignment-thread-empty">{loading ? "Loading coordinator updates…" : "No improvement updates have been shared for this activity yet."}</p>}
      </section>
    </div>
  );
}
