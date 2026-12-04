import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { numberToWords, formatINR } from "./pricing";

// Strips non-ASCII characters (Tamil, emojis, hidden unicode) that jsPDF Helvetica renders as garbled symbols
export function sanitizePdfText(value = "") {
  if (value === null || value === undefined) return "";
  return String(value)
    .normalize("NFKD")
    .replace(/[^\x20-\x7E]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

// Wraps sanitized text strictly inside maxWidth (mm) so it never overflows column borders
function drawSafeText(doc, rawText, x, y, maxWidth, lineHeight = 3.8, maxLines = 2) {
  const clean = sanitizePdfText(rawText);
  if (!clean) return;
  const lines = doc.splitTextToSize(clean, maxWidth).slice(0, maxLines);
  lines.forEach((line, index) => {
    doc.text(line, x, y + index * lineHeight);
  });
}

export function drawReceipt(doc, p, startY) {
  doc.setDrawColor(0);
  doc.setLineWidth(0.3);
  doc.rect(10, startY, 190, 93);

  doc.line(10, startY + 20, 200, startY + 20);
  doc.line(10, startY + 26, 200, startY + 26);
  doc.line(10, startY + 50, 145, startY + 50);
  doc.line(10, startY + 56, 145, startY + 56);
  doc.line(145, startY + 68, 200, startY + 68);
  doc.line(10, startY + 76, 200, startY + 76);

  doc.line(145, startY, 145, startY + 76);
  doc.line(175, startY + 20, 175, startY + 76);
  doc.line(77, startY + 20, 77, startY + 50);
  doc.line(16, startY + 26, 16, startY + 50);
  doc.line(83, startY + 26, 83, startY + 50);

  doc.line(22, startY + 50, 22, startY + 76);
  doc.line(95, startY + 50, 95, startY + 76);
  doc.line(110, startY + 50, 110, startY + 76);
  doc.line(125, startY + 50, 125, startY + 76);

  doc.line(77, startY + 76, 77, startY + 93);
  doc.line(145, startY + 76, 145, startY + 93);

  doc.setFont("helvetica", "bolditalic");
  doc.setFontSize(22);
  doc.text("MPS", 12, startY + 14);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.text("MECHERI", 36, startY + 10);
  doc.text("PARCEL SERVICE", 36, startY + 16);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(6);
  doc.text("• WE DELIVER TRUST •", 42, startY + 19);

  const centerX = 107;
  doc.setFontSize(8);
  doc.setFont("helvetica", "bold");
  doc.text("GSTIN : 33CICPS6965E1Z1", centerX, startY + 6, { align: "center" });
  doc.setFont("helvetica", "normal");
  doc.text("Dharmapuri Main Road, Mecheri, Salem-Dt.", centerX, startY + 10, { align: "center" });
  doc.setFont("helvetica", "bold");
  doc.text("90033 77185 / 80726 72255", centerX, startY + 14, { align: "center" });

  doc.setFontSize(9);
  doc.text(`LR. NO.  :  ${sanitizePdfText(p.id)}`, 147, startY + 6);
  doc.text(`Date     :  ${sanitizePdfText(p.date)}`, 147, startY + 12);
  doc.text(`Pay Mode:  ${sanitizePdfText(p.payment)}`, 147, startY + 18);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  drawSafeText(doc, `From : ${sanitizePdfText(p.from)}`, 12, startY + 24, 63, 3.5, 1);
  drawSafeText(doc, `To : ${sanitizePdfText(p.to)}`, 79, startY + 24, 64, 3.5, 1);
  doc.text("Particulars", 152, startY + 24);
  doc.text("Amount", 182, startY + 24);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(7);
  doc.text("Consignor", 14, startY + 45, { angle: 90 });
  doc.text("Consignee", 81, startY + 45, { angle: 90 });

  // Consignor column (x: 18 to 77 -> max width 57mm)
  doc.setFontSize(8);
  doc.setFont("helvetica", "normal");
  drawSafeText(doc, `Tel : ${sanitizePdfText(p.sPhone)}`, 18, startY + 31, 57, 3.5, 1);
  drawSafeText(doc, `GST : ${sanitizePdfText(p.sGst || "")}`, 18, startY + 36, 57, 3.5, 1);
  doc.setFont("helvetica", "bold");
  drawSafeText(doc, p.sName, 18, startY + 42, 57, 3.8, 2);

  // Consignee column (x: 85 to 145 -> max width 58mm)
  doc.setFont("helvetica", "normal");
  drawSafeText(doc, `Tel : ${sanitizePdfText(p.rPhone)}`, 85, startY + 31, 58, 3.5, 1);
  drawSafeText(doc, `GST : ${sanitizePdfText(p.rGst || "")}`, 85, startY + 36, 58, 3.5, 1);
  doc.setFont("helvetica", "bold");
  drawSafeText(doc, p.rName, 85, startY + 42, 58, 3.8, 2);

  doc.setFontSize(7);
  doc.setFont("helvetica", "normal");
  const particulars = ["Freight", "Hamali", "Fuel Sur", "Docket", "Collection", "Others"];
  particulars.forEach((item, i) => {
    doc.text(item, 147, startY + 31 + i * 6);
  });
  doc.setFontSize(9);
  doc.setFont("helvetica", "bold");
  doc.text(`Rs. ${p.price}`, 178, startY + 31);

  doc.setFontSize(7);
  doc.setFont("helvetica", "normal");
  doc.text("Qty", 12, startY + 54);
  doc.text("Description (Cargo)", 40, startY + 54);
  doc.text("Value", 98, startY + 54);
  doc.text("Weight", 112, startY + 54);
  doc.text("Private Mark", 127, startY + 54);

  doc.setFontSize(8);
  doc.setFont("helvetica", "bold");
  const cList =
    p.cargoList && p.cargoList.length > 0
      ? p.cargoList
      : [{ count: p.count, type: p.type, size: p.size, weight: p.actualWeight }];

  cList.slice(0, 3).forEach((item, idx) => {
    const yPos = startY + 61 + idx * 6;
    const descText = `${sanitizePdfText(item.type)}${
      item.size && item.size !== "Standard" ? ` (${sanitizePdfText(item.size)})` : ""
    }`;
    doc.text(`${sanitizePdfText(item.count)}`, 14, yPos);
    drawSafeText(doc, descText, 24, yPos, 69, 3.5, 1);
    doc.text(`${sanitizePdfText(item.weight || "-")}`, 115, yPos);
  });

  doc.setFontSize(6);
  doc.setFont("helvetica", "normal");
  doc.text("Door Delivery Ground Floor Only", 96, startY + 74);
  doc.setFontSize(9);
  doc.setFont("helvetica", "bold");
  doc.text("Total", 155, startY + 74);
  doc.text(`Rs. ${p.price}`, 178, startY + 74);

  doc.setFontSize(8);
  doc.setFont("helvetica", "bold");
  doc.text("GSTIN Payable by :", 13, startY + 81);
  doc.setFontSize(7);
  doc.setFont("helvetica", "normal");
  doc.rect(13, startY + 84, 2, 2);
  doc.text("Consignor", 17, startY + 86);
  doc.rect(35, startY + 84, 2, 2);
  doc.text("Consignee", 39, startY + 86);
  if (p.payment === "Paid" || p.payment === "Credit" || p.payment === "FOC") doc.text("X", 13.2, startY + 85.8);
  if (p.payment === "To Pay") doc.text("X", 35.2, startY + 85.8);

  doc.setFontSize(7);
  doc.text("Consignee Signature", 85, startY + 81);
  doc.text("For Mecheri Parcel Service", 152, startY + 81);
}

export function generatePDF(p, layout = 1) {
  const doc = new jsPDF();
  if (layout === 1) {
    drawReceipt(doc, p, 10);
  } else if (layout === 2) {
    drawReceipt(doc, p, 10);
    drawReceipt(doc, p, 110);
  } else if (layout === 3) {
    drawReceipt(doc, p, 10);
    drawReceipt(doc, p, 105);
    drawReceipt(doc, p, 200);
  }
  window.open(doc.output("bloburl"), "_blank");
}

export function generateEOD_PDF(dateStr, branch, parcelsList, pettyList) {
  const doc = new jsPDF();
  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.text("END OF DAY (EOD) SETTLEMENT", 105, 15, { align: "center" });
  doc.setFontSize(10);
  doc.text(`Branch: ${sanitizePdfText(branch)} | Date: ${sanitizePdfText(dateStr)}`, 105, 22, { align: "center" });
  doc.line(10, 25, 200, 25);
  let y = 32;
  doc.setFontSize(10);
  doc.text("Cash Collections (Paid Booking & Delivered To-Pay):", 10, y);
  y += 6;
  doc.setFont("helvetica", "normal");
  let totalCash = 0;
  parcelsList.forEach(p => {
    const pDate = p.isoDate ? p.isoDate.split("T")[0] : "";
    if (
      (p.from === branch && p.payment === "Paid" && pDate === dateStr) ||
      (p.to === branch && p.payment === "To Pay" && p.status === "Delivered" && p.deliveryMode === "Cash" && pDate === dateStr)
    ) {
      doc.text(`LR: ${sanitizePdfText(p.id)} | Rs. ${p.price} | Mode: ${sanitizePdfText(p.payment)}`, 10, y);
      totalCash += p.price;
      y += 6;
      if (y > 280) {
        doc.addPage();
        y = 20;
      }
    }
  });
  y += 4;
  doc.setFont("helvetica", "bold");
  doc.text(`Total Cash Collected: Rs. ${totalCash}`, 10, y);
  y += 10;
  doc.line(10, y, 200, y);
  y += 6;
  doc.text("Petty Cash Expenses Today:", 10, y);
  y += 6;
  doc.setFont("helvetica", "normal");
  let totalExp = 0;
  pettyList.forEach(pt => {
    if (pt.date === dateStr) {
      drawSafeText(doc, `${sanitizePdfText(pt.desc)} - Rs. ${pt.amt}`, 10, y, 185, 5, 1);
      totalExp += pt.amt;
      y += 6;
      if (y > 280) {
        doc.addPage();
        y = 20;
      }
    }
  });
  y += 4;
  doc.setFont("helvetica", "bold");
  doc.text(`Total Expenses: Rs. ${totalExp}`, 10, y);
  y += 12;
  doc.setFontSize(12);
  doc.text(`NET CASH TO HANDOVER: Rs. ${totalCash - totalExp}`, 10, y);
  doc.line(10, y + 4, 200, y + 4);

  window.open(doc.output("bloburl"), "_blank");
}

export function generateInvoicePDF(
  customer,
  customerPhone,
  customerGst,
  fromD,
  toD,
  parcelsList,
  manualInvoiceNo,
  manualInvDate,
  gstPercent
) {
  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4"
  });

  const pageWidth = 210;
  const pageHeight = 297;
  const margin = 10;

  // Cleans quotes + non-ASCII characters for clean invoice printing
  const cleanParty = str => {
    const cleaned = sanitizePdfText(str).replace(/["']/g, "").trim();
    return cleaned || "-";
  };

  const formatDisplayDate = dStr => {
    if (!dStr) return "";
    if (typeof dStr === "string" && dStr.includes("-")) {
      const parts = dStr.split("T")[0].split("-");
      if (parts.length === 3) {
        const day = parseInt(parts[2], 10);
        const month = parseInt(parts[1], 10);
        return `${day}/${month}/${parts[0]}`;
      }
    }
    return sanitizePdfText(dStr);
  };

  const getDisplayBookingDate = p => {
    if (p.date) return sanitizePdfText(p.date);
    if (p.isoDate) return formatDisplayDate(p.isoDate);
    return "";
  };

  const formatAmount = val => {
    const num = Number(val) || 0;
    return num % 1 === 0 ? String(num) : num.toFixed(2);
  };

  let partyName = sanitizePdfText(customer) || "N/A";
  let gstText = customerGst ? sanitizePdfText(customerGst).toUpperCase() : "";
  if (partyName.toUpperCase().includes("SAI SILKS")) {
    partyName = "SAI SILKS KALAMANDIR LIMITED";
    if (!gstText) gstText = "33AMCS1175P1ZU";
  }

  const invoiceNo = sanitizePdfText(manualInvoiceNo) || "N/A";
  const printDate = manualInvDate
    ? formatDisplayDate(manualInvDate)
    : new Date().toLocaleDateString("en-IN");

  const billingRangeText = `${sanitizePdfText(fromD) || "Start"} to ${sanitizePdfText(toD) || "End"}`;

  // 1. Clean Header (MPS Parcel Service)
  let curY = 14;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(17);
  doc.setTextColor(0, 0, 0);
  doc.text("MPS Parcel Service", pageWidth / 2, curY, { align: "center" });

  curY += 5;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(0, 0, 0);
  doc.text(
    "Address : Dharmapuri Main Road, Mecheri, Salem-Dt. 636 451. GST : 33CICPS6965E1Z1",
    pageWidth / 2,
    curY,
    { align: "center" }
  );

  curY += 4.5;
  doc.text("Phone Number : 90033 77185 / 80726 72255", pageWidth / 2, curY, { align: "center" });

  curY += 9;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(13.5);
  doc.text("INVOICE", pageWidth / 2, curY, { align: "center" });

  // 2. Customer & Invoice Metadata (Two Clean Columns, No Color Boxes)
  curY += 9;
  const metaStartY = curY;
  const leftX = margin + 4;
  const rightX = 145;

  // Left Column: Customer info
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9.5);
  doc.setTextColor(0, 0, 0);
  doc.text("Party Name : ", leftX, curY);
  const pNamePrefixW = doc.getTextWidth("Party Name : ");
  doc.text(partyName.toUpperCase(), leftX + pNamePrefixW, curY);

  curY += 5;
  doc.text("Phone No : ", leftX, curY);
  const phonePrefixW = doc.getTextWidth("Phone No : ");
  doc.setFont("helvetica", "normal");
  doc.text(sanitizePdfText(customerPhone) || "-", leftX + phonePrefixW, curY);

  if (gstText) {
    curY += 5;
    doc.setFont("helvetica", "bold");
    doc.text("GSTIN : ", leftX, curY);
    const gstPrefixW = doc.getTextWidth("GSTIN : ");
    doc.text(gstText, leftX + gstPrefixW, curY);
  }

  curY += 7;
  doc.setFont("helvetica", "bold");
  doc.text("Billing Period : ", leftX, curY);
  const bpPrefixW = doc.getTextWidth("Billing Period : ");
  doc.setFont("helvetica", "normal");
  doc.text(billingRangeText, leftX + bpPrefixW, curY);

  // Right Column: Invoice Number & Date
  doc.setFont("helvetica", "bold");
  doc.text("Invoice no.: ", rightX, metaStartY);
  const invNoPrefixW = doc.getTextWidth("Invoice no.: ");
  doc.setFont("helvetica", "normal");
  doc.text(invoiceNo, rightX + invNoPrefixW, metaStartY);

  doc.setFont("helvetica", "bold");
  doc.text("Invoice Date: ", rightX, metaStartY + 5);
  const invDatePrefixW = doc.getTextWidth("Invoice Date: ");
  doc.setFont("helvetica", "normal");
  doc.text(printDate, rightX + invDatePrefixW, metaStartY + 5);

  curY += 7;

  // 3. Table Columns & Data Preparation
  const tableColumn = [
    "S.No",
    "LR Number",
    "Booking Date",
    "Consignor",
    "Consignee",
    "Packages",
    "Amount"
  ];
  let totalAmount = 0;
  let totalPackages = 0;

  const sortedParcels = [...parcelsList].sort((a, b) => {
    const d1 = a.isoDate ? new Date(a.isoDate) : 0;
    const d2 = b.isoDate ? new Date(b.isoDate) : 0;
    if (d1 - d2 !== 0) return d1 - d2;
    return (a.id || "").localeCompare(b.id || "");
  });

  const tableRows = sortedParcels.map((p, index) => {
    const price = Number(p.price) || 0;
    const qty = Number(p.count) || 1;
    totalAmount += price;
    totalPackages += qty;

    const pkgType = sanitizePdfText(p.type) || "Box";
    const packagesDisplay = `${qty} ${pkgType}`;

    return [
      index + 1,
      sanitizePdfText(p.id),
      getDisplayBookingDate(p),
      cleanParty(p.sName),
      cleanParty(p.rName),
      packagesDisplay,
      formatAmount(price)
    ];
  });

  // GST Calculation (if applied)
  const gstRate = Number(gstPercent) || 0;
  const gstAmount = Math.round((totalAmount * gstRate) / 100);
  const grandTotal = totalAmount + gstAmount;

  if (gstRate > 0) {
    tableRows.push(["Sub-Total", "", "", "", "", totalPackages.toString(), formatAmount(totalAmount)]);
    tableRows.push([`Add GST (${gstRate}%)`, "", "", "", "", "", formatAmount(gstAmount)]);
    tableRows.push(["Grand Total", "", "", "", "", totalPackages.toString(), formatAmount(grandTotal)]);
  } else {
    tableRows.push(["Total", "", "", "", "", totalPackages.toString(), formatAmount(totalAmount)]);
  }

  // Draw Table with pure clean minimal grid
  autoTable(doc, {
    startY: curY,
    margin: { left: margin, right: margin, top: 14, bottom: 15 },
    head: [tableColumn],
    body: tableRows,
    showHead: "everyPage",
    theme: "grid",
    styles: {
      cellPadding: { top: 1.5, bottom: 1.5, left: 1.5, right: 1.5 },
      fontSize: 7.5,
      lineColor: [210, 210, 210],
      lineWidth: 0.12,
      textColor: [0, 0, 0]
    },
    headStyles: {
      fillColor: [245, 245, 245],
      textColor: [0, 0, 0],
      fontStyle: "bold",
      fontSize: 8,
      halign: "center",
      cellPadding: { top: 2, bottom: 2, left: 1.5, right: 1.5 },
      lineWidth: 0.15,
      lineColor: [180, 180, 180]
    },
    alternateRowStyles: {
      fillColor: [255, 255, 255]
    },
    columnStyles: {
      0: { halign: "center", cellWidth: 10 },
      1: { halign: "center", fontStyle: "bold", cellWidth: 25 },
      2: { halign: "center", cellWidth: 23 },
      3: { halign: "left", cellWidth: 46 },
      4: { halign: "left", cellWidth: 46 },
      5: { halign: "center", cellWidth: 20 },
      6: { halign: "right", fontStyle: "bold", cellWidth: 20 }
    },
    willDrawCell: function (data) {
      if (data.row.index >= sortedParcels.length) {
        data.cell.styles.fontStyle = "bold";
        data.cell.styles.fillColor = [245, 245, 245];
        data.cell.styles.textColor = [0, 0, 0];
      }
    }
  });

  let finalY = (doc.lastAutoTable?.finalY || curY) + 6;
  const footerHeight = 44;

  // Add new page only if remaining space is insufficient for the footer
  if (finalY + footerHeight > pageHeight - 12) {
    doc.addPage();
    finalY = 16;
  }

  // 4. Net Payable Amount in Words
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.setTextColor(0, 0, 0);
  const wordsText = grandTotal === 0 ? "ZERO ONLY" : numberToWords(grandTotal) || "ZERO ONLY";
  doc.text(`Net Payable Amount : RUPEES ${wordsText}`, margin, finalY);

  // 5. Print DateTime
  finalY += 6.5;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.5);
  doc.setTextColor(0, 0, 0);
  doc.text(`Print DateTime : ${new Date().toLocaleString("en-IN")}`, margin, finalY);

  // 6. Remark
  finalY += 5;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.5);
  doc.text("Remark : ", margin, finalY);
  const rmkPrefixW = doc.getTextWidth("Remark : ");
  doc.setFont("helvetica", "normal");
  doc.text(
    "Respected and Dear Valued Customer, Kindly ensure to make the payment earliest.",
    margin + rmkPrefixW,
    finalY
  );

  // 7. Bank Details (Plain Clean Text, No Boxes)
  finalY += 7.5;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.setTextColor(0, 0, 0);
  doc.text("Bank Details for Payment:", margin, finalY);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.5);
  doc.text("Bank Name : Tamilnad Mercantile Bank (TMB)", margin, finalY + 4.5);
  doc.text("A/C Name  : MECHERI PARCEL SERVICE", margin, finalY + 9);
  doc.text("A/C No    : 287150050800853", margin, finalY + 13.5);
  doc.text("IFSC Code : TMBL0000287", margin, finalY + 18);

  window.open(doc.output("bloburl"), "_blank");
}

