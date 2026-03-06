'use client';

import React from 'react';
import { PatientData } from '@/types';

interface QueueViewProps {
  patients: PatientData[];
  onSelectPatient: (patient: PatientData) => void;
}

const QueueView: React.FC<QueueViewProps> = ({ patients, onSelectPatient }) => {
  // เรียงตาม lastUpdated
  const sortedPatients = [...patients].sort((a, b) => b.lastUpdated - a.lastUpdated);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'bg-green-500';
      case 'inactive': return 'bg-gray-400';
      case 'submitted': return 'bg-blue-500';
      default: return 'bg-gray-400';
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'active': return 'กำลังกรอกข้อมูล';
      case 'inactive': return 'หยุดกรอกข้อมูล';
      case 'submitted': return 'ส่งข้อมูลแล้ว';
      default: return 'ไม่ทราบสถานะ';
    }
  };

  return (
    <div className="bg-white/10 backdrop-blur-lg rounded-xl p-4 border border-white/20">
      <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
        <span>👥</span> Patient Queue ({patients.length})
      </h3>

      <div className="space-y-2 max-h-96 overflow-y-auto custom-scrollbar">
        {sortedPatients.map((patient, index) => (
          <button
            key={patient.id || index}
            onClick={() => onSelectPatient(patient)}
            className="w-full text-left bg-white/5 hover:bg-white/10 rounded-lg p-3 transition-colors border border-white/10 hover:border-white/20"
          >
            <div className="flex items-center justify-between mb-1">
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium text-white">
                  {patient.firstName} {patient.lastName}
                </span>
                <span className={`text-xs px-2 py-0.5 rounded-full ${getStatusColor(patient.status)} text-white`}>
                  {getStatusText(patient.status)}
                </span>
              </div>
              <span className="text-xs text-white/40">
                {new Date(patient.lastUpdated).toLocaleTimeString()}
              </span>
            </div>
            
            <div className="flex items-center gap-2 text-xs text-white/60">
              <span>📍 {patient.roomNumber || 'รอเรียก'}</span>
              <span>⏱️ {Math.floor((Date.now() - patient.lastUpdated) / 60000)} นาทีที่แล้ว</span>
            </div>

            {/* Progress bar */}
            <div className="mt-2 h-1 bg-white/10 rounded-full overflow-hidden">
              <div 
                className="h-full bg-gradient-to-r from-blue-500 to-purple-500"
                style={{ 
                  width: `${Object.values(patient).filter(v => v && v !== '').length * 7}%`,
                  maxWidth: '100%'
                }}
              />
            </div>
          </button>
        ))}

        {sortedPatients.length === 0 && (
          <div className="text-center py-8 text-white/40">
            <p>ไม่มีผู้ป่วยในคิว</p>
          </div>
        )}
      </div>

      <style jsx>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 4px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: rgba(255,255,255,0.1);
          border-radius: 4px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: rgba(255,255,255,0.3);
          border-radius: 4px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: rgba(255,255,255,0.5);
        }
      `}</style>
    </div>
  );
};

export default QueueView;