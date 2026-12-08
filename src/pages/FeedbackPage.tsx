import { useEffect, useMemo, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { ApiError, api, type AssignmentFeedback } from "../api";
import { Button, Icon } from "../components/shared";

function Stars({ value, onChange }: { value: number; onChange: (value: number) => void }) {
  return (
    <div className="feedback-stars" role="group" aria-label={`${value} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((star) => (
        <button type="button" key={star} onClick={() => onChange(star)} aria-label={`${star} star${star === 1 ? "" : "s"}`} aria-pressed={star === value} className={star <= value ? "selected" : ""}>★</button>
      ))}
    </div>
  );
}

export function FeedbackQr({ assignmentId, title, contactName, contactEmail }: { assignmentId: string; title: string; contactName?: string; contactEmail?: string | null }) {
  const url = `${window.location.origin}${window.location.pathname}#feedback=${encodeURIComponent(assignmentId)}`;
  const [feedback, setFeedback] = useState<AssignmentFeedback[]>([]);
  const [responseCount, setResponseCount] = useState(0);
  const [average, setAverage] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [copyState, setCopyState] = useState("");
  const averageHelpfulness = feedback.length ? feedback.reduce((sum, item) => sum + item.rating, 0) / feedback.length : null;
  const averageCommunication = feedback.length ? feedback.reduce((sum, item) => sum + item.communication, 0) / feedback.length : null;
  const reflection = averageHelpfulness !== null && averageCommunication !== null
    ? averageHelpfulness >= 4 && averageCommunication >= 4
      ? "Attendees consistently felt supported. Thank you for the care you bring to each activity."
      : averageHelpfulness > averageCommunication
        ? "Attendees especially valued your practical support. A quick check-in can help make communication feel just as strong."
        : averageCommunication > averageHelpfulness
          ? "Your communication stood out. Keep pairing that clarity with hands-on support when people need it."
          : "Consider asking attendees what would help them feel more supported next time."
    : "";
  const coordinatorHref = contactEmail
    ? `mailto:${contactEmail}?subject=${encodeURIComponent(`A check-in about attendee feedback: ${title}`)}&body=${encodeURIComponent(`Hello ${contactName || "there"},\n\nCould we talk about attendee feedback from ${title}?\n\nThank you.`)}`
    : "";

  const loadFeedback = async () => {
    setLoading(true);
    setError("");
    try {
      const result = await api.assignmentFeedback(assignmentId);
      setFeedback(result.items);
      setResponseCount(result.count);
      setAverage(result.average);
    } catch (reason) {
      setError(reason instanceof ApiError && reason.status === 404 && reason.message === "Not Found"
        ? "Attendee feedback isn’t enabled on the Hope Foundation API yet."
        : reason instanceof Error ? reason.message : "Could not load volunteer assessments.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadFeedback();
  }, [assignmentId]);

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopyState("Link copied");
      window.setTimeout(() => setCopyState(""), 2200);
    } catch {
      setCopyState("Copy is unavailable in this browser");
    }
  };

  return (
    <>
      <section className="panel feedback-qr-card">
        <div className="feedback-qr-copy">
          <span className="eyebrow"><Icon name="sparkle" size={14} /> Help us do even better</span>
          <h2>Invite attendees to assess your contribution</h2>
          <p>Ask people who attended this project or event to rate your helpfulness and communication. Their anonymous responses are visible only to the volunteer linked to this QR code.</p>
          <div className="feedback-event-label"><Icon name="calendar" size={16} /><span><small>PROJECT / EVENT</small><strong>{title}</strong></span></div>
          {loading && <p className="feedback-load-state" role="status">Loading volunteer assessments…</p>}
          {error && <div className="feedback-load-error" role="alert"><span>{error}</span><button type="button" onClick={() => void loadFeedback()}>Retry</button></div>}
          {!loading && !error && (
            <div className="feedback-response-summary">
              <span className="feedback-summary-stars">★</span>
              <strong>{average === null ? "—" : average.toFixed(1)}</strong>
              <span>average · {responseCount} assessment{responseCount === 1 ? "" : "s"}</span>
            </div>
          )}
        </div>
        <div className="feedback-qr">
          <div className="feedback-qr-frame">
            <QRCodeSVG value={url} size={160} level="M" fgColor="#173f37" bgColor="#ffffff" title={`Feedback QR code for ${title}`} />
          </div>
          <span>Scan to share feedback</span>
          <button type="button" onClick={() => void copyLink()} aria-label="Copy volunteer assessment link"><Icon name="share" size={14} />{copyState || "Copy link"}</button>
        </div>
      </section>
      {!loading && !error && (
        <section className="panel feedback-responses" aria-label="Private volunteer assessments">
          <div className="feedback-responses-heading">
            <div><span className="eyebrow"><Icon name="shield" size={13} /> Private to you</span><h2>Volunteer assessment</h2></div>
            <span className="feedback-response-count">{responseCount} total</span>
          </div>
          {feedback.length > 0 && (
            <div className="feedback-reflection">
              <div>
                <span className="eyebrow">A PRIVATE REFLECTION</span>
                <h3>What attendees are telling you</h3>
                <p>{reflection}</p>
              </div>
              <div className="feedback-reflection-scores">
                <span><strong>{averageHelpfulness?.toFixed(1)}</strong><small>Helpfulness</small></span>
                <span><strong>{averageCommunication?.toFixed(1)}</strong><small>Communication</small></span>
              </div>
              {coordinatorHref && <a className="feedback-coordinator-link" href={coordinatorHref}><Icon name="message" size={15} /> Talk it through with {contactName || "your coordinator"}</a>}
            </div>
          )}
          {feedback.length ? (
            <div className="feedback-response-list">
              {feedback.slice(0, 5).map((item) => (
                <article key={item.id}>
                  <div className="feedback-response-rating"><strong>{item.rating}<small>/5</small></strong><span>Helpfulness</span></div>
                  <div className="feedback-response-rating"><strong>{item.communication}<small>/5</small></strong><span>Communication</span></div>
                  <div className="feedback-response-comment">
                    <p>{item.comment || "No written comment provided."}</p>
                    <time>{new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short" }).format(new Date(item.submittedAt))}</time>
                  </div>
                </article>
              ))}
            </div>
          ) : <p className="feedback-response-empty">No assessments yet. Share the QR with attendees after the project or event.</p>}
        </section>
      )}
    </>
  );
}

export function FeedbackPage() {
  const assignmentId = useMemo(() => new URLSearchParams(window.location.hash.replace(/^#/, "")).get("feedback") || "", []);
  const [rating, setRating] = useState(0);
  const [communication, setCommunication] = useState(0);
  const [comment, setComment] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [volunteerName, setVolunteerName] = useState("");
  const [activityTitle, setActivityTitle] = useState("");
  const [contextLoading, setContextLoading] = useState(true);
  const [contextError, setContextError] = useState("");

  useEffect(() => {
    if (!assignmentId) {
      setContextLoading(false);
      return;
    }
    let active = true;
    const loadContext = async () => {
      try {
        const context = await api.assignmentFeedbackContext(assignmentId);
        if (active) {
          setVolunteerName(context.volunteerName);
          setActivityTitle(context.activityTitle);
        }
      } catch (reason) {
        if (active) {
          setContextError(reason instanceof ApiError && reason.status === 404 && reason.message === "Not Found"
            ? "Volunteer assessments aren’t enabled on the Hope Foundation API yet."
            : reason instanceof Error ? reason.message : "Could not load the volunteer assessment.");
        }
      } finally {
        if (active) setContextLoading(false);
      }
    };
    void loadContext();
    return () => { active = false; };
  }, [assignmentId]);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!rating || !communication) {
      setError("Please rate both volunteer helpfulness and communication.");
      return;
    }
    setSubmitting(true);
    setError("");
    try {
      await api.submitAssignmentFeedback(assignmentId, rating, communication, comment.trim());
      setSubmitted(true);
    } catch (reason) {
      setError(reason instanceof ApiError && reason.status === 404 && reason.message === "Not Found"
        ? "The volunteer assessment service isn’t enabled yet. Please ask the volunteer for another way to share your assessment."
        : reason instanceof Error ? reason.message : "Could not submit your feedback. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  if (!assignmentId) {
    return (
      <main className="feedback-public-page">
        <section className="feedback-public-card feedback-invalid">
          <span className="feedback-brand">HOPE FOUNDATION</span>
          <h1>This feedback link isn’t valid</h1>
          <p>Ask a project or event volunteer for a current assessment QR code.</p>
        </section>
      </main>
    );
  }

  if (contextLoading || contextError) {
    return (
      <main className="feedback-public-page">
        <section className="feedback-public-card feedback-invalid">
          <span className="feedback-brand">HOPE FOUNDATION · VOLUNTEER ASSESSMENT</span>
          <h1>{contextLoading ? "Preparing your assessment…" : "This assessment isn’t available"}</h1>
          <p role={contextError ? "alert" : "status"}>{contextError || "Loading the volunteer and activity details for this QR code."}</p>
        </section>
      </main>
    );
  }

  if (submitted) {
    return (
      <main className="feedback-public-page">
        <section className="feedback-public-card success">
          <span><Icon name="check" size={28} /></span>
          <h1>Thank you for taking the time to share</h1>
          <p>Your anonymous feedback has been recorded privately for {volunteerName} and will help make future experiences better.</p>
          <span className="feedback-success-activity">{activityTitle}</span>
        </section>
      </main>
    );
  }

  return (
    <main className="feedback-public-page">
      <form className="feedback-public-card" onSubmit={(event) => void submit(event)}>
        <span className="feedback-brand">HOPE FOUNDATION <i>·</i> VOLUNTEER ASSESSMENT</span>
        <h1>How did {volunteerName} support you?</h1>
        <p>Assess the support you received from {volunteerName} during {activityTitle || "this activity"}. Your anonymous assessment is visible only to this volunteer.</p>
        <fieldset className="feedback-rating"><legend>How helpful was the volunteer?</legend><Stars value={rating} onChange={setRating} /></fieldset>
        <fieldset className="feedback-rating"><legend>How was the volunteer’s communication?</legend><Stars value={communication} onChange={setCommunication} /></fieldset>
        <label className="feedback-comment"><span>Anything you’d like the volunteer to know? <small>Optional</small></span><textarea value={comment} maxLength={1000} onChange={(event) => setComment(event.target.value)} placeholder="Share what went well or one way they could improve…" /></label>
        {error && <p role="alert" className="form-error">{error}</p>}
        <Button type="submit" disabled={submitting}>{submitting ? "Sending feedback…" : "Submit feedback"}</Button>
        <span className="feedback-privacy-note"><Icon name="shield" size={14} /> Your identity is never collected.</span>
      </form>
    </main>
  );
}