export function generateListPDF(title, branch, parcelsList) {
  const doc = new jsPDF();
  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.text(`MPS - ${sanitizePdfText(title)}`, 105, 15, { align: "center" });
  doc.setFontSize(10);
  doc.setFont("helvetica", "normal");
  doc.text(
    `Branch: ${sanitizePdfText(branch)} | Print Date: ${new Date().toLocaleString("en-IN")}`,
    105,
    22,
    { align: "center" }
  );

  const tableColumn = ["S.No", "LR Number", "Date", "Route", "Customer (Sender -> Receiver)", "Cargo", "Amount"];
  const tableRows = [];
  let totalQty = 0,
    totalAmt = 0;

  parcelsList.forEach((p, index) => {
    tableRows.push([
      index + 1,
      sanitizePdfText(p.id),
      sanitizePdfText(p.date),
      `${sanitizePdfText(p.from)} -> ${sanitizePdfText(p.to)}`,
      `${sanitizePdfText(p.sName)} -> ${sanitizePdfText(p.rName)}`,
      `${p.count} ${sanitizePdfText(p.type)}`,
      `Rs.${p.price} (${sanitizePdfText(p.payment)})`
    ]);
    totalQty += Number(p.count) || 0;
    totalAmt += Number(p.price) || 0;
  });

  tableRows.push(["TOTAL", "", "", "", "", `${totalQty} Items`, `Rs.${totalAmt}`]);

  autoTable(doc, {
    startY: 28,
    head: [tableColumn],
    body: tableRows,
    theme: "grid",
    headStyles: {
      fillColor: [79, 70, 229],
      textColor: [255, 255, 255],
      fontStyle: "bold",
      fontSize: 8,
      halign: "center"
    },
    bodyStyles: { fontSize: 7, textColor: [0, 0, 0] },
    columnStyles: {
      0: { halign: "center" },
      2: { halign: "center" },
      5: { halign: "center" },
      6: { halign: "right", fontStyle: "bold" }
    },
    willDrawCell: function (data) {
      if (data.row.index === tableRows.length - 1) {
        data.cell.styles.fontStyle = "bold";
        data.cell.styles.fillColor = [224, 231, 255];
      }
    }
  });
  window.open(doc.output("bloburl"), "_blank");
}

