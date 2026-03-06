export interface PatientData {
  id: string;
  firstName: string;
  middleName?: string;
  lastName: string;
  dateOfBirth: string;
  gender: 'male' | 'female' | 'other' | 'prefer-not-to-say';
  phoneNumber: string;
  email: string;
  address: string;
  postalCode?: string; // <-- เพิ่ม
  province?: string; // <-- เพิ่ม
  preferredLanguage: string;
  nationality: string;
  emergencyContact?: {
    name: string;
    relationship: string;
    phone?: string; // <-- เพิ่มเบอร์ฉุกเฉิน
  };
  religion?: string;
  lastUpdated: number;
  status: 'active' | 'inactive' | 'submitted';
  queueNumber?: number;
  roomNumber?: string;
  isTyping?: boolean; // <-- เพิ่ม
  submittedAt?: number; // <-- เพิ่ม
  completedFields?: number; // <-- เพิ่ม
  totalFields?: number; // <-- เพิ่ม
}

export interface QueueStats {
  total: number;
  active: number;
  inactive: number;
  submitted: number;
  averageWaitTime: number;
}

export interface FormFieldProps {
  label: string;
  name: string;
  type?: string;
  required?: boolean;
  register: any;
  error?: string;
  options?: { value: string; label: string }[];
  placeholder?: string;
  rows?: number;
}