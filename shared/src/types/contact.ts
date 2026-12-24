import type { z } from 'zod';
import type {
  contactMessageSchema,
  messageFilterSchema,
  messageStatusSchema,
  messageUpdateSchema,
} from '../schemas/contact.js';

export type MessageStatus = z.infer<typeof messageStatusSchema>;
export type ContactMessageInput = z.infer<typeof contactMessageSchema>;
export type MessageFilter = z.infer<typeof messageFilterSchema>;
export type MessageUpdateInput = z.infer<typeof messageUpdateSchema>;

export interface ContactMessage {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  company: string | null;
  serviceInterest: string | null;
  subject: string | null;
  message: string;
  status: MessageStatus;
  emailSent: boolean;
  emailError: string | null;
  readAt: string | null;
  createdAt: string;
}
