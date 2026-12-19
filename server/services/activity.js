import ActivityLog from '../models/ActivityLog.js';
import Notification from '../models/Notification.js';
import { notifyMail } from './mailer.js';

export async function logActivity(req, action, entity, entityId, meta) {
  try {
    await ActivityLog.create({
      actor: req?.user?._id, actorRole: req?.user?.role, action, entity, entityId, meta, ip: req?.ip,
    });
  } catch (e) { console.error('Activity log failed:', e.message); }
}

// In-app notification, optionally mirrored to email.
export async function notify(user, { type = 'system', title, message, link }, { email = false } = {}) {
  try {
    await Notification.create({ user: user._id || user, type, title, message, link });
    if (email && user.email) notifyMail(user, title, message);
  } catch (e) { console.error('Notify failed:', e.message); }
}
