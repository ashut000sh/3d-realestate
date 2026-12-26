// CONTACT service: messages to the Aawas team. Only this module touches contact_messages.
import { query } from "../../config/db.js";
import { httpError } from "../../middleware/errorHandler.js";

// Columns for a ContactMessage (docs/API.md)
const SELECT = `
  SELECT m.id, m.user_id, m.full_name, m.email, m.topic, m.message, m.created_at, m.answered_at,
         a.full_name AS answered_by_name
    FROM contact_messages m
    LEFT JOIN users a ON a.id = m.answered_by`;

const toMessage = (row) => ({
  id: row.id,
  userId: row.user_id,
  fullName: row.full_name,
  email: row.email,
  topic: row.topic,
  message: row.message,
  createdAt: row.created_at,
  answeredAt: row.answered_at,
  answeredBy: row.answered_by_name ?? null,
});

export async function saveMessage(userId, { fullName, email, topic, message }) {
  await query(
    `INSERT INTO contact_messages (user_id, full_name, email, topic, message)
     VALUES ($1, $2, $3, $4, $5)`,
    [userId, fullName, email, topic, message],
  );
}

// Waiting: the oldest first, so nobody is forgotten. Answered: the newest first.
export async function listMessages(answered) {
  const { rows } = await query(
    answered
      ? `${SELECT} WHERE m.answered_at IS NOT NULL ORDER BY m.answered_at DESC, m.id DESC LIMIT 100`
      : `${SELECT} WHERE m.answered_at IS NULL ORDER BY m.created_at, m.id`,
  );
  return { items: rows.map(toMessage) };
}

// A second click changes nothing: the first answer counts
export async function markAnswered(id, adminId) {
  await query(
    `UPDATE contact_messages SET answered_at = now(), answered_by = $2
      WHERE id = $1 AND answered_at IS NULL`,
    [id, adminId],
  );
  const { rows } = await query(`${SELECT} WHERE m.id = $1`, [id]);
  if (rows.length === 0) throw httpError(404, "Message not found");
  return { message: toMessage(rows[0]) };
}