export function exportToCSV(title, parcelsList) {
  if (parcelsList.length === 0) return alert("No data to export!");
  const headers = [
    "LR No",
    "Date",
    "Sender",
    "Receiver",
    "Origin",
    "Destination",
    "Payment Mode",
    "Amount",
    "Status",
    "Booked By"
  ];
    const rows = filtered.map(p => {
    const totalVal = Number(p.price) || 0;
    const taxRate = 5;
    const taxableVal = +(totalVal / 1.05).toFixed(2);
    const rGst = p.rGst && p.rGst.trim().length >= 10 ? p.rGst.trim().toUpperCase() : "URP";
    const sGst = p.sGst && p.sGst.trim().length >= 10 ? p.sGst.trim().toUpperCase() : "URP";

    return [
      `"${rGst}"`,
      `"${(p.rName || "").replace(/"/g, '""')}"`,
      `"${p.id}"`,
      `"${p.date || ""}"`,
      totalVal,
      `"33-Tamil Nadu"`,
      `"N"`,
      `""`,
      `"Regular"`,
      `""`,
      taxRate,
      taxableVal,
      0,
      `"${sGst}"`,
      `"${(p.sName || "").replace(/"/g, '""')}"`,
      `"${p.payment}"`
    ].join(",");
  });

  const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows].join("\n");
  const encodedUri = encodeURI(csvContent);
  const link = document.createElement("a");
  link.setAttribute("href", encodedUri);
  link.setAttribute("download", `GSTR1_Report_${fromDate || "Start"}_to_${toDate || "End"}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  return true;
}
