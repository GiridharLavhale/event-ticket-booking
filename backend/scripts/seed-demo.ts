/**
 * Loads a handful of demo events through the public API (as the seeded admin) so the UI has
 * something to show. Usage:  API_URL=http://localhost:3000/api ADMIN_EMAIL=... ADMIN_PASSWORD=... npm run seed:demo
 */
const API_URL = process.env.API_URL ?? 'http://localhost:3000/api';
const email = process.env.ADMIN_EMAIL;
const password = process.env.ADMIN_PASSWORD;

const inDays = (days: number, hour = 19): string => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  d.setHours(hour, 0, 0, 0);
  return d.toISOString();
};

const demoEvents = [
  { code: 'RAGA-NIGHT', name: 'Raga Night Live', venue: 'Tapadia Theatre', category: 'concert', startsAt: inDays(9), price: 799, seatsAvailable: 120 },
  { code: 'DEVCON-26', name: 'DevCon Marathwada', venue: 'MIT Convention Hall', category: 'conference', startsAt: inDays(16, 9), price: 1499, seatsAvailable: 300 },
  { code: 'CITY-DERBY', name: 'City Derby Cup', venue: 'Divisional Sports Complex', category: 'sports', startsAt: inDays(23, 16), price: 349.5, seatsAvailable: 4 },
  { code: 'HAMLET-ENS', name: 'Hamlet, an Ensemble Staging', venue: 'Sant Eknath Rangmandir', category: 'theatre', startsAt: inDays(30), price: 450, seatsAvailable: 80 },
  { code: 'JAZZ-LOFT', name: 'Jazz at the Loft', venue: 'The Loft', category: 'concert', startsAt: inDays(12, 20), price: 999, seatsAvailable: 60 },
  { code: 'STARTUP-PITCH', name: 'Startup Pitch Evening', venue: 'Chamber of Commerce Hall', category: 'conference', startsAt: inDays(5, 17), price: 0, seatsAvailable: 200 },
];

async function call(path: string, init: RequestInit & { token?: string } = {}) {
  const res = await fetch(`${API_URL}${path}`, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...(init.token && { Authorization: `Bearer ${init.token}` }) },
  });
  const body = await res.json().catch(() => ({}));
  return { status: res.status, body };
}

async function main() {
  if (!email || !password) throw new Error('Set ADMIN_EMAIL and ADMIN_PASSWORD (the seeded admin account).');
  const login = await call('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) });
  if (login.status !== 200) throw new Error(`Admin login failed (${login.status}): ${JSON.stringify(login.body)}`);

  for (const event of demoEvents) {
    const res = await call('/events', { method: 'POST', token: login.body.accessToken, body: JSON.stringify(event) });
    console.log(`${event.code}: ${res.status === 201 ? 'created' : res.status === 409 ? 'already exists' : `failed (${res.status})`}`);
  }
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
