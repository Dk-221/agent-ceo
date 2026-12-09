import { jsPDF } from 'jspdf';
import { PlanResponse } from '../types/event';
import { formatINRPrecise } from './format';

/** Replace Unicode symbols unsupported by jsPDF's built-in Helvetica WinAnsi font. */
function pdfSafe(text: string): string {
  return text
    .replace(/₹/g, 'INR ')
    .replace(/[—–]/g, '-')
    .replace(/→/g, '->')
    .replace(/[•·]/g, '-')
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/[^\x20-\x7E\n]/g, '');
}

export function formatPlanAsText(data: PlanResponse): string {
  const lines: string[] = [];
  lines.push('====================================================');
  lines.push('AGENT CEO — EVENT EXECUTION PLAN');
  lines.push(`Mode: ${data.mode_label}`);
  lines.push(`Approval Status: ${data.approval_status}`);
  lines.push('====================================================\n');

  lines.push(`Event Name: ${data.event_input.event_name}`);
  lines.push(`Type: ${data.event_input.event_type}`);
  lines.push(
    `Date & Start: ${data.event_input.event_date} at ${data.event_input.event_start_time} (${data.event_input.event_duration_hours} hrs)`
  );
  lines.push(`Guests: ${data.event_input.guest_count}`);
  lines.push(`Location: ${data.event_input.event_location || 'TBD'}`);
  lines.push(`Total Budget: ${formatINRPrecise(data.budget_summary.total_budget_inr)}`);
  lines.push(
    `Total Allocated: ${formatINRPrecise(data.budget_summary.total_allocated_inr)} (${data.budget_summary.utilization_percentage}%)`
  );
  lines.push(
    `Contingency Reserve: ${formatINRPrecise(data.budget_summary.contingency_inr)} (${data.budget_summary.contingency_percentage}%)\n`
  );

  lines.push('--- SCHEDULE ---');
  data.plan.schedule.forEach((s, i) => {
    lines.push(`${i + 1}. [${s.start_time} - ${s.end_time}] (${s.duration_minutes}m) ${s.activity_name}`);
    lines.push(`   ${s.description}`);
    if (s.required_resources.length) {
      lines.push(`   Resources: ${s.required_resources.join(', ')}`);
    }
  });
  lines.push('');

  lines.push('--- BUDGET ALLOCATION ---');
  data.plan.budget_allocation.forEach((b) => {
    lines.push(`- ${b.category}: ${formatINRPrecise(b.allocated_amount_inr)} (${b.percentage}%) — ${b.explanation}`);
  });
  lines.push('');

  lines.push('--- TASK CHECKLIST ---');
  (['Before Event', 'During Event', 'After Event'] as const).forEach((phase) => {
    lines.push(`\n[${phase}]`);
    data.plan.checklist
      .filter((t) => t.phase === phase)
      .forEach((t) => {
        const mark = t.status === 'Completed' ? '[x]' : '[ ]';
        lines.push(`${mark} (${t.priority}) ${t.task_name} — Due: ${t.deadline}`);
        lines.push(`    ${t.description}`);
      });
  });
  lines.push('');

  lines.push('--- AGENT AUDIT SUMMARY ---');
  lines.push(`Review Cycles: ${data.audit_summary.review_cycle_count} / ${data.max_cycles}`);
  lines.push(`Issues Identified: ${data.audit_summary.total_issues_identified}`);
  lines.push(`Issues Corrected: ${data.audit_summary.issues_corrected}`);
  lines.push(`Final Decision: ${data.audit_summary.final_validation_decision}`);
  if (data.unresolved_issues.length > 0) {
    lines.push('\nUnresolved Issues (Requires Human Review):');
    data.unresolved_issues.forEach((iss) => {
      lines.push(`- [${iss.severity}] ${iss.title}: ${iss.explanation}`);
    });
  }

  return lines.join('\n');
}

