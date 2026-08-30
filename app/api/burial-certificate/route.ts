import { createHash } from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseClient } from '../../lib/supabase';

export const runtime = 'nodejs';

const SEND_WINDOW_MS = 15 * 60 * 1000;
const MAX_REQUESTS_PER_WINDOW = 5;
const requestWindows = new Map<string, number[]>();
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

interface CertificateRequest {
  email?: unknown;
  graveId?: unknown;
  website?: unknown;
}

interface CertificateGraveRow {
  id: string;
  project_name: string;
  repository_url: string | null;
  cause_of_death: string;
  custom_cause: string | null;
  plot_id: string;
  buried_at: string;
  created_at: string;
}

function escapeHtml(value: string) {
  return value.replace(/[&<>'"]/g, (character) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;',
  })[character] ?? character);
}

function getClientAddress(request: NextRequest) {
  return request.headers.get('x-forwarded-for')?.split(',')[0]?.trim()
    || request.headers.get('x-real-ip')?.trim()
    || 'unknown';
}

function isRateLimited(address: string) {
  const now = Date.now();
  const recent = (requestWindows.get(address) ?? []).filter((timestamp) => now - timestamp < SEND_WINDOW_MS);
  if (recent.length >= MAX_REQUESTS_PER_WINDOW) {
    requestWindows.set(address, recent);
    return true;
  }
  requestWindows.set(address, [...recent, now]);
  return false;
}

function getPlotNumber(plotId: string) {
  const match = plotId.match(/(\d+)$/);
  return match ? match[1].padStart(2, '0') : plotId;
}

function buildCertificate(grave: CertificateGraveRow) {
  const projectName = grave.project_name.trim();
  const cause = grave.cause_of_death === 'Other' && grave.custom_cause?.trim()
    ? grave.custom_cause.trim()
    : grave.cause_of_death;
  const burialDate = new Intl.DateTimeFormat('en-GB', {
    day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC',
  }).format(new Date(grave.buried_at));
  const plotNumber = getPlotNumber(grave.plot_id);
  const repositoryText = grave.repository_url
    ? `<a href="${escapeHtml(grave.repository_url)}" style="color:#c8b37a;text-decoration:underline;">Visit repository</a>`
    : 'Never made it to a repository';
  const textRepository = grave.repository_url || 'Never made it to a repository';

  const html = `<!doctype html>
<html><body style="margin:0;background:#0b120f;color:#e6dfc8;font-family:Georgia,'Times New Roman',serif;">
  <div style="padding:36px 16px;background:#0b120f;">
    <div style="max-width:620px;margin:0 auto;border:1px solid #66705f;background:#151c17;box-shadow:0 18px 60px rgba(0,0,0,.35);">
      <div style="padding:42px 38px 22px;text-align:center;border-bottom:1px solid #465044;">
        <div style="font-size:34px;color:#0a0d0b;filter:drop-shadow(0 0 1px #b9b09a);">♜</div>
        <p style="margin:8px 0;color:#bca66e;font:11px Arial,sans-serif;letter-spacing:.24em;text-transform:uppercase;">Project Graveyard · Rest in Code</p>
        <h1 style="margin:18px 0 4px;font-size:38px;font-weight:400;line-height:1.05;">Official Burial Certificate</h1>
        <p style="margin:10px 0;color:#929989;font:13px Arial,sans-serif;">Let the record show that</p>
      </div>
      <div style="padding:34px 38px;">
        <h2 style="margin:0 0 30px;text-align:center;color:#f0e8cf;font-size:32px;font-weight:400;">${escapeHtml(projectName)}</h2>
        <table role="presentation" style="width:100%;border-collapse:collapse;font:14px Arial,sans-serif;color:#d2d0bf;">
          <tr><td style="padding:11px 0;border-bottom:1px solid #343d35;color:#8f9889;">Cause of death</td><td style="padding:11px 0;border-bottom:1px solid #343d35;text-align:right;">${escapeHtml(cause)}</td></tr>
          <tr><td style="padding:11px 0;border-bottom:1px solid #343d35;color:#8f9889;">Burial date</td><td style="padding:11px 0;border-bottom:1px solid #343d35;text-align:right;">${escapeHtml(burialDate)}</td></tr>
          <tr><td style="padding:11px 0;border-bottom:1px solid #343d35;color:#8f9889;">Cemetery</td><td style="padding:11px 0;border-bottom:1px solid #343d35;text-align:right;">The Deprecated Gardens</td></tr>
          <tr><td style="padding:11px 0;border-bottom:1px solid #343d35;color:#8f9889;">Plot</td><td style="padding:11px 0;border-bottom:1px solid #343d35;text-align:right;">${escapeHtml(plotNumber)}</td></tr>
          <tr><td style="padding:11px 0;border-bottom:1px solid #343d35;color:#8f9889;">Grave ID</td><td style="padding:11px 0;border-bottom:1px solid #343d35;text-align:right;font-family:monospace;font-size:12px;">${escapeHtml(grave.id)}</td></tr>
          <tr><td style="padding:11px 0;color:#8f9889;">Repository</td><td style="padding:11px 0;text-align:right;">${repositoryText}</td></tr>
        </table>
      </div>
      <div style="padding:22px 38px 34px;text-align:center;border-top:1px solid #465044;color:#778174;font:11px Arial,sans-serif;letter-spacing:.12em;text-transform:uppercase;">
        Gone from the roadmap. Not from memory. &nbsp;·&nbsp; 𓅃
      </div>
    </div>
  </div>
</body></html>`;

  const text = `PROJECT GRAVEYARD — OFFICIAL BURIAL CERTIFICATE

${projectName}

Cause of death: ${cause}
Burial date: ${burialDate}
Cemetery: The Deprecated Gardens
Plot: ${plotNumber}
Grave ID: ${grave.id}
Repository: ${textRepository}

Gone from the roadmap. Not from memory.
REST IN CODE`;

  return { projectName, html, text };
}

