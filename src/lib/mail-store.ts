import { readJsonFile, writeJsonFile } from "@/lib/json-store";

export type MailMessage = {
  id: string;
  email: string;
  title: string;
  body: string;
  createdAt: string;
  read?: boolean;
};

export type FeedbackReply = {
  id: string;
  body: string;
  createdAt: string;
};

export type FeedbackNote = {
  id: string;
  email: string;
  name?: string;
  body: string;
  createdAt: string;
  read?: boolean;
  replies: FeedbackReply[];
};

function stamp() {
  return new Date().toISOString();
}

function nid(prefix: string) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export function allMessages() {
  return readJsonFile<MailMessage[]>("data/messages.json", []);
}

export function messagesFor(email: string) {
  const key = email.trim().toLowerCase();
  return allMessages()
    .filter((row) => row.email === key)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function saveMessage(message: MailMessage) {
  const rows = allMessages();
  rows.unshift(message);
  writeJsonFile("data/messages.json", rows.slice(0, 400));
}

export function allFeedback() {
  return readJsonFile<FeedbackNote[]>("data/feedback.json", []).sort((a, b) =>
    b.createdAt.localeCompare(a.createdAt),
  );
}

export function saveFeedback(note: FeedbackNote) {
  const rows = allFeedback().filter((row) => row.id !== note.id);
  rows.unshift(note);
  writeJsonFile("data/feedback.json", rows.slice(0, 400));
}

export function addFeedback(input: { email: string; name?: string; body: string }) {
  const note: FeedbackNote = {
    id: nid("fb"),
    email: input.email.trim().toLowerCase(),
    name: input.name?.trim() || undefined,
    body: input.body.trim(),
    createdAt: stamp(),
    read: false,
    replies: [],
  };
  saveFeedback(note);
  return note;
}

export function replyToFeedback(id: string, body: string) {
  const note = allFeedback().find((row) => row.id === id);
  if (!note) return null;
  const reply: FeedbackReply = { id: nid("rp"), body: body.trim(), createdAt: stamp() };
  note.replies = [...note.replies, reply];
  saveFeedback(note);
  saveMessage({
    id: nid("msg"),
    email: note.email,
    title: "Reply from DataBall",
    body: reply.body,
    createdAt: reply.createdAt,
    read: false,
  });
  return note;
}

export function displayTime(iso: string) {
  return iso.slice(0, 10);
}

export type InboxItem = {
  id: string;
  title: string;
  body: string;
  createdAt: string;
  unread: boolean;
  kind: "mail" | "feedback";
};

export function inboxFor(email: string, editor: boolean): InboxItem[] {
  const mail: InboxItem[] = messagesFor(email).map((row) => ({
    id: row.id,
    title: row.title,
    body: row.body,
    createdAt: row.createdAt,
    unread: row.read !== true,
    kind: "mail",
  }));
  const feedback: InboxItem[] = editor
    ? allFeedback().map((row) => ({
        id: row.id,
        title: `Feedback · ${row.name || row.email}`,
        body: row.body,
        createdAt: row.createdAt,
        unread: row.read !== true,
        kind: "feedback",
      }))
    : [];
  return [...feedback, ...mail].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function markInboxRead(email: string, editor: boolean) {
  const key = email.trim().toLowerCase();
  writeJsonFile(
    "data/messages.json",
    allMessages().map((row) => (row.email === key ? { ...row, read: true } : row)),
  );
  if (editor) {
    writeJsonFile(
      "data/feedback.json",
      allFeedback().map((row) => ({ ...row, read: true })),
    );
  }
}
