import { useEffect, useState } from "react";
import { ApiError, api, type VolunteerRank } from "../api";
import { Icon, PageHeader } from "../components/shared";
import { usePortal } from "../components/portal";

const tiers = [
  { name: "Seedling", points: 0 },
  { name: "Contributor", points: 400 },
  { name: "Changemaker", points: 900 },
  { name: "Hope Champion", points: 1500 },
];

export function LeaderboardPage() {
  const { me } = usePortal();
  const [volunteers, setVolunteers] = useState<VolunteerRank[]>([]);
  const [myRank, setMyRank] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadLeaderboard = async () => {
    setLoading(true);
    setError("");
    try {
      const result = await api.leaderboard();
      setVolunteers(result.items);
      setMyRank(result.myRank);
    } catch (reason) {
      setError(reason instanceof ApiError && reason.status === 404
        ? "Volunteer rankings aren’t enabled on the Hope Foundation API yet."
        : reason instanceof Error ? reason.message : "Could not load volunteer rankings.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadLeaderboard();
  }, []);

  const currentVolunteer = volunteers.find((person) => person.id === me?.profile.id);
  const tierIndex = currentVolunteer
    ? tiers.reduce((current, tier, index) => currentVolunteer.points >= tier.points ? index : current, 0)
    : 0;
  const currentTier = tiers[tierIndex];
  const nextTier = tiers[tierIndex + 1];
  const tierProgress = currentVolunteer && nextTier
    ? Math.min(100, ((currentVolunteer.points - currentTier.points) / (nextTier.points - currentTier.points)) * 100)
    : 100;

  return (
    <div className="page leaderboard-page">
      <PageHeader title="Volunteer Rankings" description="Every project and event you show up for moves your standing forward." />
      <section className="leaderboard-hero">
        <div className="leaderboard-hero-copy">
          <span className="eyebrow light"><Icon name="sparkle" size={14} /> A little friendly motivation</span>
          <h2>Show up. Make a difference.<br />See your impact grow.</h2>
          <p>Points are earned from verified participation, not just sign-ups.</p>
        </div>
        <div className="leaderboard-rules" aria-label="How points are earned">
          <div><span className="leaderboard-rule-icon project"><Icon name="briefcase" size={18} /></span><strong>120</strong><small>per project</small></div>
          <div><span className="leaderboard-rule-icon event"><Icon name="calendar" size={18} /></span><strong>80</strong><small>per event</small></div>
          <span className="leaderboard-rules-note">Each distinct project or event counts once.</span>
        </div>
      </section>

      {currentVolunteer && (
        <section className="leaderboard-standing panel" aria-label="Your volunteer standing">
          <div className="standing-rank">
            <span>Your place</span>
            <strong>#{myRank ?? "—"}</strong>
            <small>of {volunteers.length} volunteers</small>
          </div>
          <div className="standing-progress">
            <div className="standing-tier">
              <span className="standing-medal"><Icon name="trophy" size={18} /></span>
              <span><small>YOUR CURRENT TIER</small><strong>{currentTier.name}</strong></span>
              <strong className="standing-points">{currentVolunteer.points.toLocaleString()} <small>pts</small></strong>
            </div>
            <div className="tier-track" role="progressbar" aria-label="Progress to next volunteer tier" aria-valuenow={Math.round(tierProgress)} aria-valuemin={0} aria-valuemax={100}>
              <span style={{ width: `${tierProgress}%` }} />
            </div>
            <p>{nextTier ? `${Math.max(0, nextTier.points - currentVolunteer.points)} points to ${nextTier.name}` : "You’ve reached the highest tier. Thank you for leading the way."}</p>
          </div>
          <div className="standing-activity">
            <span><strong>{currentVolunteer.projects}</strong><small>projects</small></span>
            <span><strong>{currentVolunteer.events}</strong><small>events</small></span>
          </div>
        </section>
      )}

      <div className="leaderboard-section-heading">
        <div><span className="eyebrow">Together, we make it happen</span><h2>Community leaderboard</h2></div>
        <span><Icon name="users" size={16} /> {volunteers.length} active volunteers</span>
      </div>

      {error && <div className="leaderboard-error" role="alert"><p>{error}</p><button className="btn btn-secondary" onClick={() => void loadLeaderboard()}>Try again</button></div>}
      {loading && <p className="leaderboard-message" role="status">Loading volunteer rankings…</p>}
      {!loading && !error && volunteers.length === 0 && (
        <div className="leaderboard-empty panel"><span><Icon name="trophy" size={25} /></span><h3>The leaderboard is getting ready</h3><p>As attendance is recorded, volunteer rankings will appear here.</p></div>
      )}
      {!loading && !error && volunteers.length > 0 && (
        <>
          <div className="leaderboard-table-head" aria-hidden="true"><span>RANK</span><span>VOLUNTEER</span><span>PARTICIPATION</span><span>POINTS</span></div>
          <section className="leaderboard-list" aria-label="Volunteer leaderboard">
            {volunteers.map((person) => (
              <article className={`leaderboard-row ${person.id === me?.profile.id ? "is-you" : ""} ${person.rank <= 3 ? `top-rank top-rank-${person.rank}` : ""}`} key={person.id}>
                <div className={`leaderboard-rank rank-${person.rank}`}><strong>{String(person.rank).padStart(2, "0")}</strong></div>
                <div className="leaderboard-person">
                  <span className="leaderboard-avatar">{person.name.split(" ").map((part) => part[0]).slice(0, 2).join("")}</span>
                  <span className="leaderboard-person-copy">
                    <strong>{person.name}{person.id === me?.profile.id && <em>YOU</em>}</strong>
                    <small><Icon name="map" size={12} />{person.location || "Hope Foundation"}</small>
                  </span>
                </div>
                <div className="leaderboard-metrics">
                  <span><strong>{person.projects}</strong><small>Projects</small></span>
                  <span><strong>{person.events}</strong><small>Events</small></span>
                </div>
                <div className="leaderboard-score"><strong>{person.points.toLocaleString()}</strong><small>points</small></div>
              </article>
            ))}
          </section>
        </>
      )}
      <p className="leaderboard-footnote"><Icon name="shield" size={14} /> Rankings use completed attendance records and are visible only to volunteers.</p>
    </div>
  );
}
