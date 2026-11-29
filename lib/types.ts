export type UserRole = 'super_admin' | 'staff' | 'user'

export interface Province {
  id: string
  name: string
  created_at: string
}

export interface College {
  id: string
  province_id: string
  name: string
  code?: string
  created_at: string
  province?: Province
}

export interface User {
  id: string
  line_id: string
  display_name: string
  picture_url?: string
  role: UserRole
  created_at: string
  updated_at: string
}

export interface PreRegisteredMember {
  id: string
  college_id: string
  seq_no?: number
  full_name: string
  position?: string
  user_id?: string
  is_walk_in: boolean
  added_by?: string
  created_at: string
  college?: College
  user?: User
}

export interface Event {
  id: string
  title: string
  description?: string
  date_start: string
  date_end: string
  created_by?: string
  created_at: string
}

export interface Session {
  id: string
  event_id: string
  title: string
  date: string
  start_time?: string
  end_time?: string
  qr_interval_seconds: number
  is_active: boolean
  created_by?: string
  created_at: string
  event?: Event
}

export interface QrToken {
  id: string
  session_id: string
  station_id: string
  token: string
  expires_at: string
  created_at: string
}

export type AttendanceStatus = 'confirmed' | 'failed'

export interface Attendance {
  id: string
  session_id: string
  user_id?: string
  member_id?: string
  scanned_at: string
  qr_token_id?: string
  station_id?: string
  status: AttendanceStatus
  error_reason?: string
  user?: User
  member?: PreRegisteredMember
  session?: Session
}

export interface StaffStation {
  id: string
  session_id: string
  staff_id: string
  station_number: number
  opened_at: string
  closed_at?: string
}

// API response types
export type ScanStatus = 'confirmed' | 'duplicate' | 'expired' | 'invalid_token' | 'not_registered' | 'session_closed'

export interface ScanResult {
  status: ScanStatus
  attendance_id?: string
  confirmed_at?: string
  member_name?: string
  college?: string
  event?: string
  session?: string
  reason?: string
}

export interface LineProfile {
  userId: string
  displayName: string
  pictureUrl?: string
}
