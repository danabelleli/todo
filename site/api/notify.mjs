// Saves an email from the website's launch form into the "alba" segment in Resend.
// Needs two settings: RESEND_API_KEY and RESEND_ALBA_SEGMENT_ID.
const resend = (path, method = 'GET', body) =>
  fetch(`https://api.resend.com${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: body && JSON.stringify(body),
  });

const reply = (status, ok) => Response.json({ ok }, { status });

export async function POST(request) {
  const segment = process.env.RESEND_ALBA_SEGMENT_ID;
  if (!process.env.RESEND_API_KEY || !segment) {
    console.error('notify: the Resend settings are missing');
    return reply(500, false);
  }

  const data = await request.json().catch(() => null);
  if (data?.website) return reply(200, true); // only bots fill in the hidden field

  const email = String(data?.email ?? '').trim().toLowerCase();
  if (email.length > 320 || !/^[^\s@/]+@[^\s@/]+\.[^\s@/]+$/.test(email)) return reply(400, false);

  try {
    const contact = `/contacts/${encodeURIComponent(email)}/segments`;
    // This fails if the person is already a contact, which is fine: the next step still adds them.
    await resend('/contacts', 'POST', { email });
    const added = await resend(`${contact}/${segment}`, 'POST');
    if (added.ok) return reply(200, true);

    // Signing up twice should also count as success.
    const list = await resend(contact).then((r) => r.json());
    if (list.data?.some((s) => s.id === segment)) return reply(200, true);
    console.error('notify: Resend refused with status', added.status);
  } catch (error) {
    console.error('notify: could not reach Resend', error.message);
  }
  return reply(502, false);
}
