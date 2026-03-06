'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import Link from 'next/link';
import { PatientData, QueueStats } from '@/types';
import { getSocket } from '@/lib/socket';
import StatusIndicator from './StatusIndicator';

// ข้อมูลจำลอง
const mockPatients: PatientData[] = [
  {
    id: '1',
    firstName: 'สมชาย',
    middleName: '',
    lastName: 'ใจดี',
    dateOfBirth: '1990-05-15',
    gender: 'male',
    phoneNumber: '081-234-5678',
    email: 'somchai@example.com',
    address: '123 ถนนสุขุมวิท',
    postalCode: '10110',
    province: 'Bangkok',
    preferredLanguage: 'Thai',
    nationality: 'Thai',
    emergencyContact: {
      name: 'สมหญิง ใจดี',
      relationship: 'Spouse',
      phone: '082-345-6789'
    },
    religion: 'Buddhism',
    lastUpdated: Date.now() - 120000,
    status: 'active',
    queueNumber: 1,
    isTyping: true,
    completedFields: 13,
    totalFields: 13,
    submittedAt: undefined
  },
  {
    id: '2',
    firstName: 'วิไล',
    middleName: '',
    lastName: 'รักดี',
    dateOfBirth: '1985-08-20',
    gender: 'female',
    phoneNumber: '082-345-6789',
    email: 'wilai@example.com',
    address: '456 ถนนเพชรบุรี',
    postalCode: '10400',
    province: 'Bangkok',
    preferredLanguage: 'Thai',
    nationality: 'Thai',
    emergencyContact: {
      name: 'ประเสริฐ รักดี',
      relationship: 'Husband',
      phone: '083-456-7890'
    },
    religion: 'Buddhism',
    lastUpdated: Date.now() - 300000,
    status: 'inactive',
    queueNumber: 2,
    isTyping: false,
    completedFields: 8,
    totalFields: 13,
    submittedAt: undefined
  },
  {
    id: '3',
    firstName: 'John',
    middleName: '',
    lastName: 'Smith',
    dateOfBirth: '1988-12-10',
    gender: 'male',
    phoneNumber: '083-456-7890',
    email: 'john@example.com',
    address: '789 Sukhumvit 55',
    postalCode: '10110',
    province: 'Bangkok',
    preferredLanguage: 'English',
    nationality: 'American',
    emergencyContact: {
      name: 'Jane Smith',
      relationship: 'Wife',
      phone: '084-567-8901'
    },
    religion: 'Christianity',
    lastUpdated: Date.now() - 600000,
    status: 'submitted',
    queueNumber: 3,
    isTyping: false,
    completedFields: 13,
    totalFields: 13,
    submittedAt: Date.now() - 600000
  }
];

