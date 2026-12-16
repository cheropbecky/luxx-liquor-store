import {
  listAdminContactMessages,
  listAdminNewsletterSubscribers,
  updateAdminContactMessageRead,
  type AdminContactMessage,
  type AdminNewsletterSubscriber,
} from "@/server/repositories/adminEngagementRepository";

export async function getAdminEngagementData(filter: "all" | "unread" | "read" = "all"): Promise<{
  messages: AdminContactMessage[];
  subscribers: AdminNewsletterSubscriber[];
}> {
  const [messages, subscribers] = await Promise.all([
    listAdminContactMessages(filter),
    listAdminNewsletterSubscribers(),
  ]);
  return { messages, subscribers };
}

export async function setAdminMessageReadState(
  id: number,
  isRead: boolean,
): Promise<AdminContactMessage> {
  return updateAdminContactMessageRead(id, isRead);
}