export async function copyPlanToClipboard(data: PlanResponse): Promise<boolean> {
  const text = formatPlanAsText(data);
  if (navigator.clipboard && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // fall through to textarea fallback
    }
  }
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.setAttribute('readonly', '');
  ta.style.position = 'fixed';
  ta.style.left = '-9999px';
  document.body.appendChild(ta);
  ta.select();
  let ok = false;
  try {
    ok = document.execCommand('copy');
  } catch {
    ok = false;
  }
  document.body.removeChild(ta);
  return ok;
}

export function downloadPlanPdf(data: PlanResponse): void {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 42;
  const maxWidth = pageWidth - margin * 2;
  let y = 48;

  const ensureSpace = (needed = 24) => {
    if (y + needed > pageHeight - 44) {
      doc.addPage();
      y = 48;
    }
  };

  const writeWrapped = (
    text: string,
    fontSize = 10,
    bold = false,
    color: [number, number, number] = [30, 41, 59]
  ) => {
    doc.setFont('helvetica', bold ? 'bold' : 'normal');
    doc.setFontSize(fontSize);
    doc.setTextColor(color[0], color[1], color[2]);
    const lines = doc.splitTextToSize(pdfSafe(text), maxWidth);
    for (const line of lines) {
      ensureSpace(fontSize + 5);
      doc.text(line, margin, y);
      y += fontSize + 4;
    }
  };

  const sectionHeader = (title: string) => {
    ensureSpace(34);
    y += 8;
    doc.setDrawColor(99, 102, 241);
    doc.setLineWidth(1);
    doc.line(margin, y, pageWidth - margin, y);
    y += 16;
    writeWrapped(title, 13, true, [30, 27, 75]);
    y += 2;
  };

  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, pageWidth, 84, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.setTextColor(255, 255, 255);
  doc.text('AGENT CEO - Event Execution Plan', margin, 36);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(199, 210, 254);
  doc.text(pdfSafe(`${data.mode_label}  |  Decision: ${data.approval_status}`), margin, 56);
  doc.text(
    pdfSafe(`Plan ID: ${data.plan_id}  |  Generated: ${new Date(data.created_at).toLocaleString()}`),
    margin,
    71
  );
  y = 106;

  sectionHeader('1. Event Overview');
  writeWrapped(`Event: ${data.event_input.event_name} (${data.event_input.event_type})`, 10.5, true);
  writeWrapped(
    `Date & Time: ${data.event_input.event_date} at ${data.event_input.event_start_time} (${data.event_input.event_duration_hours} hours)`
  );
  writeWrapped(
    `Guests: ${data.event_input.guest_count}   |   Location: ${data.event_input.event_location || 'Primary Venue'}`
  );
  writeWrapped(
    `Budget: INR ${data.budget_summary.total_budget_inr.toLocaleString('en-IN')}   |   Allocated: INR ${data.budget_summary.total_allocated_inr.toLocaleString('en-IN')} (${data.budget_summary.utilization_percentage}%)   |   Remaining: INR ${data.budget_summary.remaining_inr.toLocaleString('en-IN')}`
  );

  sectionHeader('2. Chronological Schedule');
  data.plan.schedule.forEach((s) => {
    writeWrapped(`${s.start_time} - ${s.end_time} (${s.duration_minutes}m)  |  ${s.activity_name}`, 10.5, true);
    writeWrapped(`${s.description} [Resources: ${s.required_resources.join(', ')}]`, 9.5, false, [71, 85, 105]);
    y += 3;
  });

  sectionHeader('3. Budget Allocation (INR)');
  data.plan.budget_allocation.forEach((b) => {
    writeWrapped(`${b.category}: INR ${b.allocated_amount_inr.toLocaleString('en-IN')} (${b.percentage}%)`, 10, true);
    writeWrapped(b.explanation, 9.5, false, [71, 85, 105]);
    y += 2;
  });

  sectionHeader('4. Phased Task Checklist');
  (['Before Event', 'During Event', 'After Event'] as const).forEach((phase) => {
    writeWrapped(phase.toUpperCase(), 10.5, true, [67, 56, 202]);
    data.plan.checklist
      .filter((t) => t.phase === phase)
      .forEach((t) => {
        const box = t.status === 'Completed' ? '[DONE]' : '[TODO]';
        writeWrapped(`${box} (${t.priority}) ${t.task_name} - Due: ${t.deadline}`, 9.5, false);
      });
    y += 4;
  });

  sectionHeader('5. Multi-Agent Audit Trail');
  writeWrapped(
    `Cycles Completed: ${data.audit_summary.review_cycle_count}/${data.max_cycles}  |  Issues Identified: ${data.audit_summary.total_issues_identified}  |  Corrected: ${data.audit_summary.issues_corrected}  |  Final Decision: ${data.audit_summary.final_validation_decision}`,
    10,
    true
  );
  writeWrapped(data.final_feedback.summary_explanation, 9.5);

  if (data.unresolved_issues.length > 0) {
    y += 4;
    writeWrapped('Unresolved Issues Requiring Human Review:', 10, true, [185, 28, 28]);
    data.unresolved_issues.forEach((u) => {
      writeWrapped(`- [${u.severity}] ${u.title}: ${u.explanation}`, 9.5, false, [153, 27, 27]);
    });
  }

  const safeName = data.event_input.event_name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  doc.save(`agent-ceo-${safeName || 'event-plan'}.pdf`);
}

