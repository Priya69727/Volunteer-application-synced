import { Avatar, Button, Icon, OpportunityCard, SectionTitle, StatCard, Status, cardFor, type Page } from "../components/shared";
import { usePortal } from "../components/portal";
import { fmtDate, fmtTime, getProfileCompletion, toneFor } from "../api";
import { VolunteerMilestones } from "../components/VolunteerMilestones";

function escapeCalendarText(value: string) {
  return value.replace(/\\/g, "\\\\").replace(/\r?\n/g, "\\n").replace(/,/g, "\\,").replace(/;/g, "\\;");
}

function calendarTimestamp(value: string) {
  return new Date(value).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
}

function downloadAssignmentCalendar(assignment: { id: string; title: string; role: string; responsibilities: string; location: string; startsAt: string | null; endsAt: string | null; startsOn: string | null; endsOn: string | null }) {
  const dateOnly = !assignment.startsAt && Boolean(assignment.startsOn);
  const start = assignment.startsAt ?? `${assignment.startsOn}T00:00:00Z`;
  const startDate = new Date(start);
  if (Number.isNaN(startDate.getTime())) return;
  const startValue = dateOnly
    ? `;VALUE=DATE:${assignment.startsOn!.replace(/-/g, "")}`
    : `:${calendarTimestamp(start)}`;
  let endValue: string;
  if (dateOnly) {
    const exclusiveEnd = new Date(`${assignment.endsOn ?? assignment.startsOn}T00:00:00Z`);
    exclusiveEnd.setUTCDate(exclusiveEnd.getUTCDate() + 1);
    endValue = `;VALUE=DATE:${exclusiveEnd.toISOString().slice(0, 10).replace(/-/g, "")}`;
  } else {
    const end = assignment.endsAt ? new Date(assignment.endsAt) : new Date(startDate.getTime() + 60 * 60 * 1000);
    endValue = `:${calendarTimestamp(end.toISOString())}`;
  }
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Hope Foundation//Volunteer Portal//EN",
    "BEGIN:VEVENT",
    `UID:${assignment.id}@hopefoundation.org`,
    `DTSTAMP:${calendarTimestamp(new Date().toISOString())}`,
    `DTSTART${startValue}`,
    `DTEND${endValue}`,
    `SUMMARY:${escapeCalendarText(assignment.title)}`,
    `DESCRIPTION:${escapeCalendarText([assignment.role, assignment.responsibilities].filter(Boolean).join(" — "))}`,
    ...(assignment.location ? [`LOCATION:${escapeCalendarText(assignment.location)}`] : []),
    "END:VEVENT",
    "END:VCALENDAR",
  ];
  const url = URL.createObjectURL(new Blob([lines.join("\r\n")], { type: "text/calendar;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = `${assignment.title.trim().replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "").toLowerCase() || "volunteer-assignment"}.ics`;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function MiniApplication({ title, type, status, applied, onClick }: { title: string; type: string; status: string; applied: string; onClick: () => void }) {
  return <button className="mini-application" onClick={onClick}><span className="mini-icon"><Icon name={type === "Event" ? "calendar" : "folder"} /></span><span><strong>{title}</strong><small>{type} · Applied {applied}</small></span><Status tone={toneFor(status)}>{status}</Status><Icon name="chevron" size={16} /></button>;
}

export function DashboardPage({ go }: { go: (p: Page) => void }) {
  const { me, opportunities, applications, assignments, contributions, select, selectApplication, selectAssignment } = usePortal();
  const today = new Intl.DateTimeFormat("en", { weekday: "long", day: "numeric", month: "long" }).format(new Date());
  const stats = me!.stats;
  const profile = me!.profile;
  const profileCompletion = getProfileCompletion(profile);
  const upcomingAssignments = assignments
    .filter((assignment) => assignment.group === "Upcoming")
    .sort((first, second) => new Date(first.startsAt ?? first.startsOn ?? "").getTime() - new Date(second.startsAt ?? second.startsOn ?? "").getTime());
  const next = upcomingAssignments[0] ?? assignments.find((assignment) => assignment.group === "Current");
  const nextDate = next?.startsAt ?? next?.startsOn ?? null;
  const pendingApplication = applications.find((application) => application.status === "Pending" || application.status === "Under review");
  const upcoming = assignments.filter((a) => a.group === "Upcoming").length;
  const calendarItems = [
    ...assignments.filter((assignment) => assignment.group === "Upcoming").map((assignment) => ({
      id: assignment.id,
      title: assignment.title,
      date: assignment.startsAt ?? assignment.startsOn,
      kind: "assignment" as const,
      assignment,
    })),
    ...opportunities.filter((opportunity) => opportunity.kind === "event" && opportunity.startsAt && new Date(opportunity.startsAt).getTime() >= Date.now()).map((opportunity) => ({
      id: opportunity.id,
      title: opportunity.title,
      date: opportunity.startsAt,
      kind: "event" as const,
      opportunity,
    })),
  ].filter((item) => item.date).sort((a, b) => new Date(a.date!).getTime() - new Date(b.date!).getTime()).slice(0, 3);
  const recentActivities = contributions.items.filter((item) => item.status === "Present" || item.status === "Late").slice(0, 3);
  return (
    <div className="page">
      <section className="welcome-card">
        <div><span className="welcome-kicker"><Icon name="sparkle" size={16} /> {today}</span><h1>Welcome back, {me!.profile.fullName.split(" ")[0]}</h1><p>Here’s what’s happening in your volunteering journey.</p><Button onClick={() => go("projects")}>Explore opportunities</Button></div>
        <div className="next-up"><span className="next-label">{next ? "YOUR NEXT ASSIGNMENT" : "YOUR NEXT STEP"}</span>
          {next ? <><div className="date-tile"><strong>{nextDate ? fmtDate(nextDate, { day: "numeric" }) : "TBD"}</strong><span>{nextDate ? fmtDate(nextDate, { month: "short" }).toUpperCase() : "SCHEDULE"}</span></div><div className="next-up-copy"><strong>{next.title}</strong><p>{[nextDate ? fmtTime(next.startsAt) : "Date not scheduled", next.location, next.role].filter(Boolean).join(" · ")}</p><div className="next-up-actions"><button onClick={() => { selectAssignment(next.id); go("assignment-detail"); }}>View details <Icon name="arrow" size={15} /></button>{nextDate && next.group === "Upcoming" && <button onClick={() => downloadAssignmentCalendar(next)}><Icon name="calendar" size={14} />Add to calendar</button>}</div></div></>
            : pendingApplication ? <div className="next-up-copy next-up-full"><strong>We’re keeping your application moving</strong><p>{pendingApplication.name} · {pendingApplication.status}</p><button onClick={() => { selectApplication(pendingApplication.id); go("application-detail"); }}>Check application <Icon name="arrow" size={15} /></button></div>
              : profileCompletion < 100 ? <div className="next-up-copy next-up-full"><strong>Complete your volunteer profile</strong><p>A few details help coordinators find the right fit for you.</p><button onClick={() => go("profile")}>Finish your profile <Icon name="arrow" size={15} /></button></div>
                : <div className="next-up-copy next-up-full"><strong>No assignments yet</strong><p>Explore opportunities to find your next way to help.</p><button onClick={() => go("projects")}>Browse opportunities <Icon name="arrow" size={15} /></button></div>}
        </div>
      </section>
      <div className="stats-grid">
        <StatCard icon="calendar" label="Upcoming assignments" value={String(upcoming)} note={upcoming ? "See My Assignments" : "Nothing scheduled"} tone="blue" />
        <StatCard icon="file" label="Active applications" value={String(stats.activeApplications)} note={`${stats.applications} submitted in total`} tone="amber" />
        <StatCard icon="briefcase" label="Current assignments" value={String(stats.assignments)} note="Pending or active" tone="violet" />
        <StatCard icon="clock" label="Volunteer hours" value={String(Math.round(stats.hours * 10) / 10)} note={`${stats.days} contribution days`} tone="green" />
      </div>
      <section className="panel dashboard-profile-progress">
        <div><span className="eyebrow">YOUR PROFILE</span><h2>{profileCompletion}% complete</h2><p>{profileCompletion === 100 ? "Your profile is ready to help organisers understand your experience." : "A complete profile helps organisers match you with meaningful opportunities."}</p></div>
        <div className="profile-progress-track" role="progressbar" aria-label="Profile completion" aria-valuemin={0} aria-valuemax={100} aria-valuenow={profileCompletion}><span style={{ width: `${profileCompletion}%` }} /></div>
        <Button variant="secondary" onClick={() => go("profile")}>{profileCompletion === 100 ? "View profile" : "Complete profile"}</Button>
      </section>
      <div className="dashboard-grid">
        <section>
          <SectionTitle title="Open opportunities" action="View all" onClick={() => go("projects")} />
          <div className="opportunity-grid dashboard-opportunities">{opportunities.length ? opportunities.slice(0, 2).map((o) => <OpportunityCard item={cardFor(o, (d) => fmtDate(d, { day: "numeric", month: "short" }))} compact key={`${o.kind}-${o.id}`} onView={() => { select({ kind: o.kind, id: o.id }); go("project-detail"); }} />) : <p>No open opportunities right now. Check back soon.</p>}</div>
        </section>
        <aside>
          <SectionTitle title="My applications" action="View all" onClick={() => go("applications")} />
          <div className="panel application-mini-list">
            {applications.slice(0, 3).map((a) => <MiniApplication key={a.id} title={a.name} type={a.type} status={a.status} applied={fmtDate(a.appliedOn, { day: "numeric", month: "short" })} onClick={() => { selectApplication(a.id); go("application-detail"); }} />)}
            {!applications.length && <p style={{ padding: 16 }}>You haven’t applied yet.</p>}
          </div>
        </aside>
      </div>
      <div className="dashboard-insights-grid">
        <section className="panel dashboard-calendar-preview">
          <div className="dashboard-panel-heading"><div><span className="eyebrow">PLAN AHEAD</span><h2>Upcoming dates</h2></div><button onClick={() => go("assignments")}>My assignments <Icon name="arrow" size={15} /></button></div>
          {calendarItems.length ? calendarItems.map((item) => (
            <button className="dashboard-calendar-row" key={`${item.kind}-${item.id}`} onClick={() => {
              if (item.kind === "assignment") {
                selectAssignment(item.id);
                go("assignment-detail");
              } else {
                select({ kind: "event", id: item.id });
                go("project-detail");
              }
            }}>
              <span className="dashboard-date-tile"><strong>{fmtDate(item.date, { day: "numeric" })}</strong><small>{fmtDate(item.date, { month: "short" }).toUpperCase()}</small></span>
              <span><strong>{item.title}</strong><small>{item.kind === "event" ? "Community event" : "Volunteer assignment"}</small></span>
              <Icon name="chevron" size={16} />
            </button>
          )) : <p className="dashboard-insight-empty">Your upcoming assignments and registered events will appear here.</p>}
        </section>
        <section className="panel dashboard-recent-activity">
          <div className="dashboard-panel-heading"><div><span className="eyebrow">YOUR JOURNEY</span><h2>Recently completed</h2></div><button onClick={() => go("contributions")}>View history <Icon name="arrow" size={15} /></button></div>
          {recentActivities.length ? recentActivities.map((item, index) => (
            <div className="dashboard-recent-row" key={`${item.date}-${item.name}-${index}`}>
              <span className="recent-activity-icon"><Icon name={item.kind === "Event" ? "calendar" : "check"} size={17} /></span>
              <span><strong>{item.name}</strong><small>{fmtDate(item.date, { day: "numeric", month: "short" })} · {item.hours} hours</small></span>
              <Status tone={item.status === "Late" ? "warning" : "success"}>{item.status}</Status>
            </div>
          )) : <p className="dashboard-insight-empty">Completed activities will appear here after attendance is recorded.</p>}
        </section>
      </div>
      <section className="panel dashboard-milestones">
        <div className="dashboard-panel-heading"><div><span className="eyebrow">MILESTONES & RECOGNITION</span><h2>Small wins worth celebrating</h2></div><button onClick={() => go("contributions")}>Your full impact story <Icon name="arrow" size={15} /></button></div>
        <VolunteerMilestones stats={stats} compact />
      </section>
      <div className="bottom-grid">
        <section className="panel contribution-panel">
          <div><span className="eyebrow">YOUR IMPACT</span><h2>{Math.round(stats.hours * 10) / 10} hours of positive change</h2><p>You’ve contributed to {stats.projects} projects and {stats.events} community events.</p><Button variant="secondary" onClick={() => go("contributions")}>View contributions</Button></div>
          <div className="impact-ring"><div><strong>{Math.round(stats.hours)}</strong><span>hours</span></div></div>
        </section>
        <section className="panel community-callout">
          <div className="avatar-stack"><Avatar name={me!.profile.fullName} /></div>
          <div><h3>Your community</h3><p>Connect with volunteers who share your interests.</p></div>
          <Button variant="ghost" onClick={() => go("networking")}>Find people</Button>
        </section>
      </div>
    </div>
  );
}
