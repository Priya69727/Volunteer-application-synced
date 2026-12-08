import { useState } from "react";
import { Button, Icon, PageHeader, Status, type Page } from "../components/shared";
import { usePortal } from "../components/portal";
import { api, fmtDate, fmtTime } from "../api";
import { AssignmentConversation } from "../components/AssignmentConversation";
import { FeedbackQr } from "./FeedbackPage";

export function AssignmentDetailPage({ go }: { go: (p: Page) => void }) {
  const { assignments, selectedAssignmentId, reload } = usePortal();
  const [showInstructions, setShowInstructions] = useState(false);
  const [responseBusy, setResponseBusy] = useState(false);
  const [responseError, setResponseError] = useState("");
  const [responseNotice, setResponseNotice] = useState("");
  const a = assignments.find((x) => x.id === selectedAssignmentId) ?? assignments[0];
  if (!a) return <div className="page"><button className="back-link" onClick={() => go("assignments")}><Icon name="arrow" size={17} />Back to assignments</button><h1>No assignment selected</h1></div>;
  const d = a.startsAt ?? a.startsOn;
  const lines = a.responsibilities.split("\n").map((l) => l.trim()).filter(Boolean);
  const statusLabel = a.group === "Current" && a.status === "Pending" ? "Pending" : a.group === "Current" ? "In progress" : a.group;
  const statusTone = a.group === "Completed" ? "success" : a.group === "Current" && a.status === "Pending" ? "warning" : "info";
  const responseStatus = a.responseStatus ?? "Pending";
  const canRespond = a.status !== "Completed" && a.status !== "Cancelled";
  const respond = async (response: "Accepted" | "Declined") => {
    setResponseBusy(true);
    setResponseError("");
    setResponseNotice("");
    try {
      await api.respondToAssignment(a.id, response);
      await reload();
      setResponseNotice(response === "Accepted" ? "Your assignment is confirmed." : "Your response was sent to the coordinator.");
    } catch (reason) {
      setResponseError(reason instanceof Error ? reason.message : "Could not update your assignment response.");
    } finally {
      setResponseBusy(false);
    }
  };
  return (
    <div className="page">
      <button className="back-link" onClick={() => go("assignments")}><Icon name="arrow" size={17} />Back to assignments</button>
      <PageHeader title={a.title} description="Your assignment details and day-of instructions." action={<Status tone={statusTone}>{statusLabel}</Status>} />
      <div className="assignment-hero panel"><div className="assignment-date large"><strong>{fmtDate(d, { day: "numeric" })}</strong><span>{fmtDate(d, { month: "short" }).toUpperCase()}</span></div><div><span className="eyebrow">YOUR ROLE</span><h2>{a.role}</h2><p>{a.kind === "event" ? "Event" : "Project"} assignment{a.endsOn ? ` · until ${fmtDate(a.endsOn)}` : ""}</p></div>{lines.length > 0 && <Button onClick={() => setShowInstructions(!showInstructions)}>{showInstructions ? "Hide instructions" : "View instructions"}</Button>}</div>
      {canRespond && <section className={`panel assignment-response-card response-${responseStatus.toLowerCase()}`}>
        <div><span className="assignment-follow-up-icon"><Icon name={responseStatus === "Accepted" ? "check" : responseStatus === "Declined" ? "x" : "clock"} size={20} /></span><div><span className="eyebrow">YOUR CONFIRMATION</span><h2>{responseStatus === "Accepted" ? "You’ve confirmed this assignment" : responseStatus === "Declined" ? "You’ve declined this assignment" : "Can you take this assignment?"}<span className={`assignment-response-pill response-pill-${responseStatus.toLowerCase()}`}>{responseStatus === "Pending" ? "Needs your response" : responseStatus}</span></h2><p>{responseStatus === "Accepted" ? "If your plans change, update your response and let the coordinator know." : responseStatus === "Declined" ? "If your plans change, you can still confirm before the assignment starts." : "Let the coordinator know whether you’re available. Your weekly availability can be updated from your profile."}</p></div></div>
        <div className="assignment-response-actions">
          {responseStatus !== "Accepted" && <Button disabled={responseBusy} onClick={() => void respond("Accepted")}>{responseBusy ? "Saving…" : "Confirm assignment"}</Button>}
          {responseStatus !== "Declined" && <Button variant="secondary" disabled={responseBusy} onClick={() => void respond("Declined")}>Decline</Button>}
          <Button variant="ghost" onClick={() => go("profile")}>Update availability</Button>
        </div>
        {responseError && <p className="form-error" role="alert">{responseError}</p>}
        {responseNotice && <p className="assignment-message-notice" role="status"><Icon name="check" size={14} />{responseNotice}</p>}
      </section>}
      {showInstructions && <section className="panel profile-section"><h2>Day-of instructions</h2><ol>{lines.map((l, i) => <li key={i}>{l}</li>)}</ol></section>}
      {(a.kind === "event" || a.kind === "project") && <FeedbackQr assignmentId={a.id} title={a.title} contactName={a.contactName} contactEmail={a.contactEmail} />}
      <div className="detail-layout">
        <main className="panel detail-content padded"><h2>Schedule</h2><div className="detail-facts"><Fact icon="clock" label="Time" value={fmtTime(a.startsAt) || fmtDate(a.startsOn)} /><Fact icon="map" label="Location" value={a.location || "To be confirmed"} /></div>
          {lines.length > 0 && <><h2>Your responsibilities</h2><ul className="check-list">{lines.map((l, i) => <li key={i}><Icon name="check" />{l}</li>)}</ul></>}</main>
        <aside className="panel contact-card"><span className="eyebrow">YOUR CONTACT</span><div><Avatar name={a.contactName} /><span><strong>{a.contactName}</strong><small>Program Coordinator</small></span></div>{a.contactEmail && <a className="btn btn-secondary" href={`mailto:${a.contactEmail}?subject=${encodeURIComponent(a.title)}`}><Icon name="message" size={18} />Send message</a>}</aside>
      </div>
      <AssignmentConversation assignmentId={a.id} />
    </div>
  );
}

function Fact({ icon, label, value }: { icon: "clock" | "map"; label: string; value: string }) {
  return <div><span><Icon name={icon} /></span><p>{label}</p><strong>{value}</strong></div>;
}

function Avatar({ name }: { name: string }) {
  return <span className="avatar" aria-label={name}>{name.split(" ").map((n) => n[0]).slice(0, 2).join("")}</span>;
}
