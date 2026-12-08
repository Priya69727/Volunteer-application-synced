# Hope Foundation – Volunteer Portal

User-facing app for volunteers. It uses the **same backend, database and login** as the NGO Management System, so
applications, assignments, contribution records, certificates, community posts, comments, likes, connections and
community notifications are shared with the main system. Applicant Members and Volunteers use the volunteer workspace.
Admin, Project Manager and Staff accounts can use the coordinator workspace; Admins can also open community moderation.

## 1. Main backend integration

The main NGO Management System backend is the source of truth for portal records and authorization. Its registered
`/api/portal/*` routes cover applications, assignments, attendance, assessments, rankings, notifications, coordination,
waitlists, and certificate metadata. The portal reads coordinator-issued certificates from the same
`volunteer_recognitions` records as the main app; both sides use the record ID, issue date, and verified attendance hours.

The `backend-patch/` directory contains integration/reference files for alternate backend checkouts. Do **not** copy the
entire patch folder over the main backend or replace its `app/main.py` or `app/config.py`; the main application contains
additional routers and settings. For a fresh main-backend database, apply its Alembic chain through
`0026_engagement_workflow` before starting the API. Restart the API after changing backend code; the local development
server does not use automatic reload.

## 2. Run the portal
```
npm install
npm run dev        # http://localhost:5175  (proxies /api -> http://127.0.0.1:8000)
```
Set `API_PROXY_TARGET` if the API is elsewhere. In production serve both behind one domain (or add the portal origin to `PORTAL_ORIGINS`).

## How it syncs
- **Sign up / sign in**: main `/api/auth/*` (cookie session). New sign-ups are `Member`; a volunteer profile is created automatically.
- **Staff approve** the application in the admin app (People → Volunteers) → profile becomes `Active` → the user's role is promoted to `Volunteer` on next load.
- **Projects / Events** shown are live `projects` (Active/Upcoming) and `events` (Scheduled).
- **Apply** creates a `volunteer_applications` row (visible in admin Applications tab).
- **Assignments / hours** come from `volunteer_assignments` and `volunteer_attendance` that staff enter in the admin app.
- **Dashboard / impact** surfaces the nearest assignment, offers an `.ics` calendar download, and celebrates verified activity and hour milestones.
- **Rankings** use verified attendance: 120 points per distinct project and 80 per distinct event. Only active volunteers can view the leaderboard.
- **Volunteer assessments** are submitted through the public project/event QR form and stored in `volunteer_assignment_feedback`. The QR identifies the volunteer and activity; only that active volunteer can read its responses. Attendees do not need an account.
- **Volunteer feedback loop** summarizes private attendee ratings and comments and provides a direct coordinator contact link.
- **Notification preferences** are stored on the volunteer profile. In-app inbox updates and opt-in browser alerts cover application/assignment updates and event reminders; browser alerts run while the portal is open.
- **Profile, skills, availability** are saved to `volunteer_profiles`. Availability uses the main app's shared `availability` value (e.g. `Sat-Morning, Sun-Afternoon`) and is displayed read-only in the main app's Skills & Availability view.
- **Community** uses the main app's `community_posts`, `community_post_comments`, `community_post_likes`,
  `community_connections`, `community_post_reports` and `community_notifications` tables. Only active volunteer
  profiles are discoverable; contact details are not returned by the directory endpoint.
- **Community notifications** (likes, comments, connection requests and accepted requests) are returned in the portal
  inbox, and their read/unread state is updated in the backend.
- **Moderation** is available to Admin accounts in the portal; staff can dismiss a report or hide the reported post.

Local-only: avatar photo, local read state for non-community notifications, and the “Share skills with organisers” preference. Post text, post images, comments, likes, reports,
connection requests, accepted connections, rankings and volunteer assessments are server-backed.
Password reset is handled by an administrator (main system has no self-service reset).
