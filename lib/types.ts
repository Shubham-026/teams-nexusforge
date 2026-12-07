export type TaskStatus = 'todo' | 'in_progress' | 'review' | 'done';

export type TaskPriority = 'low' | 'medium' | 'high' | 'urgent';

export type UserRole =
  | 'admin'
  | 'ceo'
  | 'sales_manager'
  | 'lead_manager'
  | 'member'
  | (string & {});

export interface RolePermissions {
  can_access_tasks: boolean;
  can_access_crm: boolean;
  can_access_cms: boolean;
  can_manage_team: boolean;
  can_manage_roles: boolean;
}

export interface CustomRole extends RolePermissions {
  id: string;
  name: string;
  description?: string;
  color: string;
  is_system: boolean;
  created_at?: string;
}

export interface TeamMember {
  id: string; // Firebase UID
  name: string;
  email: string;
  role: UserRole;
  avatar_initials: string;
  color: string;
  created_at?: string;
}

export interface Task {
  id: string;
  title: string;
  description: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  assigned_to: string | null;
  assigned_to_ids?: string[];
  assigned_member?: TeamMember | null;
  assigned_members?: TeamMember[];
  due_date: string | null;
  created_by: string;
  created_at: string;
  updated_at: string;
}

export type ContentType = 'blog' | 'portfolio' | 'case_study' | 'landing_copy';
export type ContentStatus = 'draft' | 'in_review' | 'published';

export interface ContentItem {
  id: string;
  title: string;
  slug: string;
  type: ContentType;
  status: ContentStatus;
  summary: string | null;
  author_id: string;
  author_name: string;
  views_count: number;
  published_at: string | null;
  updated_at: string;
}

export type LeadStatus = 'new' | 'contacted' | 'proposal_sent' | 'negotiation' | 'won' | 'lost';

export interface CRMLead {
  id: string;
  company_name: string;
  contact_person: string;
  email: string;
  phone: string | null;
  status: LeadStatus;
  value: number;
  assigned_to: string | null;
  assigned_member?: TeamMember | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export type OutreachService = 'Website + GBP Setup' | '24/7 AI WhatsApp Receptionist';
export type OutreachServiceSelection = 'Auto-Detect Best Pitch (Smart)' | OutreachService;
export type OutreachTone = 'Short English' | 'Natural Hinglish';
export type OutreachStatus = 'Pending' | 'Sent' | 'Skipped' | 'Error';

export interface OutreachLead {
  id: string;
  businessName: string;
  phoneNumber: string;
  recommendedService: OutreachService;
  detectedGap: string;
  service: OutreachServiceSelection;
  tone: OutreachTone;
  message: string;
  status: OutreachStatus;
  statusReason?: string | null;
  rawText?: string | null;
  createdAt: string;
  sentAt: string | null;
  createdBy?: string | null;
  createdByName?: string | null;
  crmLeadId?: string | null;
}

export type GoogleMapsLeadPriority = 'HOT' | 'WARM' | 'COLD';

export interface GoogleMapsLead {
  id: string;
  placeId?: string | null;
  priority: GoogleMapsLeadPriority;
  businessName: string;
  category: string;
  rating: number | null;
  reviewCount: number | null;
  phoneNumber: string;
  rawPhone: string;
  address: string;
  city: string;
  website: string;
  googleMapsUri: string;
  latitude: number | null;
  longitude: number | null;
  distanceKm: number | null;
  businessStatus: string;
  pitchAngle: string;
  rawText: string;
  source: 'google_places' | 'gemini_google_maps';
  needsService?: boolean;
  needScore?: number | null;
  recommendedService?: OutreachService | 'None';
  qualificationReason?: string | null;
}

