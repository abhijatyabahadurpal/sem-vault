// Public ICS feed: /functions/v1/ics-feed?branch=cse&semester=3
// Generates a live VCALENDAR from the `exams` table with a 1-day-before reminder.

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

function icsEscape(text: string): string {
  return text.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");
}

function toIcsDate(date: string, time?: string | null): string {
  // DTSTART/DTEND in floating local time (viewer's calendar handles timezone display)
  const t = (time ?? "09:00").replace(":", "") + "00";
  return date.replace(/-/g, "") + "T" + t;
}

function addDays(date: string, days: number): string {
  const d = new Date(date + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10).replace(/-/g, "");
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const url = new URL(req.url);
    const branch = url.searchParams.get("branch");
    const semester = url.searchParams.get("semester");

    if (!branch || !semester || !/^[a-z0-9-]{1,12}$/.test(branch) || !/^[1-8]$/.test(semester)) {
      return new Response(
        JSON.stringify({ error: "Missing or invalid branch/semester parameters" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

    // Public read of exams only; service_role bypasses RLS but we filter explicitly.
    let query = `${supabaseUrl}/rest/v1/exams?select=id,title,exam_type,branch_id,semester,subject,exam_date,start_time,end_time,venue,notes&branch_id=eq.${encodeURIComponent(branch)}&semester=eq.${encodeURIComponent(semester)}&exam_date=gte.${new Date().toISOString().slice(0, 10)}&order=exam_date.asc`;
    const res = await fetch(query, {
      headers: { apikey: serviceKey, Authorization: `Bearer ${serviceKey}` },
    });
    if (!res.ok) {
      return new Response(JSON.stringify({ error: "Feed unavailable" }), {
        status: 502,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const exams = (await res.json()) as {
      id: string; title: string; exam_type: string; subject: string | null;
      exam_date: string; start_time: string | null; end_time: string | null;
      venue: string | null; notes: string | null;
    }[];

    const lines: string[] = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//SemVault//Exam Calendar//EN",
      "CALSCALE:GREGORIAN",
      "METHOD:PUBLISH",
      `X-WR-CALNAME:SemVault Exams — ${branch.toUpperCase()} Sem ${semester}`,
      "X-WR-TIMEZONE:Asia/Kolkata",
    ];

    for (const exam of exams) {
      const dtEnd = toIcsDate(exam.exam_date, exam.end_time ?? exam.start_time ?? "12:00");
      lines.push(
        "BEGIN:VEVENT",
        `UID:${exam.id}@semvault`,
        `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, "").slice(0, 15)}Z`,
        `DTSTART:${toIcsDate(exam.exam_date, exam.start_time)}`,
        `DTEND:${dtEnd}`,
        `SUMMARY:${icsEscape(exam.title)}`,
        `LOCATION:${icsEscape(exam.venue ?? "TBA")}`,
        `DESCRIPTION:${icsEscape([exam.exam_type.toUpperCase(), exam.subject, exam.notes].filter(Boolean).join(" — "))}`,
        "BEGIN:VALARM",
        "TRIGGER:-P1D",
        "ACTION:DISPLAY",
        `DESCRIPTION:${icsEscape(`Tomorrow: ${exam.title}`)}`,
        "END:VALARM",
        "END:VEVENT",
      );
    }
    lines.push("END:VCALENDAR");

    return new Response(lines.join("\r\n"), {
      status: 200,
      headers: {
        ...corsHeaders,
        "Content-Type": "text/calendar; charset=utf-8",
        "Cache-Control": "no-cache",
      },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: "Feed failed" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