export async function POST(request: NextRequest) {
  const contentLength = Number(request.headers.get('content-length') ?? 0);
  if (contentLength > 8_192) return NextResponse.json({ error: 'The request was too large.' }, { status: 413 });

  let body: CertificateRequest;
  try {
    body = await request.json() as CertificateRequest;
  } catch {
    return NextResponse.json({ error: 'Invalid request.' }, { status: 400 });
  }

  if (typeof body.website === 'string' && body.website.trim()) {
    return NextResponse.json({ ok: true });
  }

  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const graveId = typeof body.graveId === 'string' ? body.graveId.trim() : '';
  if (!email || email.length > 254 || !EMAIL_PATTERN.test(email)) {
    return NextResponse.json({ error: 'Enter a valid email address.' }, { status: 400 });
  }
  if (!/^[0-9a-f]{8}-[0-9a-f-]{27,}$/i.test(graveId)) {
    return NextResponse.json({ error: 'The burial record is invalid.' }, { status: 400 });
  }
  if (isRateLimited(getClientAddress(request))) {
    return NextResponse.json({ error: 'Too many certificate requests. Please wait a few minutes and try again.' }, { status: 429 });
  }

  const token = process.env.LETTERMINT_PROJECT_TOKEN?.trim();
  if (!token) {
    return NextResponse.json({ error: 'Certificate email is not configured yet. Please try again later.' }, { status: 503 });
  }

  try {
    const { data, error } = await getSupabaseClient()
      .from('graves')
      .select('id, project_name, repository_url, cause_of_death, custom_cause, plot_id, buried_at, created_at')
      .eq('id', graveId)
      .single();

    if (error || !data) return NextResponse.json({ error: 'The burial record could not be verified.' }, { status: 404 });
    const grave = data as CertificateGraveRow;
    const createdAt = new Date(grave.created_at).getTime();
    if (!Number.isFinite(createdAt) || Date.now() - createdAt > 60 * 60 * 1000) {
      return NextResponse.json({ error: 'This certificate link has expired.' }, { status: 410 });
    }

    const certificate = buildCertificate(grave);
    const idempotencyKey = createHash('sha256').update(`${grave.id}:${email}`).digest('hex');
    const response = await fetch('https://api.lettermint.co/v1/send', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-lettermint-token': token,
        'Idempotency-Key': idempotencyKey,
      },
      body: JSON.stringify({
        from: 'The Project Graveyard <thegraveyard@4w4u.se>',
        to: [email],
        subject: `Burial Certificate — ${certificate.projectName}`,
        html: certificate.html,
        text: certificate.text,
        tag: 'burial-certificate',
      }),
      signal: AbortSignal.timeout(12_000),
    });

    if (!response.ok) {
      return NextResponse.json({ error: 'The certificate could not be sent. Please try again.' }, { status: 502 });
    }
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: 'The certificate could not be sent. Please try again.' }, { status: 502 });
  }
}
