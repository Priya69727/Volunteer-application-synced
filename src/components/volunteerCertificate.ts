import { jsPDF } from "jspdf";
import { formatVolunteerCertificateDate, getVolunteerCertificateDescription } from "./volunteerCertificateContent";
import type { VolunteerCertificateData } from "./volunteerCertificateContent";

function filenamePart(value: string) {
  return value.trim().replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "").toLowerCase() || "volunteer";
}

export async function createVolunteerCertificate(data: VolunteerCertificateData) {
  const logoResponse = await fetch("/hope-foundation-logo.png");
  if (!logoResponse.ok) throw new Error("The Hope Foundation certificate logo could not be loaded.");
  const logo = new Uint8Array(await logoResponse.arrayBuffer());

  const pdf = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const center = pageWidth / 2;
  const teal: [number, number, number] = [20, 102, 117];
  const gold: [number, number, number] = [201, 158, 77];

  pdf.setProperties({
    title: `${data.fullName} - Volunteer Service Certificate`,
    subject: `Hope Foundation volunteer certificate ${data.certificateNumber}`,
  });
  pdf.setFillColor(255, 253, 248);
  pdf.rect(0, 0, pageWidth, pageHeight, "F");
  pdf.setDrawColor(213, 181, 106);
  pdf.setLineWidth(0.35);
  pdf.rect(8, 8, pageWidth - 16, pageHeight - 16);
  pdf.setDrawColor(...gold);
  pdf.setLineWidth(0.25);
  pdf.rect(10, 10, pageWidth - 20, pageHeight - 20);
  pdf.addImage(logo, "PNG", center - 31, 12, 62, 29);

  pdf.setFont("helvetica", "normal");
  pdf.setTextColor(150, 107, 24);
  pdf.setFontSize(8);
  pdf.text("CERTIFICATE OF", center, 48, { align: "center", charSpace: 2.2 });

  pdf.setFont("times", "bold");
  pdf.setTextColor(...teal);
  pdf.setFontSize(27);
  pdf.text("VOLUNTEER SERVICE", center, 60, { align: "center", charSpace: 1.6 });

  pdf.setFont("times", "italic");
  pdf.setTextColor(119, 115, 107);
  pdf.setFontSize(13);
  pdf.text("This is to certify that", center, 76, { align: "center" });

  pdf.setFont("times", "bold");
  pdf.setTextColor(8, 127, 144);
  pdf.setFontSize(data.fullName.length > 34 ? 22 : data.fullName.length > 24 ? 27 : 32);
  pdf.text(data.fullName.slice(0, 100), center, 92, { align: "center", maxWidth: pageWidth - 80 });
  pdf.setDrawColor(...gold);
  pdf.setLineWidth(0.5);
  pdf.line(pageWidth * 0.22, 97, pageWidth * 0.78, 97);

  const description = getVolunteerCertificateDescription(data);
  pdf.setFont("times", "normal");
  pdf.setTextColor(98, 95, 89);
  pdf.setFontSize(13);
  pdf.text(pdf.splitTextToSize(description, pageWidth * 0.72), center, 115, {
    align: "center",
    lineHeightFactor: 1.65,
  });

  pdf.setFont("helvetica", "normal");
  pdf.setTextColor(119, 115, 107);
  pdf.setFontSize(8);
  pdf.text(`Date of Issue: ${formatVolunteerCertificateDate(data.issuedOn)}`, 31, 161);
  pdf.text("Place: Talegaon Dabhade", 31, 167);

  pdf.setDrawColor(...gold);
  pdf.setLineWidth(0.4);
  pdf.line(pageWidth - 88, 158, pageWidth - 31, 158);
  pdf.setFont("helvetica", "bold");
  pdf.setTextColor(...teal);
  pdf.setFontSize(9);
  pdf.text("Authorized Signatory", pageWidth - 59.5, 164, { align: "center" });
  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(8);
  pdf.text("Hope Foundation", pageWidth - 59.5, 169, { align: "center" });

  pdf.setDrawColor(185, 138, 43);
  pdf.setFillColor(245, 235, 200);
  pdf.circle(center, 163, 9, "FD");
  pdf.setDrawColor(213, 181, 106);
  pdf.circle(center, 163, 7, "S");
  pdf.setFont("times", "bold");
  pdf.setTextColor(130, 98, 31);
  pdf.setFontSize(14);
  pdf.text("H", center, 168, { align: "center" });

  pdf.setFont("times", "italic");
  pdf.setTextColor(22, 131, 151);
  pdf.setFontSize(9);
  pdf.text("Empowering Lives  |  Spreading Hope  |  Creating Impact", center, 190, { align: "center" });
  pdf.setFont("helvetica", "normal");
  pdf.setTextColor(143, 138, 128);
  pdf.setFontSize(6);
  pdf.text(`Reg. No.: Kolhapur/000565/2018  ·  hopeimpact65@gmail.com  ·  ${data.certificateNumber}`, center, 197, { align: "center", maxWidth: pageWidth - 30 });

  return {
    pdf,
    fileName: `${filenamePart(data.fullName)}-volunteer-certificate-${filenamePart(data.certificateNumber)}.pdf`,
  };
}
