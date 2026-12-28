import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  BUDGET_CATEGORY_LABELS,
  type BudgetCategory,
  type Expense,
  type SavedHotel,
  type SavedPlace,
  type Trip,
  type TripItinerary,
  type TripMember,
  type TripPoll,
} from '../types';
import {
  calculateBudgetSummary,
  calculateContributionSummary,
  calculateMemberBalances,
  calculateSettlements,
} from './calculations';
import type { WorkspaceContext } from '../services/workspaceAssistant';

export interface TripReportData {
  trip: Trip;
  members: TripMember[];
  budgetCategories: BudgetCategory[];
  expenses: Expense[];
  itinerary: TripItinerary | null;
  savedPlaces: SavedPlace[];
  savedHotels: SavedHotel[];
  polls: TripPoll[];
  workspaceContext?: WorkspaceContext;
}

const TEAL_PRIMARY: [number, number, number] = [15, 92, 92]; // #0F5C5C
const AMBER_ACCENT: [number, number, number] = [217, 119, 6]; // #D97706
const SLATE_DARK: [number, number, number] = [15, 23, 42];
const SLATE_MUTED: [number, number, number] = [100, 116, 139];
const SAND_BG: [number, number, number] = [248, 247, 243];

function formatPdfCurrency(amount: number, currency = 'INR'): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  const formatted = safe.toLocaleString('en-IN', {
    minimumFractionDigits: safe % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  });
  return `${currency} ${formatted}`;
}

