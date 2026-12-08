export type VolunteerCertificateData = {
  fullName: string;
  serviceHours: number;
  issuedOn: string | null;
  certificateNumber: string;
};

export function formatVolunteerCertificateDate(value: string | null) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

export function getVolunteerCertificateDescription(data: Pick<VolunteerCertificateData, "serviceHours">) {
  const hoursText = data.serviceHours
    ? `, contributing ${data.serviceHours} hours`
    : "";
  return `has completed volunteer service with Hope Foundation${hoursText}. We appreciate your dedication, teamwork and valuable contribution to our mission.`;
}