function escapeIcsText(val: string): string {
  return val
    .replace(/\\/g, '\\\\')
    .replace(/\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;');
}

function formatIcsDateTime(baseDateStr: string, dayOffset: number, hhmm: string): string {
  const [y, m, d] = baseDateStr.split('-').map(Number);
  const [hh, mm] = hhmm.split(':').map(Number);
  const dt = new Date(y, m - 1, d + dayOffset, hh, mm, 0);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${dt.getFullYear()}${pad(dt.getMonth() + 1)}${pad(dt.getDate())}T${pad(dt.getHours())}${pad(dt.getMinutes())}00`;
}

export function generateScheduleIcs(data: PlanResponse): string {
  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Agent CEO//Multi-Agent Event Planner//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:${escapeIcsText(data.event_input.event_name)}`,
  ];

  const [evStartH, evStartM] = data.event_input.event_start_time.split(':').map(Number);
  const evStartMins = evStartH * 60 + evStartM;
  let dayOffset = 0;
  let prevStartMins: number | null = null;

  data.plan.schedule.forEach((item, idx) => {
    const [sh, sm] = item.start_time.split(':').map(Number);
    const [eh, em] = item.end_time.split(':').map(Number);
    const sMins = sh * 60 + sm;
    const eMins = eh * 60 + em;

    if (prevStartMins !== null && sMins + 360 < prevStartMins) {
      dayOffset += 1;
    } else if (prevStartMins === null && sMins + 360 < evStartMins) {
      dayOffset += 1;
    }
    prevStartMins = sMins;
    const endDayOffset = eMins <= sMins ? dayOffset + 1 : dayOffset;

    const dtStart = formatIcsDateTime(data.event_input.event_date, dayOffset, item.start_time);
    const dtEnd = formatIcsDateTime(data.event_input.event_date, endDayOffset, item.end_time);
    const descParts = [item.description];
    if (item.required_resources.length > 0) {
      descParts.push(`Resources: ${item.required_resources.join(', ')}`);
    }

    lines.push('BEGIN:VEVENT');
    lines.push(`UID:${data.plan_id}-slot-${idx + 1}@agent-ceo`);
    lines.push(`DTSTART:${dtStart}`);
    lines.push(`DTEND:${dtEnd}`);
    lines.push(`SUMMARY:${escapeIcsText(`${item.activity_name} — ${data.event_input.event_name}`)}`);
    lines.push(`DESCRIPTION:${escapeIcsText(descParts.join('\n'))}`);
    if (data.event_input.event_location) {
      lines.push(`LOCATION:${escapeIcsText(data.event_input.event_location)}`);
    }
    lines.push('END:VEVENT');
  });

  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
}

export function downloadScheduleIcs(data: PlanResponse): void {
  const icsContent = generateScheduleIcs(data);
  const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const safeName = data.event_input.event_name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  link.href = url;
  link.download = `agent-ceo-${safeName || 'schedule'}.ics`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
