// Tells the admin page whether the current browser is logged in.
import { json, isAdmin } from '../lib/auth.js';

export function GET(req) {
  return json({ admin: isAdmin(req) });
}
