'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { v4 as uuidv4 } from 'uuid';
import FormField from './FormField';
import StatusIndicator from './StatusIndicator';
import { PatientData } from '@/types';
import { getSocket } from '@/lib/socket';

// ปรับปรุง Schema ให้มี Postal Code
const patientSchema = z.object({
  firstName: z.string().min(1, 'First name is required'),
  middleName: z.string().optional(),
  lastName: z.string().min(1, 'Last name is required'),
  dateOfBirth: z.string().min(1, 'Date of birth is required'),
  gender: z.enum(['male', 'female', 'other', 'prefer-not-to-say']),
  phoneNumber: z.string().min(10, 'Valid phone number is required').regex(/^[0-9+\-\s()]+$/, 'Invalid phone format'),
  email: z.string().email('Invalid email address'),
  address: z.string().min(1, 'Address is required'),
  postalCode: z.string().min(5, 'Postal code is required').regex(/^[0-9]+$/, 'Postal code must be numbers only'),
  province: z.string().min(1, 'Province is required'),
  preferredLanguage: z.string().min(1, 'Preferred language is required'),
  nationality: z.string().min(1, 'Nationality is required'),
  emergencyContactName: z.string().optional(),
  emergencyContactRelationship: z.string().optional(),
  emergencyContactPhone: z.string().optional().refine(val => !val || /^[0-9+\-\s()]+$/.test(val), {
    message: 'Invalid phone number format'
  }),
  religion: z.string().optional()
});

type PatientFormData = z.infer<typeof patientSchema>;

