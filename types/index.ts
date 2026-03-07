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
  postalCode?: string; 
  province?: string; 
  preferredLanguage: string;
  nationality: string;
  emergencyContact?: {
    name: string;
    relationship: string;
    phone?: string; 
  };
  religion?: string;
  lastUpdated: number;
  status: 'active' | 'inactive' | 'submitted';
  queueNumber?: number;
  roomNumber?: string;
  isTyping?: boolean; 
  submittedAt?: number; 
  completedFields?: number; 
  totalFields?: number; 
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