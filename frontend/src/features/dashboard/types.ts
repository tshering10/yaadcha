export interface ApiPage<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

export interface CurrentUser {
  id: number;
  name: string;
  email: string;
  phone: string;
  district: string;
  consent: boolean;
}

export interface DocumentType {
  id: number;
  name: string;
}

export interface UserDocument {
  id: number;
  document_type: number;
  expiry_date: string;
  expiry_date_bs_display: string;
  last_renewed_at: string | null;
  nickname: string;
  channel: "email" | "sms" | "both";
}

export interface ReminderLog {
  id: number;
  document: number;
  rule: number;
  channel: "email" | "sms";
  expiry_date: string;
  status: "pending" | "sent" | "simulated" | "failed" | "skipped";
  attempts: number;
  sent_at: string | null;
}
