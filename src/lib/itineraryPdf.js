function toPdfText(value) {
  return String(value ?? "")
    .replace(/₹/g, "Rs ")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^\x20-\x7e]/g, "");
}

function wrapText(value, width = 88) {
  const words = toPdfText(value).trim().split(/\s+/).filter(Boolean);
  const lines = [];
  let line = "";

  words.forEach((word) => {
    if (word.length > width) {
      if (line) lines.push(line);
      line = "";
      for (let index = 0; index < word.length; index += width) {
        lines.push(word.slice(index, index + width));
      }
      return;
    }

    if (line && `${line} ${word}`.length > width) {
      lines.push(line);
      line = word;
    } else {
      line = line ? `${line} ${word}` : word;
    }
  });

  if (line) lines.push(line);
  return lines;
}

function escapePdfString(value) {
  return value.replace(/([\\()])/g, "\\$1");
}

function formatCurrency(value) {
  const amount = Number(value);
  return Number.isFinite(amount)
    ? `Rs ${amount.toLocaleString("en-IN")}`
    : "Not provided";
}

function createItineraryLines(tripData, daysPlan) {
  const formData = tripData.formData || {};
  const summary = tripData.summary || {};
  const generatedPlan = tripData.generatedPlan || {};
  const lines = [
    "TRIPBUDDY - YOUR TRAVEL ITINERARY",
    `Destination: ${formData.destination || "Your destination"}`,
    `Duration: ${formData.noOfDays || daysPlan.length} days`,
    `Traveler: ${formData.traveler || "Not specified"}`,
    `Daily budget: ${formatCurrency(summary.dailyBudget)}`,
    `Estimated trip total: ${formatCurrency(
      generatedPlan.estimatedTotalBudget || summary.totalEstimatedBudget
    )}`,
  ];

  if (generatedPlan.summary) {
    lines.push("", "TRIP OVERVIEW", ...wrapText(generatedPlan.summary));
  }

  lines.push("", "DAY-BY-DAY PLAN");
  daysPlan.forEach((day, index) => {
    const dayNumber = day.day || index + 1;
    lines.push("", `DAY ${dayNumber}: ${day.title || "Explore"}`);
    if (day.whereToStay || generatedPlan.staySuggestion) {
      lines.push(...wrapText(`Stay: ${day.whereToStay || generatedPlan.staySuggestion}`));
    }
    if (day.whereToGo) lines.push(...wrapText(`Explore: ${day.whereToGo}`));
    if (day.famousPlaces?.length) {
      lines.push(...wrapText(`Highlights: ${day.famousPlaces.join(", ")}`));
    }
    if (day.hiddenPlaces?.length) {
      lines.push(...wrapText(`Local gems: ${day.hiddenPlaces.join(", ")}`));
    }
    (day.activities || []).forEach((activity) => {
      const title =
        typeof activity === "string"
          ? activity
          : activity?.title || activity?.name || "Explore spot";
      lines.push(...wrapText(`- ${title}`));
    });
    if (day.estimatedSpend) {
      lines.push(`Estimated day spend: ${formatCurrency(day.estimatedSpend)}`);
    }
  });

  if (generatedPlan.suggestedHotel?.name) {
    lines.push(
      "",
      "STAY SUGGESTION",
      ...wrapText(
        `${generatedPlan.suggestedHotel.name} - ${
          generatedPlan.suggestedHotel.address || "Check current details before booking"
        }`
      )
    );
  }

  lines.push("", "Have a wonderful trip! Plan lightly. Travel freely.");
  return lines.flatMap((line) => (line ? wrapText(line) : [""]));
}

export function createItineraryPdf(tripData, daysPlan) {
  const lines = createItineraryLines(tripData, daysPlan);
  const pageLines = [];
  for (let index = 0; index < lines.length; index += 48) {
    pageLines.push(lines.slice(index, index + 48));
  }

  const pageIds = pageLines.map((_, index) => 4 + index * 2);
  const objects = [];
  objects[1] = "<< /Type /Catalog /Pages 2 0 R >>";
  objects[2] = `<< /Type /Pages /Kids [${pageIds
    .map((id) => `${id} 0 R`)
    .join(" ")}] /Count ${pageIds.length} >>`;
  objects[3] = "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>";

  pageLines.forEach((page, pageIndex) => {
    const pageId = pageIds[pageIndex];
    const contentId = pageId + 1;
    const content = [
      ...page.map((line, lineIndex) => {
        const fontSize = lineIndex === 0 && pageIndex === 0 ? 16 : 10;
        const y = 750 - lineIndex * 14;
        return `BT /F1 ${fontSize} Tf 50 ${y} Td (${escapePdfString(line)}) Tj ET`;
      }),
      "",
    ].join("\n");

    objects[pageId] =
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] ` +
      `/Resources << /Font << /F1 3 0 R >> >> /Contents ${contentId} 0 R >>`;
    objects[contentId] =
      `<< /Length ${content.length} >>\nstream\n${content}endstream`;
  });

  let pdf = "%PDF-1.4\n";
  const offsets = [0];
  for (let id = 1; id < objects.length; id += 1) {
    offsets[id] = pdf.length;
    pdf += `${id} 0 obj\n${objects[id]}\nendobj\n`;
  }

  const xrefOffset = pdf.length;
  pdf += `xref\n0 ${objects.length}\n0000000000 65535 f \n`;
  for (let id = 1; id < objects.length; id += 1) {
    pdf += `${String(offsets[id]).padStart(10, "0")} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;
  return pdf;
}

export function downloadItineraryPdf(tripData, daysPlan) {
  const pdf = createItineraryPdf(tripData, daysPlan);
  const file = new Blob([pdf], { type: "application/pdf" });
  const url = URL.createObjectURL(file);
  const anchor = document.createElement("a");
  const destination = toPdfText(tripData.formData.destination)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  anchor.href = url;
  anchor.download = `${destination || "trip"}-itinerary.pdf`;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
