import { Icon, type IconName } from "./shared";
import type { Stats } from "../api";

type Milestone = {
  title: string;
  detail: string;
  icon: IconName;
  earned: boolean;
};

function getMilestones(stats: Stats): Milestone[] {
  const activities = stats.projects + stats.events;
  return [
    { title: "First shift", detail: stats.days ? `${stats.days} contribution day${stats.days === 1 ? "" : "s"}` : "Log your first verified shift", icon: "heart", earned: stats.days > 0 },
    { title: "Project partner", detail: stats.projects ? `${stats.projects} project${stats.projects === 1 ? "" : "s"} supported` : "Join your first project", icon: "folder", earned: stats.projects > 0 },
    { title: "Community spark", detail: stats.events ? `${stats.events} event${stats.events === 1 ? "" : "s"} attended` : "Attend your first event", icon: "calendar", earned: stats.events > 0 },
    { title: "Five activities", detail: `${Math.min(activities, 5)} of 5 projects and events`, icon: "sparkle", earned: activities >= 5 },
    { title: "10 hours", detail: `${Math.min(Math.floor(stats.hours), 10)} of 10 verified hours`, icon: "clock", earned: stats.hours >= 10 },
    { title: "25 hours", detail: `${Math.min(Math.floor(stats.hours), 25)} of 25 verified hours`, icon: "trophy", earned: stats.hours >= 25 },
  ];
}

export function VolunteerMilestones({ stats, compact = false }: { stats: Stats; compact?: boolean }) {
  return (
    <div className={`volunteer-milestones ${compact ? "compact" : ""}`}>
      {getMilestones(stats).map((milestone) => (
        <article className={`volunteer-milestone ${milestone.earned ? "earned" : "locked"}`} key={milestone.title}>
          <span className="volunteer-milestone-icon"><Icon name={milestone.icon} size={compact ? 16 : 19} /></span>
          <span className="volunteer-milestone-copy">
            <strong>{milestone.title}</strong>
            <small>{milestone.detail}</small>
          </span>
          {milestone.earned && <Icon name="check" size={15} />}
        </article>
      ))}
    </div>
  );
}
