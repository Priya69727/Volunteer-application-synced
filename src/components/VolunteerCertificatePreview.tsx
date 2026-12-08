import {
  formatVolunteerCertificateDate,
  getVolunteerCertificateDescription,
  type VolunteerCertificateData,
} from "./volunteerCertificateContent";

export default function VolunteerCertificatePreview({ data }: { data: VolunteerCertificateData }) {
  return (
    <div className="certificate-page" aria-label="Volunteer service certificate preview">
      <div className="certificate-inner">
        <div className="certificate-brand">
          <img src="/hope-foundation-logo.png" alt="Hope Foundation" />
        </div>
        <div className="certificate-eyebrow">Certificate of</div>
        <div className="certificate-heading">VOLUNTEER SERVICE</div>
        <p className="certificate-intro">This is to certify that</p>
        <div className="certificate-name">{data.fullName || "Your Name Here"}</div>
        <p className="certificate-description">{getVolunteerCertificateDescription(data)}</p>
        <div className="certificate-bottom">
          <div>
            Date of Issue: {formatVolunteerCertificateDate(data.issuedOn)}
            <br />
            Place: Talegaon Dabhade
          </div>
          <div className="certificate-signature">
            <div className="certificate-signature-line">Authorized Signatory</div>
            <small>Hope Foundation</small>
          </div>
        </div>
        <div className="certificate-seal" aria-hidden="true">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z" />
          </svg>
        </div>
        <div className="certificate-motto">
          Empowering Lives&nbsp; | &nbsp;Spreading Hope&nbsp; | &nbsp;Creating Impact
          <span className="certificate-registration">
            Reg. No.: Kolhapur/000565/2018 · hopeimpact65@gmail.com · {data.certificateNumber}
          </span>
        </div>
      </div>
    </div>
  );
}