// Popup Component
const Popup = ({ 
  type, 
  message, 
  queueNumber,
  onClose, 
  onConfirm 
}: { 
  type: 'success' | 'error'; 
  message: string; 
  queueNumber?: number;
  onClose: () => void;
  onConfirm?: () => void;
}) => {
  useEffect(() => {
    if (type === 'success') {
      const timer = setTimeout(() => {
        onClose();
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [type, onClose]);

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 animate-fadeIn">
      <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full mx-4 transform animate-slideIn">
        <div className="p-6">
          <div className="flex items-center justify-between mb-4">
            <div className={`w-12 h-12 rounded-full flex items-center justify-center ${
              type === 'success' ? 'bg-green-100' : 'bg-red-100'
            }`}>
              {type === 'success' ? (
                <svg className="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
              ) : (
                <svg className="w-6 h-6 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              )}
            </div>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600 transition-colors"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          <div className="text-center mb-6">
            <h3 className={`text-xl font-bold mb-2 ${
              type === 'success' ? 'text-green-600' : 'text-red-600'
            }`}>
              {type === 'success' ? 'Success!' : 'Error!'}
            </h3>
            <p className="text-gray-600">{message}</p>
            {type === 'success' && queueNumber && (
              <div className="mt-4 p-4 bg-blue-50 rounded-lg">
                <p className="text-sm text-gray-600">Your queue number is</p>
                <p className="text-4xl font-bold text-blue-600">#{queueNumber}</p>
                <p className="text-xs text-gray-400 mt-2">Please wait for your turn</p>
              </div>
            )}
          </div>

          <div className="flex gap-3">
            {type === 'success' ? (
              <button
                onClick={onConfirm}
                className="flex-1 px-4 py-2 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-xl hover:shadow-lg transform hover:scale-105 transition-all duration-200"
              >
                OK
              </button>
            ) : (
              <button
                onClick={onClose}
                className="flex-1 px-4 py-2 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-xl hover:shadow-lg transform hover:scale-105 transition-all duration-200"
              >
                Try Again
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

const PatientForm: React.FC = () => {
  const router = useRouter();
  const [patientId] = useState(() => uuidv4());
  const [status, setStatus] = useState<'active' | 'inactive' | 'submitted'>('active');
  const [lastUpdated, setLastUpdated] = useState<number>(Date.now());
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [queueNumber, setQueueNumber] = useState<number | null>(null);
  const [completedFields, setCompletedFields] = useState(0);
  const [totalFields, setTotalFields] = useState(13); // จำนวนฟิลด์ทั้งหมด
  
  // State สำหรับ Popup
  const [popup, setPopup] = useState<{
    show: boolean;
    type: 'success' | 'error';
    message: string;
  }>({
    show: false,
    type: 'success',
    message: ''
  });
  
  // Refs for tracking
  const inactivityTimerRef = useRef<NodeJS.Timeout>();
  const lastSentDataRef = useRef<string>('');
  const isInitialMount = useRef(true);
  const typingTimerRef = useRef<NodeJS.Timeout>();

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isDirty, dirtyFields }
  } = useForm<PatientFormData>({
    resolver: zodResolver(patientSchema),
    defaultValues: {
      gender: 'prefer-not-to-say',
      firstName: '',
      middleName: '',
      lastName: '',
      dateOfBirth: '',
      phoneNumber: '',
      email: '',
      address: '',
      postalCode: '',
      province: '',
      preferredLanguage: '',
      nationality: '',
      emergencyContactName: '',
      emergencyContactRelationship: '',
      emergencyContactPhone: '',
      religion: ''
    }
  });

  // Watch all form values
  const formValues = watch();

  // คำนวณฟิลด์ที่กรอกแล้ว
  useEffect(() => {
    const filled = Object.entries(formValues).filter(([key, value]) => {
      if (key === 'gender' && value === 'prefer-not-to-say') return false;
      if (key.startsWith('emergency')) return value && value !== '';
      return value && value !== '';
    }).length;
    setCompletedFields(filled);
  }, [formValues]);

  // จัดการ typing indicator
  useEffect(() => {
    if (isDirty) {
      // เคลียร์ timer เดิม
      if (typingTimerRef.current) {
        clearTimeout(typingTimerRef.current);
      }

      // ส่งว่าเริ่มพิมพ์
      const socket = getSocket();
      socket.emit('typing-start', patientId);

      // ตั้ง timer ว่านานเกิน 3 วินาทีให้หยุด typing
      typingTimerRef.current = setTimeout(() => {
        socket.emit('typing-stop', patientId);
      }, 3000);
    }

    return () => {
      if (typingTimerRef.current) {
        clearTimeout(typingTimerRef.current);
      }
    };
  }, [formValues, isDirty, patientId]);

  // สร้าง patient data
  const createPatientData = useCallback((data: Partial<PatientFormData>, newStatus: 'active' | 'inactive' | 'submitted'): PatientData => {
    return {
      id: patientId,
      firstName: data.firstName || '',
      middleName: data.middleName,
      lastName: data.lastName || '',
      dateOfBirth: data.dateOfBirth || '',
      gender: data.gender || 'prefer-not-to-say',
      phoneNumber: data.phoneNumber || '',
      email: data.email || '',
      address: data.address || '',
      postalCode: data.postalCode || '',
      province: data.province || '',
      preferredLanguage: data.preferredLanguage || '',
      nationality: data.nationality || '',
      emergencyContact: (data.emergencyContactName || data.emergencyContactRelationship || data.emergencyContactPhone) ? {
        name: data.emergencyContactName || '',
        relationship: data.emergencyContactRelationship || '',
        phone: data.emergencyContactPhone || ''
      } : undefined,
      religion: data.religion,
      lastUpdated: Date.now(),
      status: newStatus,
      queueNumber: queueNumber || undefined,
      isTyping: true,
      completedFields: completedFields,
      totalFields: totalFields,
      submittedAt: newStatus === 'submitted' ? Date.now() : undefined
    };
  }, [patientId, queueNumber, completedFields, totalFields]);

  // Send socket updates
  const sendSocketUpdate = useCallback((data: Partial<PatientFormData>, newStatus: 'active' | 'inactive' | 'submitted') => {
    const socket = getSocket();
    const patientData = createPatientData(data, newStatus);

    const dataString = JSON.stringify(patientData);
    
    if (lastSentDataRef.current !== dataString) {
      socket.emit('patient-update', patientData);
      lastSentDataRef.current = dataString;
    }
  }, [createPatientData]);

  // Request queue number
  useEffect(() => {
    const socket = getSocket();
    socket.emit('request-queue-number', patientId);
    
    socket.on('queue-number-assigned', ({ id, number }) => {
      if (id === patientId) {
        setQueueNumber(number);
      }
    });

    return () => {
      socket.off('queue-number-assigned');
    };
  }, [patientId]);

  // Effect for socket updates
  useEffect(() => {
    if (isInitialMount.current) {
      isInitialMount.current = false;
      return;
    }

    if (isDirty && Object.keys(formValues).length > 0) {
      if (inactivityTimerRef.current) {
        clearTimeout(inactivityTimerRef.current);
      }

      sendSocketUpdate(formValues, 'active');
      setStatus('active');

      inactivityTimerRef.current = setTimeout(() => {
        setStatus('inactive');
        sendSocketUpdate(formValues, 'inactive');
        
        // ส่ง typing stop ด้วย
        const socket = getSocket();
        socket.emit('typing-stop', patientId);
      }, 30000);
    }

    return () => {
      if (inactivityTimerRef.current) {
        clearTimeout(inactivityTimerRef.current);
      }
    };
  }, [formValues, isDirty, sendSocketUpdate, patientId]);

  // Effect for updating lastUpdated time
  useEffect(() => {
    const interval = setInterval(() => {
      setLastUpdated(Date.now());
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  // Handle form submission
  const onSubmit = async (data: PatientFormData) => {
    setIsSubmitting(true);
    
    try {
      // Clear inactivity timer
      if (inactivityTimerRef.current) {
        clearTimeout(inactivityTimerRef.current);
      }
      
      // Success - ส่งข้อมูลผ่าน Socket โดยไม่ต้องรอ API
      const socket = getSocket();
      const patientData = createPatientData(data, 'submitted');
      
      // ส่งข้อมูลไปยัง server
      socket.emit('patient-submit', patientData);
      setStatus('submitted');
      
      // แสดง Popup สำเร็จ
      setPopup({
        show: true,
        type: 'success',
        message: 'Your information has been submitted successfully!'
      });
      
    } catch (error) {
      console.error('Submission error:', error);
      
      setPopup({
        show: true,
        type: 'error',
        message: 'Failed to submit. Please try again.'
      });
      
      setStatus('active');
      
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClosePopup = () => {
    setPopup({ ...popup, show: false });
  };

  const handleGoHome = () => {
    setPopup({ ...popup, show: false });
    router.push('/');
  };

  // คำนวณความคืบหน้า
  const progressPercentage = Math.round((completedFields / totalFields) * 100);

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 py-8 px-4">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="bg-white/70 backdrop-blur-lg rounded-2xl shadow-xl p-6 mb-6 border border-white/50">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div className="flex items-center gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-2xl sm:text-3xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                    Patient Information Form
                  </h1>
                  {queueNumber && (
                    <span className="px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-sm font-medium">
                      Queue #{queueNumber}
                    </span>
                  )}
                </div>
                <p className="text-gray-600 mt-1">Please fill in your details below</p>
                <div className="flex items-center gap-2 mt-1">
                  <span className="text-xs text-gray-400">Patient ID: {patientId.slice(0, 8)}...</span>
                  <span className="text-xs text-gray-400">•</span>
                  <span className="text-xs text-gray-400">
                    Progress: {completedFields}/{totalFields}
                  </span>
                </div>
              </div>
            </div>
            <StatusIndicator status={status} lastUpdated={lastUpdated} />
          </div>
          
          {/* Progress Bar */}
          <div className="mt-4">
            <div className="flex justify-between text-xs text-gray-500 mb-1">
              <span>Form Completion</span>
              <span>{progressPercentage}%</span>
            </div>
            <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
              <div 
                className="h-full bg-gradient-to-r from-blue-500 to-purple-500 transition-all duration-500"
                style={{ width: `${progressPercentage}%` }}
              />
            </div>
          </div>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          {/* Personal Information */}
          <div className="bg-white/70 backdrop-blur-lg rounded-2xl shadow-xl p-6 border border-white/50">
            <h2 className="text-xl font-semibold text-gray-800 mb-4 pb-2 border-b border-gray-200">
              Personal Information
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField
                label="First Name"
                name="firstName"
                required
                register={register}
                error={errors.firstName?.message}
                placeholder="Enter your first name"
              />
              <FormField
                label="Middle Name"
                name="middleName"
                register={register}
                placeholder="Enter your middle name (optional)"
              />
              <FormField
                label="Last Name"
                name="lastName"
                required
                register={register}
                error={errors.lastName?.message}
                placeholder="Enter your last name"
              />
              <FormField
                label="Date of Birth"
                name="dateOfBirth"
                type="date"
                required
                register={register}
                error={errors.dateOfBirth?.message}
              />
              <FormField
                label="Gender"
                name="gender"
                type="select"
                required
                register={register}
                error={errors.gender?.message}
                options={[
                  { value: 'male', label: 'Male' },
                  { value: 'female', label: 'Female' },
                  { value: 'other', label: 'Other' },
                  { value: 'prefer-not-to-say', label: 'Prefer not to say' }
                ]}
              />
              <FormField
                label="Phone Number"
                name="phoneNumber"
                type="tel"
                required
                register={register}
                error={errors.phoneNumber?.message}
                placeholder="+66 XX XXX XXXX"
              />
            </div>
          </div>

          {/* Contact Information */}
          <div className="bg-white/70 backdrop-blur-lg rounded-2xl shadow-xl p-6 border border-white/50">
            <h2 className="text-xl font-semibold text-gray-800 mb-4 pb-2 border-b border-gray-200">
              Contact Information
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField
                label="Email"
                name="email"
                type="email"
                required
                register={register}
                error={errors.email?.message}
                placeholder="your@email.com"
              />
              <FormField
                label="Address"
                name="address"
                type="textarea"
                required
                register={register}
                error={errors.address?.message}
                placeholder="Enter your full address"
                rows={2}
              />
              <FormField
                label="Postal Code"
                name="postalCode"
                required
                register={register}
                error={errors.postalCode?.message}
                placeholder="10110"
              />
              <FormField
                label="Province"
                name="province"
                required
                register={register}
                error={errors.province?.message}
                placeholder="Bangkok"
              />
              <FormField
                label="Preferred Language"
                name="preferredLanguage"
                required
                register={register}
                error={errors.preferredLanguage?.message}
                placeholder="e.g., Thai, English"
              />
              <FormField
                label="Nationality"
                name="nationality"
                required
                register={register}
                error={errors.nationality?.message}
                placeholder="Your nationality"
              />
            </div>
          </div>

          {/* Additional Information */}
          <div className="bg-white/70 backdrop-blur-lg rounded-2xl shadow-xl p-6 border border-white/50">
            <h2 className="text-xl font-semibold text-gray-800 mb-4 pb-2 border-b border-gray-200">
              Additional Information
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-4">
                <h3 className="font-medium text-gray-700">Emergency Contact (Optional)</h3>
                <FormField
                  label="Contact Name"
                  name="emergencyContactName"
                  register={register}
                  placeholder="Emergency contact name"
                />
                <FormField
                  label="Relationship"
                  name="emergencyContactRelationship"
                  register={register}
                  placeholder="e.g., Spouse, Parent"
                />
                <FormField
                  label="Contact Phone"
                  name="emergencyContactPhone"
                  register={register}
                  error={errors.emergencyContactPhone?.message}
                  placeholder="Emergency contact phone"
                />
              </div>
              <div>
                <FormField
                  label="Religion (Optional)"
                  name="religion"
                  register={register}
                  placeholder="Your religion"
                />
              </div>
            </div>
          </div>

          {/* Submit Button */}
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={isSubmitting || status === 'submitted' || completedFields < totalFields}
              className="px-8 py-3 bg-gradient-to-r from-blue-600 to-purple-600 text-white font-semibold rounded-xl shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100"
            >
              {isSubmitting ? (
                <span className="flex items-center">
                  <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Submitting...
                </span>
              ) : status === 'submitted' ? (
                'Already Submitted'
              ) : completedFields < totalFields ? (
                `Please complete all fields (${completedFields}/${totalFields})`
              ) : (
                'Submit Form'
              )}
            </button>
          </div>
        </form>
      </div>

      {/* Popup */}
      {popup.show && (
        <Popup
          type={popup.type}
          message={popup.message}
          queueNumber={queueNumber || undefined}
          onClose={handleClosePopup}
          onConfirm={popup.type === 'success' ? handleGoHome : undefined}
        />
      )}
    </div>
  );
};

export default PatientForm;