function sanitizeFilename(title: string): string {
  const cleaned = title
    .trim()
    .replace(/[^a-zA-Z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
  return cleaned || 'Trip';
}

function getLastTableY(doc: jsPDF, fallbackY: number): number {
  const tableDoc = doc as jsPDF & { lastAutoTable?: { finalY?: number } };
  return tableDoc.lastAutoTable?.finalY ?? fallbackY;
}

function ensureSpace(doc: jsPDF, currentY: number, neededHeight: number): number {
  const pageHeight = doc.internal.pageSize.getHeight();
  if (currentY + neededHeight > pageHeight - 20) {
    doc.addPage();
    return 18;
  }
  return currentY;
}

function drawSectionHeading(doc: jsPDF, title: string, y: number): number {
  const safeY = ensureSpace(doc, y, 16);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(...TEAL_PRIMARY);
  doc.text(title, 14, safeY);

  doc.setDrawColor(226, 223, 215);
  doc.setLineWidth(0.4);
  doc.line(14, safeY + 2, doc.internal.pageSize.getWidth() - 14, safeY + 2);
  return safeY + 7;
}

export function generateTripReportPDF(data: TripReportData): string {
  const {
    trip,
    members,
    budgetCategories,
    expenses,
    itinerary,
    savedPlaces,
    savedHotels,
    polls,
    workspaceContext,
  } = data;

  const currency = trip.currency || 'INR';
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();

  const budgetSummary = calculateBudgetSummary(trip.totalBudget, budgetCategories, expenses);
  const contributionSummary = calculateContributionSummary(members, trip.totalBudget);
  const balances = calculateMemberBalances(members, expenses);
  const settlements = calculateSettlements(balances);

  /* ------------------------------------------------------------------------ */
  /* 1. Branded Header Banner                                                 */
  /* ------------------------------------------------------------------------ */
  doc.setFillColor(...TEAL_PRIMARY);
  doc.rect(0, 0, pageWidth, 38, 'F');

  // Accent strip
  doc.setFillColor(...AMBER_ACCENT);
  doc.rect(0, 38, pageWidth, 1.5, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text('WEEKORA — WEEKEND TRIP REPORT', 14, 11);

  doc.setFontSize(19);
  doc.text(trip.title, 14, 21);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(220, 242, 240);
  doc.text(
    `Route: ${trip.startingPoint} -> ${trip.destination}   |   Dates: ${trip.startDate} to ${trip.endDate}`,
    14,
    29
  );
  doc.text(
    `Status: ${trip.status.toUpperCase()}   |   Members: ${members.length}   |   Generated: ${new Date().toLocaleString()}`,
    14,
    34.5
  );

  let y = 47;

  /* ------------------------------------------------------------------------ */
  /* 2. Executive Financial Summary                                           */
  /* ------------------------------------------------------------------------ */
  y = drawSectionHeading(doc, '1. Executive Financial Summary', y);

  const boxWidth = (pageWidth - 28 - 9) / 4;
  const kpis = [
    {
      label: 'Total Budget',
      value: formatPdfCurrency(budgetSummary.totalBudget, currency),
      sub: `Allocated: ${formatPdfCurrency(budgetSummary.allocatedTotal, currency)}`,
    },
    {
      label: 'Total Spent',
      value: formatPdfCurrency(budgetSummary.spentTotal, currency),
      sub: `${Math.round(budgetSummary.percentUsed)}% of budget used`,
    },
    {
      label: budgetSummary.remaining < 0 ? 'Over Budget' : 'Remaining Budget',
      value: formatPdfCurrency(Math.abs(budgetSummary.remaining), currency),
      sub: budgetSummary.remaining < 0 ? 'Exceeded planned total' : 'Within planned budget',
    },
    {
      label: 'Contributions Paid',
      value: formatPdfCurrency(contributionSummary.totalPaid, currency),
      sub: `of ${formatPdfCurrency(contributionSummary.totalPledged, currency)} pledged`,
    },
  ];

  kpis.forEach((kpi, index) => {
    const x = 14 + index * (boxWidth + 3);
    doc.setFillColor(...SAND_BG);
    doc.setDrawColor(231, 229, 224);
    doc.roundedRect(x, y, boxWidth, 20, 2, 2, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(...SLATE_MUTED);
    doc.text(kpi.label.toUpperCase(), x + 3, y + 5.5);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(...SLATE_DARK);
    doc.text(kpi.value, x + 3, y + 12);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(...SLATE_MUTED);
    doc.text(kpi.sub, x + 3, y + 17);
  });

  y += 27;

  /* ------------------------------------------------------------------------ */
  /* Onboarding Preferences & Journey Mode (when available)                   */
  /* ------------------------------------------------------------------------ */
  if (workspaceContext && workspaceContext.journeyType !== 'standard') {
    y = drawSectionHeading(doc, 'Onboarding Preferences & Journey Mode', y);

    const journeyLabel =
      workspaceContext.journeyType === 'unplanned'
        ? 'Unplanned AI Discovery Journey'
        : 'Planned Trip Journey';
    const routeText = `${workspaceContext.startingLocation} -> ${workspaceContext.destinations.join(' -> ')}`;
    const travelersText = `${workspaceContext.groupType || 'Group'} (${workspaceContext.adults ?? workspaceContext.travelersCount} Adults${
      (workspaceContext.children ?? 0) > 0 ? `, ${workspaceContext.children} Children` : ''
    })`;

    const prefRows: string[][] = [
      ['Journey Mode', journeyLabel],
      ['Route', routeText],
      ['Travelers Breakdown', travelersText],
      ['Budget Per Person', formatPdfCurrency(workspaceContext.budgetPerPerson, currency)],
    ];

    if (workspaceContext.unplannedOnboarding) {
      if (workspaceContext.unplannedOnboarding.travelMethods.length > 0) {
        prefRows.push([
          'Preferred Transport',
          workspaceContext.unplannedOnboarding.travelMethods.join(', '),
        ]);
      }
      if (workspaceContext.unplannedOnboarding.interests.length > 0) {
        prefRows.push([
          'Travel Interests',
          workspaceContext.unplannedOnboarding.interests.join(', '),
        ]);
      }
      prefRows.push([
        'Budget Tier',
        workspaceContext.unplannedOnboarding.budgetTier.toUpperCase(),
      ]);
    }

    autoTable(doc, {
      startY: y,
      margin: { left: 14, right: 14 },
      head: [['Onboarding Preference', 'Selected Details']],
      body: prefRows,
      theme: 'grid',
      headStyles: { fillColor: TEAL_PRIMARY, textColor: 255, fontSize: 8.5 },
      bodyStyles: { fontSize: 8.5, textColor: SLATE_DARK },
      columnStyles: { 0: { cellWidth: 48, fontStyle: 'bold' } },
    });

    y = getLastTableY(doc, y + 25) + 10;
  }

  /* ------------------------------------------------------------------------ */
  /* 3. Category Budget vs Actual                                             */
  /* ------------------------------------------------------------------------ */
  y = drawSectionHeading(doc, '2. Category Budget vs Actual Spending', y);

  autoTable(doc, {
    startY: y,
    margin: { left: 14, right: 14 },
    head: [['Category', 'Planned Budget', 'Actual Spent', 'Variance', '% Used']],
    body: budgetSummary.byCategory.map((row) => [
      BUDGET_CATEGORY_LABELS[row.category],
      formatPdfCurrency(row.allocated, currency),
      formatPdfCurrency(row.spent, currency),
      `${row.variance < 0 ? '-' : '+'}${formatPdfCurrency(Math.abs(row.variance), currency)}`,
      `${Math.round(row.percentUsed)}%`,
    ]),
    foot: [
      [
        'Total',
        formatPdfCurrency(budgetSummary.allocatedTotal, currency),
        formatPdfCurrency(budgetSummary.spentTotal, currency),
        `${budgetSummary.allocatedTotal - budgetSummary.spentTotal < 0 ? '-' : '+'}${formatPdfCurrency(
          Math.abs(budgetSummary.allocatedTotal - budgetSummary.spentTotal),
          currency
        )}`,
        `${Math.round(budgetSummary.percentUsed)}%`,
      ],
    ],
    theme: 'grid',
    headStyles: { fillColor: TEAL_PRIMARY, textColor: 255, fontSize: 8.5 },
    footStyles: { fillColor: [241, 239, 233], textColor: SLATE_DARK, fontStyle: 'bold', fontSize: 8.5 },
    bodyStyles: { fontSize: 8.5, textColor: SLATE_DARK },
    columnStyles: {
      1: { halign: 'right' },
      2: { halign: 'right' },
      3: { halign: 'right' },
      4: { halign: 'right' },
    },
  });

  y = getLastTableY(doc, y + 30) + 10;

  /* ------------------------------------------------------------------------ */
  /* 4. Member Contributions & Expense Balances                               */
  /* ------------------------------------------------------------------------ */
  y = drawSectionHeading(doc, '3. Member Contributions & Expense Balances', y);

  const balanceByMember = new Map(balances.map((b) => [b.memberId, b]));

  autoTable(doc, {
    startY: y,
    margin: { left: 14, right: 14 },
    head: [
      [
        'Member',
        'Role',
        'Pledged',
        'Contrib Paid',
        'Exp. Paid',
        'Exp. Share',
        'Net Balance',
      ],
    ],
    body: members.map((m) => {
      const bal = balanceByMember.get(m.id);
      const net = bal?.netBalance ?? 0;
      const netLabel =
        net > 0.005
          ? `+${formatPdfCurrency(net, currency)} (Gets back)`
          : net < -0.005
            ? `-${formatPdfCurrency(Math.abs(net), currency)} (Owes)`
            : 'Settled';
      return [
        m.name,
        m.role === 'organizer' ? 'Organizer' : 'Member',
        formatPdfCurrency(m.pledgedAmount, currency),
        formatPdfCurrency(m.paidAmount, currency),
        formatPdfCurrency(bal?.totalPaid ?? 0, currency),
        formatPdfCurrency(bal?.totalShare ?? 0, currency),
        netLabel,
      ];
    }),
    theme: 'striped',
    headStyles: { fillColor: TEAL_PRIMARY, textColor: 255, fontSize: 8 },
    bodyStyles: { fontSize: 8, textColor: SLATE_DARK },
    columnStyles: {
      2: { halign: 'right' },
      3: { halign: 'right' },
      4: { halign: 'right' },
      5: { halign: 'right' },
      6: { halign: 'right' },
    },
  });

  y = getLastTableY(doc, y + 25) + 8;

  /* Recommended Settlements */
  y = ensureSpace(doc, y, 24);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(...SLATE_DARK);
  doc.text('Recommended Settlements', 14, y);
  y += 4;

  if (settlements.length === 0) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(...SLATE_MUTED);
    doc.text('All member balances are settled. No transfers required.', 14, y + 4);
    y += 12;
  } else {
    autoTable(doc, {
      startY: y,
      margin: { left: 14, right: 14 },
      head: [['From (Debtor)', 'To (Creditor)', 'Transfer Amount']],
      body: settlements.map((s) => [
        s.fromName,
        s.toName,
        formatPdfCurrency(s.amount, currency),
      ]),
      theme: 'grid',
      headStyles: { fillColor: AMBER_ACCENT, textColor: 255, fontSize: 8.5 },
      bodyStyles: { fontSize: 8.5, textColor: SLATE_DARK },
      columnStyles: { 2: { halign: 'right', fontStyle: 'bold' } },
    });
    y = getLastTableY(doc, y + 20) + 10;
  }

  /* ------------------------------------------------------------------------ */
  /* 5. Expense Ledger                                                        */
  /* ------------------------------------------------------------------------ */
  y = drawSectionHeading(doc, '4. Expense Ledger', y);

  if (expenses.length === 0) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(...SLATE_MUTED);
    doc.text('No expenses recorded for this trip.', 14, y + 3);
    y += 11;
  } else {
    const sortedExpenses = [...expenses].sort((a, b) => a.date.localeCompare(b.date));
    autoTable(doc, {
      startY: y,
      margin: { left: 14, right: 14 },
      head: [['Date', 'Description', 'Category', 'Paid By', 'Method', 'Split', 'Amount']],
      body: sortedExpenses.map((e) => [
        e.date,
        e.paymentReference ? `${e.description} (Ref: ${e.paymentReference})` : e.description,
        BUDGET_CATEGORY_LABELS[e.category],
        e.paidByName,
        e.paymentMethod,
        `${e.splitType} (${e.splits.length})`,
        formatPdfCurrency(e.amount, currency),
      ]),
      theme: 'striped',
      headStyles: { fillColor: TEAL_PRIMARY, textColor: 255, fontSize: 8 },
      bodyStyles: { fontSize: 8, textColor: SLATE_DARK },
      columnStyles: { 6: { halign: 'right', fontStyle: 'bold' } },
    });
    y = getLastTableY(doc, y + 30) + 10;
  }

  /* ------------------------------------------------------------------------ */
  /* 6. Itinerary Day-by-Day Summary                                          */
  /* ------------------------------------------------------------------------ */
  if (itinerary && itinerary.days.length > 0) {
    y = drawSectionHeading(
      doc,
      `5. Trip Itinerary (${itinerary.status === 'confirmed' ? 'Confirmed' : 'Draft'})`,
      y
    );

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(...SLATE_MUTED);
    doc.text(
      `Pace: ${itinerary.preferences.pace.toUpperCase()}   |   Estimated Cost: ${formatPdfCurrency(
        itinerary.estimatedTotalCost,
        currency
      )}`,
      14,
      y
    );
    y += 4;

    const itineraryRows: string[][] = [];
    for (const day of itinerary.days) {
      if (day.activities.length === 0) {
        itineraryRows.push([
          `Day ${day.dayNumber} (${day.date})`,
          '-',
          day.theme,
          '-',
          '-',
        ]);
      } else {
        day.activities.forEach((act, idx) => {
          itineraryRows.push([
            idx === 0 ? `Day ${day.dayNumber} (${day.date})\n${day.theme}` : '',
            act.time,
            act.location ? `${act.title} — ${act.location}` : act.title,
            BUDGET_CATEGORY_LABELS[act.category],
            formatPdfCurrency(act.estimatedCost, currency),
          ]);
        });
      }
    }

    autoTable(doc, {
      startY: y,
      margin: { left: 14, right: 14 },
      head: [['Day / Theme', 'Time', 'Activity & Location', 'Category', 'Est. Cost']],
      body: itineraryRows,
      theme: 'grid',
      headStyles: { fillColor: TEAL_PRIMARY, textColor: 255, fontSize: 8 },
      bodyStyles: { fontSize: 8, textColor: SLATE_DARK },
      columnStyles: {
        0: { cellWidth: 36, fontStyle: 'bold' },
        1: { cellWidth: 20 },
        4: { halign: 'right', cellWidth: 24 },
      },
    });

    y = getLastTableY(doc, y + 30) + 10;
  }

  /* ------------------------------------------------------------------------ */
  /* 7. Shortlisted Hotels & Places                                           */
  /* ------------------------------------------------------------------------ */
  if (savedHotels.length > 0 || savedPlaces.length > 0) {
    y = drawSectionHeading(doc, '6. Shortlisted Hotels & Places', y);

    if (savedHotels.length > 0) {
      autoTable(doc, {
        startY: y,
        margin: { left: 14, right: 14 },
        head: [['Hotel Name', 'Address', 'Price / Night', 'Rating', 'Availability']],
        body: savedHotels.map((h) => [
          h.name,
          h.address,
          formatPdfCurrency(h.pricePerNight, h.currency || currency),
          h.rating ? `${h.rating.toFixed(1)} / 5` : '-',
          h.availability,
        ]),
        theme: 'striped',
        headStyles: { fillColor: TEAL_PRIMARY, textColor: 255, fontSize: 8 },
        bodyStyles: { fontSize: 8, textColor: SLATE_DARK },
        columnStyles: { 2: { halign: 'right' } },
      });
      y = getLastTableY(doc, y + 20) + 8;
    }

    if (savedPlaces.length > 0) {
      autoTable(doc, {
        startY: y,
        margin: { left: 14, right: 14 },
        head: [['Place Name', 'Category', 'Address', 'Rating', 'Distance']],
        body: savedPlaces.map((p) => [
          p.name,
          p.category,
          p.address,
          p.rating ? `${p.rating.toFixed(1)} / 5` : '-',
          p.distanceText ?? '-',
        ]),
        theme: 'striped',
        headStyles: { fillColor: TEAL_PRIMARY, textColor: 255, fontSize: 8 },
        bodyStyles: { fontSize: 8, textColor: SLATE_DARK },
      });
      y = getLastTableY(doc, y + 20) + 8;
    }
  }

  /* ------------------------------------------------------------------------ */
  /* 8. Group Polls Summary                                                   */
  /* ------------------------------------------------------------------------ */
  if (polls.length > 0) {
    y = drawSectionHeading(doc, '7. Group Poll Decisions', y);

    autoTable(doc, {
      startY: y,
      margin: { left: 14, right: 14 },
      head: [['Poll Question', 'Category', 'Status', 'Leading Option', 'Total Votes']],
      body: polls.map((poll) => {
        const totalVotes = poll.options.reduce((s, o) => s + o.votes.length, 0);
        const sorted = [...poll.options].sort((a, b) => b.votes.length - a.votes.length);
        const leader =
          sorted[0] && sorted[0].votes.length > 0
            ? `${sorted[0].label} (${sorted[0].votes.length})`
            : 'No votes yet';
        return [
          poll.title,
          poll.category,
          poll.status.toUpperCase(),
          leader,
          String(totalVotes),
        ];
      }),
      theme: 'grid',
      headStyles: { fillColor: TEAL_PRIMARY, textColor: 255, fontSize: 8 },
      bodyStyles: { fontSize: 8, textColor: SLATE_DARK },
      columnStyles: { 4: { halign: 'right' } },
    });
  }

  /* ------------------------------------------------------------------------ */
  /* Footer with Page Numbers                                                 */
  /* ------------------------------------------------------------------------ */
  const pageCount = doc.getNumberOfPages();
  const pageHeight = doc.internal.pageSize.getHeight();

  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setDrawColor(226, 223, 215);
    doc.setLineWidth(0.3);
    doc.line(14, pageHeight - 13, pageWidth - 14, pageHeight - 13);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(...SLATE_MUTED);
    doc.text('Generated by Weekora — Weekend Planner', 14, pageHeight - 8);
    doc.text(`Page ${i} of ${pageCount}`, pageWidth - 14, pageHeight - 8, {
      align: 'right',
    });
  }

  const filename = `Weekora_${sanitizeFilename(trip.title)}_Report.pdf`;
  doc.save(filename);
  return filename;
}