const StaffView: React.FC = () => {
  const [patients, setPatients] = useState<PatientData[]>([]);
  const [selectedPatient, setSelectedPatient] = useState<PatientData | null>(null);
  const [connected, setConnected] = useState(false);
  const [lastUpdate, setLastUpdate] = useState<Date | null>(null);
  const [useMockData, setUseMockData] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'queue' | 'name' | 'status' | 'time'>('queue');
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [showStats, setShowStats] = useState(true);

  // คำนวณสถิติ
  const stats: QueueStats = useMemo(() => {
    const currentPatients = useMockData ? mockPatients : patients;
    return {
      total: currentPatients.length,
      active: currentPatients.filter(p => p.status === 'active').length,
      inactive: currentPatients.filter(p => p.status === 'inactive').length,
      submitted: currentPatients.filter(p => p.status === 'submitted').length,
      averageWaitTime: 15 // นาที
    };
  }, [patients, useMockData]);

  useEffect(() => {
    const socket = getSocket();

    socket.on('connect', () => {
      console.log('✅ Connected to server');
      setConnected(true);
      socket.emit('get-all-patients');
    });

    socket.on('disconnect', () => {
      console.log('❌ Disconnected from server');
      setConnected(false);
    });

    socket.on('all-patients', (allPatients: PatientData[]) => {
      setPatients(allPatients);
      if (allPatients.length > 0 && !selectedPatient) {
        setSelectedPatient(allPatients[0]);
      }
    });

    socket.on('patient-update', (data: PatientData) => {
      setPatients(prev => {
        const exists = prev.some(p => p.id === data.id);
        if (exists) {
          return prev.map(p => p.id === data.id ? data : p);
        } else {
          return [...prev, data];
        }
      });
      setLastUpdate(new Date());
      
      if (selectedPatient?.id === data.id) {
        setSelectedPatient(data);
      }
    });

    socket.on('patient-submit', (data: PatientData) => {
      setPatients(prev => prev.map(p => p.id === data.id ? data : p));
      setLastUpdate(new Date());
      if (selectedPatient?.id === data.id) {
        setSelectedPatient(data);
      }
    });

    socket.on('typing-start', (patientId: string) => {
      setPatients(prev => prev.map(p => 
        p.id === patientId ? { ...p, isTyping: true } : p
      ));
    });

    socket.on('typing-stop', (patientId: string) => {
      setPatients(prev => prev.map(p => 
        p.id === patientId ? { ...p, isTyping: false } : p
      ));
    });

    socket.on('patients-list-update', (allPatients: PatientData[]) => {
      setPatients(allPatients);
    });

    return () => {
      socket.off('connect');
      socket.off('disconnect');
      socket.off('all-patients');
      socket.off('patient-update');
      socket.off('patient-submit');
      socket.off('typing-start');
      socket.off('typing-stop');
      socket.off('patients-list-update');
    };
  }, [selectedPatient]);

  // ฟังก์ชัน refresh
  const handleRefresh = useCallback(() => {
    setIsRefreshing(true);
    const socket = getSocket();
    socket.emit('get-all-patients');
    setTimeout(() => setIsRefreshing(false), 1000);
  }, []);

  // ฟังก์ชัน export
  const handleExport = useCallback(() => {
    const dataToExport = useMockData ? mockPatients : patients;
    const csv = [
      ['Queue', 'Name', 'Status', 'Phone', 'Email', 'Last Update', 'Progress'].join(','),
      ...dataToExport.map(p => [
        p.queueNumber || '',
        `${p.firstName} ${p.lastName}`,
        p.status,
        p.phoneNumber,
        p.email,
        new Date(p.lastUpdated).toLocaleString(),
        `${p.completedFields || 0}/${p.totalFields || 13}`
      ].join(','))
    ].join('\n');

    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `queue-export-${new Date().toISOString()}.csv`;
    a.click();
  }, [patients, useMockData]);

  // กรองและเรียงข้อมูล
  const filteredAndSortedPatients = useMemo(() => {
    let current = useMockData ? mockPatients : patients;
    
    // ค้นหา
    if (searchTerm) {
      current = current.filter(p => 
        p.firstName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        p.lastName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        p.phoneNumber.includes(searchTerm) ||
        p.email.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }
    
    // กรองตามสถานะ
    if (filterStatus !== 'all') {
      current = current.filter(p => p.status === filterStatus);
    }
    
    // เรียงลำดับ
    return [...current].sort((a, b) => {
      switch (sortBy) {
        case 'queue':
          return (a.queueNumber || 999) - (b.queueNumber || 999);
        case 'name':
          return `${a.firstName} ${a.lastName}`.localeCompare(`${b.firstName} ${b.lastName}`);
        case 'status':
          return a.status.localeCompare(b.status);
        case 'time':
          return b.lastUpdated - a.lastUpdated;
        default:
          return 0;
      }
    });
  }, [patients, useMockData, searchTerm, filterStatus, sortBy]);

  // ฟังก์ชัน helper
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
      case 'submitted': return 'ส่งข้อมูลแล้ว ✓';
      default: return 'ไม่ทราบสถานะ';
    }
  };

  const getTimeAgo = (timestamp: number) => {
    const minutes = Math.floor((Date.now() - timestamp) / 60000);
    if (minutes < 1) return 'เมื่อสักครู่';
    if (minutes === 1) return '1 นาทีที่แล้ว';
    if (minutes < 60) return `${minutes} นาทีที่แล้ว`;
    const hours = Math.floor(minutes / 60);
    if (hours === 1) return '1 ชั่วโมงที่แล้ว';
    return `${hours} ชั่วโมงที่แล้ว`;
  };

  const getFormProgress = (patient: PatientData) => {
    const completed = patient.completedFields || 
      Object.entries(patient).filter(([key, value]) => {
        if (key === 'gender' && value === 'prefer-not-to-say') return false;
        if (key.startsWith('emergency')) return value && value !== '';
        return value && value !== '';
      }).length;
    const total = patient.totalFields || 13;
    return Math.round((completed / total) * 100);
  };

  // Render waiting state
  if (filteredAndSortedPatients.length === 0 && !useMockData) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-blue-900 p-4 md:p-8">
        <div className="max-w-7xl mx-auto">
          {/* Header */}
          <div className="bg-white/10 backdrop-blur-lg rounded-2xl shadow-2xl p-6 mb-6 border border-white/20">
            <div className="flex justify-between items-center">
              <div className="flex items-center gap-4">
                <div>
                  <h1 className="text-2xl md:text-3xl font-bold text-white flex items-center gap-2">
                    <span>👁️</span> Staff Monitoring Dashboard
                  </h1>
                  <p className="text-blue-200">Real-time patient queue monitoring</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <div className={`w-2 h-2 rounded-full ${connected ? 'bg-green-400 animate-pulse' : 'bg-red-400'}`} />
                <span className="text-sm text-white/80">{connected ? 'Connected' : 'Disconnected'}</span>
              </div>
            </div>
          </div>

          {/* Waiting State */}
          <div className="bg-white/5 backdrop-blur-lg rounded-2xl p-12 border border-white/10 text-center">
            <div className="animate-bounce mb-6">
              <span className="text-8xl">👨‍⚕️</span>
            </div>
            
            <h2 className="text-3xl font-bold text-white mb-3">Waiting for Patients</h2>
            <p className="text-blue-200 text-lg mb-8">No patients in queue yet</p>
            
            {!connected && (
              <div className="mb-8 p-4 bg-red-500/20 border border-red-500/30 rounded-xl inline-block">
                <div className="flex items-center gap-3 text-red-300">
                  <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse"></div>
                  <p className="text-sm font-medium">Disconnected from server. Reconnecting...</p>
                </div>
              </div>
            )}

            <button
              onClick={() => setUseMockData(true)}
              className="px-8 py-4 bg-gradient-to-r from-blue-600 to-purple-600 text-white font-semibold rounded-xl shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-200 flex items-center justify-center gap-2 mx-auto"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
              </svg>
              <span>View Sample Queue (3 Patients)</span>
            </button>

            <p className="text-sm text-white/40 mt-4">
              Click to see a preview of how the queue will look with patients
            </p>
          </div>
        </div>
      </div>
    );
  }

  const displayPatients = useMockData ? mockPatients : filteredAndSortedPatients;
  const displaySelected = selectedPatient || displayPatients[0];

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-blue-900 p-4 md:p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="bg-white/10 backdrop-blur-lg rounded-2xl shadow-2xl p-6 mb-6 border border-white/20">
          <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
            <div className="flex items-center gap-4">
              <div>
                <h1 className="text-2xl md:text-3xl font-bold text-white flex items-center gap-2">
                  <span>👁️</span> Staff Monitoring Dashboard
                </h1>
                <p className="text-blue-200">
                  {useMockData ? '📊 Sample Data Preview' : `👥 ${displayPatients.length} patients in queue`}
                </p>
              </div>
            </div>
            
            {/* Header Actions */}
            <div className="flex items-center gap-3 flex-wrap">
              {useMockData && (
                <div className="px-3 py-1 bg-yellow-500/20 text-yellow-300 rounded-full text-sm border border-yellow-500/30 flex items-center gap-1">
                  <button
                    onClick={() => {
                      setUseMockData(false);
                      setSelectedPatient(null);
                      setSearchTerm('');
                      setFilterStatus('all');
                    }}
                    className="ml-2 text-yellow-300/60 hover:text-yellow-300"
                  >
                    Staff Dashboard
                  </button>
                </div>
              )}
              
              {/* Refresh Button */}
              <button
                onClick={handleRefresh}
                disabled={isRefreshing}
                className="px-3 py-2 bg-white/10 hover:bg-white/20 rounded-lg transition-colors"
                title="Refresh"
              >
                <svg className={`w-5 h-5 text-white ${isRefreshing ? 'animate-spin' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
              </button>

              {/* Export Button */}
              <button
                onClick={handleExport}
                className="px-3 py-2 bg-white/10 hover:bg-white/20 rounded-lg transition-colors"
                title="Export to CSV"
              >
                <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                </svg>
              </button>

              {/* Connection Status */}
              <div className="flex items-center gap-2 px-3 py-2 bg-white/10 rounded-lg">
                <div className={`w-2 h-2 rounded-full ${connected ? 'bg-green-400 animate-pulse' : 'bg-red-400'}`} />
                <span className="text-sm text-white/80">{connected ? 'Connected' : 'Disconnected'}</span>
              </div>

              {lastUpdate && (
                <span className="text-xs text-white/40">
                  Last: {lastUpdate.toLocaleTimeString()}
                </span>
              )}
            </div>
          </div>

          {/* Stats Cards */}
          {showStats && (
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mt-6">
              <div className="bg-blue-500/20 p-4 rounded-lg">
                <p className="text-blue-300 text-sm">Total</p>
                <p className="text-2xl font-bold text-white">{stats.total}</p>
              </div>
              <div className="bg-green-500/20 p-4 rounded-lg">
                <p className="text-green-300 text-sm">Active</p>
                <p className="text-2xl font-bold text-white">{stats.active}</p>
              </div>
              <div className="bg-gray-500/20 p-4 rounded-lg">
                <p className="text-gray-300 text-sm">Inactive</p>
                <p className="text-2xl font-bold text-white">{stats.inactive}</p>
              </div>
              <div className="bg-blue-500/20 p-4 rounded-lg">
                <p className="text-blue-300 text-sm">Submitted</p>
                <p className="text-2xl font-bold text-white">{stats.submitted}</p>
              </div>
              <div className="bg-purple-500/20 p-4 rounded-lg">
                <p className="text-purple-300 text-sm">Avg. Wait</p>
                <p className="text-2xl font-bold text-white">{stats.averageWaitTime}m</p>
              </div>
            </div>
          )}
        </div>

        {/* Search and Filter Bar */}
        <div className="bg-white/5 backdrop-blur-lg rounded-xl p-4 mb-6 border border-white/10">
          <div className="flex flex-col md:flex-row gap-4">
            {/* Search */}
            <div className="flex-1 relative">
              <svg className="w-5 h-5 text-white/40 absolute left-3 top-1/2 transform -translate-y-1/2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
              <input
                type="text"
                placeholder="ค้นหาผู้ป่วย..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 bg-white/10 border border-white/20 rounded-lg text-white placeholder-white/40 focus:outline-none focus:border-blue-500"
              />
            </div>

            {/* Filter by Status */}
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="px-4 py-2 bg-white/10 border border-white/20 rounded-lg text-white focus:outline-none focus:border-blue-500"
            >
              <option value="all">ทั้งหมด</option>
              <option value="active">กำลังกรอก</option>
              <option value="inactive">หยุดกรอก</option>
              <option value="submitted">ส่งแล้ว</option>
            </select>

            {/* Sort by */}
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="px-4 py-2 bg-white/10 border border-white/20 rounded-lg text-white focus:outline-none focus:border-blue-500"
            >
              <option value="queue">เรียงตามคิว</option>
              <option value="time">เรียงตามเวลา</option>
              <option value="name">เรียงตามชื่อ</option>
              <option value="status">เรียงตามสถานะ</option>
            </select>

            {/* Toggle Stats */}
            <button
              onClick={() => setShowStats(!showStats)}
              className={`px-4 py-2 rounded-lg transition-colors ${
                showStats ? 'bg-blue-600' : 'bg-white/10 hover:bg-white/20'
              }`}
            >
              {showStats ? 'Hide Stats' : 'Show Stats'}
            </button>
          </div>
        </div>

        {/* Main Content */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Queue List */}
          <div className="lg:col-span-1">
            <div className="bg-white/10 backdrop-blur-lg rounded-xl p-4 border border-white/20">
              <h3 className="text-lg font-semibold text-white mb-4 flex items-center justify-between">
                <span className="flex items-center gap-2">
                  <span>👥</span> Patient Queue
                </span>
                <span className="text-sm bg-white/20 px-2 py-1 rounded-full">
                  {displayPatients.length}
                </span>
              </h3>

              <div className="space-y-2 max-h-[600px] overflow-y-auto custom-scrollbar">
                {displayPatients.map((patient) => {
                  const progress = getFormProgress(patient);
                  const isSelected = selectedPatient?.id === patient.id;
                  
                  return (
                    <button
                      key={patient.id}
                      onClick={() => setSelectedPatient(patient)}
                      className={`w-full text-left p-4 rounded-xl transition-all relative ${
                        isSelected
                          ? 'bg-blue-600/30 border-2 border-blue-500'
                          : 'bg-white/5 hover:bg-white/10 border border-white/10'
                      }`}
                    >
                      {/* Submitted Badge */}
                      {patient.status === 'submitted' && (
                        <div className="absolute -top-2 -right-2 bg-blue-500 text-white text-xs px-2 py-1 rounded-full shadow-lg">
                          ✅ ส่งแล้ว
                        </div>
                      )}

                      {/* Header */}
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-white">
                            {patient.queueNumber && `#${patient.queueNumber}`} {patient.firstName} {patient.lastName}
                          </span>
                          <div className={`w-2 h-2 rounded-full ${getStatusColor(patient.status)} ${
                            patient.status === 'active' ? 'animate-pulse' : ''
                          }`} />
                        </div>
                        <span className="text-xs text-white/40">
                          ID: {patient.id.slice(0, 4)}
                        </span>
                      </div>

                      {/* Status and Time */}
                      <div className="flex items-center justify-between text-xs mb-2">
                        <div className="flex items-center gap-2">
                          <span className={`px-2 py-0.5 rounded-full ${
                            patient.status === 'active' ? 'bg-green-500/20 text-green-300' :
                            patient.status === 'inactive' ? 'bg-gray-500/20 text-gray-300' :
                            'bg-blue-500/20 text-blue-300'
                          }`}>
                            {getStatusText(patient.status)}
                          </span>
                          {patient.isTyping && patient.status === 'active' && (
                            <span className="text-green-400 animate-pulse text-xs">
                              กำลังพิมพ์...
                            </span>
                          )}
                        </div>
                        <span className="text-white/40">
                          {getTimeAgo(patient.lastUpdated)}
                        </span>
                      </div>

                      {/* Progress Bar */}
                      <div className="mt-2">
                        <div className="flex justify-between text-xs text-white/40 mb-1">
                          <span>ความคืบหน้า</span>
                          <span>{progress}%</span>
                        </div>
                        <div className="h-1.5 bg-white/10 rounded-full overflow-hidden">
                          <div 
                            className={`h-full transition-all duration-500 ${
                              patient.status === 'submitted' 
                                ? 'bg-gradient-to-r from-blue-500 to-purple-500'
                                : 'bg-gradient-to-r from-green-500 to-blue-500'
                            }`}
                            style={{ width: `${progress}%` }}
                          />
                        </div>
                      </div>

                      {/* Contact Info Preview */}
                      <div className="mt-2 text-xs text-white/40 flex items-center gap-2">
                        <span>{patient.phoneNumber}</span>
                        <span>•</span>
                        <span className="truncate">{patient.email}</span>
                      </div>
                    </button>
                  );
                })}

                {displayPatients.length === 0 && (
                  <div className="text-center py-8 text-white/40">
                    <p>ไม่พบผู้ป่วย</p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Patient Details */}
          <div className="lg:col-span-2">
            {displaySelected ? (
              <div className="bg-white/10 backdrop-blur-lg rounded-xl p-6 border border-white/20">
                {/* Submitted Banner */}
                {displaySelected.status === 'submitted' && (
                  <div className="bg-blue-500/20 border border-blue-500/30 rounded-lg p-4 mb-6 flex items-center gap-3">
                    <div className="w-10 h-10 bg-blue-500 rounded-full flex items-center justify-center">
                      <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                      </svg>
                    </div>
                    <div>
                      <p className="text-blue-300 font-medium">✓ ผู้ป่วยส่งข้อมูลแล้ว</p>
                      <p className="text-sm text-blue-300/60">
                        เมื่อ {displaySelected.submittedAt ? new Date(displaySelected.submittedAt).toLocaleString('th-TH') : ''}
                      </p>
                    </div>
                  </div>
                )}

                {/* Patient Header */}
                <div className="flex items-start justify-between mb-6">
                  <div>
                    <div className="flex items-center gap-3 mb-2">
                      <h2 className="text-2xl font-bold text-white">
                        {displaySelected.firstName} {displaySelected.lastName}
                      </h2>
                      <StatusIndicator 
                        status={displaySelected.status} 
                        lastUpdated={displaySelected.lastUpdated}
                      />
                      {displaySelected.isTyping && displaySelected.status === 'active' && (
                        <span className="text-green-400 animate-pulse text-sm">
                          กำลังพิมพ์...
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-4 text-sm">
                      <p className="text-blue-200">Patient ID: {displaySelected.id}</p>
                      {displaySelected.queueNumber && (
                        <p className="text-blue-200">Queue #{displaySelected.queueNumber}</p>
                      )}
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-white/40 text-sm">เข้าคิวเมื่อ</p>
                    <p className="text-white">
                      {new Date(displaySelected.lastUpdated).toLocaleString('th-TH')}
                    </p>
                  </div>
                </div>

                {/* Progress Detail */}
                <div className="bg-white/5 rounded-lg p-4 mb-6">
                  <h3 className="text-blue-300 text-sm font-medium mb-3 flex items-center gap-2">
                    <span>📊</span> ความคืบหน้าฟอร์ม
                  </h3>
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-white/60">กรอกข้อมูลแล้ว</span>
                      <span className="text-white font-medium">
                        {displaySelected.completedFields || 0}/{displaySelected.totalFields || 13} ฟิลด์
                      </span>
                    </div>
                    <div className="h-2 bg-white/10 rounded-full overflow-hidden">
                      <div 
                        className={`h-full transition-all duration-500 ${
                          displaySelected.status === 'submitted' 
                            ? 'bg-gradient-to-r from-blue-500 to-purple-500'
                            : 'bg-gradient-to-r from-green-500 to-blue-500'
                        }`}
                        style={{ width: `${getFormProgress(displaySelected)}%` }}
                      />
                    </div>
                    <p className="text-xs text-white/40 text-right">
                      {getFormProgress(displaySelected)}% complete
                    </p>
                  </div>
                </div>

                {/* Info Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Personal Info */}
                  <div className="bg-white/5 rounded-lg p-4">
                    <h3 className="text-blue-300 text-sm font-medium mb-3 flex items-center gap-2">
                      <span>👤</span> ข้อมูลส่วนตัว
                    </h3>
                    <div className="space-y-2">
                      <p className="text-white">
                        <span className="text-white/40">ชื่อ-นามสกุล:</span>{' '}
                        {displaySelected.firstName} {displaySelected.middleName} {displaySelected.lastName}
                      </p>
                      <p className="text-white">
                        <span className="text-white/40">เพศ:</span>{' '}
                        {displaySelected.gender === 'male' ? 'ชาย' :
                         displaySelected.gender === 'female' ? 'หญิง' :
                         displaySelected.gender === 'other' ? 'อื่นๆ' : 'ไม่ระบุ'}
                      </p>
                      <p className="text-white">
                        <span className="text-white/40">วันเกิด:</span>{' '}
                        {new Date(displaySelected.dateOfBirth).toLocaleDateString('th-TH')}
                      </p>
                      <p className="text-white">
                        <span className="text-white/40">สัญชาติ:</span> {displaySelected.nationality}
                      </p>
                      <p className="text-white">
                        <span className="text-white/40">ศาสนา:</span> {displaySelected.religion || '-'}
                      </p>
                    </div>
                  </div>

                  {/* Contact Info */}
                  <div className="bg-white/5 rounded-lg p-4">
                    <h3 className="text-blue-300 text-sm font-medium mb-3 flex items-center gap-2">
                      <span>📞</span> ข้อมูลติดต่อ
                    </h3>
                    <div className="space-y-2">
                      <p className="text-white">
                        <span className="text-white/40">เบอร์โทร:</span> {displaySelected.phoneNumber}
                      </p>
                      <p className="text-white">
                        <span className="text-white/40">อีเมล:</span> {displaySelected.email}
                      </p>
                      <p className="text-white">
                        <span className="text-white/40">ภาษา:</span> {displaySelected.preferredLanguage}
                      </p>
                      <p className="text-white">
                        <span className="text-white/40">ที่อยู่:</span> {displaySelected.address}
                      </p>
                      <p className="text-white">
                        <span className="text-white/40">รหัสไปรษณีย์:</span> {displaySelected.postalCode}
                      </p>
                      <p className="text-white">
                        <span className="text-white/40">จังหวัด:</span> {displaySelected.province}
                      </p>
                    </div>
                  </div>

                  {/* Emergency Contact */}
                  {displaySelected.emergencyContact && (
                    <div className="md:col-span-2 bg-white/5 rounded-lg p-4">
                      <h3 className="text-blue-300 text-sm font-medium mb-3 flex items-center gap-2">
                        <span>🚨</span> ผู้ติดต่อฉุกเฉิน
                      </h3>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <p className="text-white">
                          <span className="text-white/40">ชื่อ:</span> {displaySelected.emergencyContact.name}
                        </p>
                        <p className="text-white">
                          <span className="text-white/40">ความสัมพันธ์:</span> {displaySelected.emergencyContact.relationship}
                        </p>
                        {displaySelected.emergencyContact.phone && (
                          <p className="text-white">
                            <span className="text-white/40">เบอร์โทร:</span> {displaySelected.emergencyContact.phone}
                          </p>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {/* Action Buttons */}
                <div className="flex gap-3 mt-6 pt-4 border-t border-white/10">
                  <button
                    onClick={() => window.print()}
                    className="px-4 py-2 bg-white/10 hover:bg-white/20 text-white rounded-lg transition-colors flex items-center gap-2"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
                    </svg>
                    พิมพ์
                  </button>
                  <button
                    onClick={() => {
                      navigator.clipboard.writeText(JSON.stringify(displaySelected, null, 2));
                      alert('คัดลอกข้อมูลแล้ว');
                    }}
                    className="px-4 py-2 bg-white/10 hover:bg-white/20 text-white rounded-lg transition-colors flex items-center gap-2"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2v-1M8 5a2 2 0 002 2h2a2 2 0 002-2M8 5a2 2 0 012-2h2a2 2 0 012 2m0 0h2a2 2 0 012 2v3m2 4H10m0 0l3-3m-3 3l3 3" />
                    </svg>
                    คัดลอก
                  </button>
                </div>
              </div>
            ) : (
              <div className="bg-white/10 backdrop-blur-lg rounded-xl p-12 border border-white/20 text-center">
                <span className="text-6xl mb-4 block">👈</span>
                <p className="text-white/60 text-lg">เลือกผู้ป่วยจากคิวเพื่อดูรายละเอียด</p>
              </div>
            )}
          </div>
        </div>
      </div>

      <style jsx>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 6px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: rgba(255,255,255,0.1);
          border-radius: 6px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: rgba(255,255,255,0.3);
          border-radius: 6px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: rgba(255,255,255,0.5);
        }
      `}</style>
    </div>
  );
};

export default StaffView;