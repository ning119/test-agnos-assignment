'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';

export default function Home() {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) return null;

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-600 via-purple-600 to-pink-500">
      {/* Animated Background */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-white rounded-full mix-blend-multiply filter blur-xl opacity-70 animate-blob"></div>
        <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-yellow-300 rounded-full mix-blend-multiply filter blur-xl opacity-70 animate-blob animation-delay-2000"></div>
        <div className="absolute top-40 left-40 w-80 h-80 bg-pink-300 rounded-full mix-blend-multiply filter blur-xl opacity-70 animate-blob animation-delay-4000"></div>
      </div>

      {/* Content */}
      <div className="relative z-10 flex flex-col items-center justify-center min-h-screen px-4 text-center">
        <div className="max-w-4xl mx-auto">
          {/* Logo/Icon */}
          <div className="mb-8 animate-float">
            <div className="w-24 h-24 mx-auto bg-white/20 backdrop-blur-lg rounded-3xl shadow-2xl flex items-center justify-center">
              <span className="text-5xl">🏥</span>
            </div>
          </div>

          {/* Title */}
          <h1 className="text-5xl md:text-7xl font-bold text-white mb-6 animate-fade-in">
            Patient Care
            <span className="block text-3xl md:text-4xl mt-2 text-white/80">
              Real-time Monitoring System
            </span>
          </h1>

          {/* Description */}
          <p className="text-xl text-white/90 mb-12 max-w-2xl mx-auto animate-fade-in-up">
            A seamless real-time patient form and staff monitoring system. 
            Choose your role to get started.
          </p>

          {/* Role Selection Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-2xl mx-auto">
            {/* Patient Card */}
            <Link href="/patient" className="group">
              <div className="bg-white/10 backdrop-blur-lg rounded-2xl shadow-2xl p-8 border border-white/20 transform transition-all duration-300 hover:scale-105 hover:bg-white/20">
                <div className="text-6xl mb-4 group-hover:animate-bounce">👤</div>
                <h2 className="text-2xl font-bold text-white mb-2">Patient</h2>
                <p className="text-white/80 mb-4">Fill in your medical information</p>
                <div className="inline-flex items-center text-white/90 group-hover:text-white">
                  <span>Enter Form</span>
                  <svg className="w-5 h-5 ml-2 group-hover:translate-x-2 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </div>
              </div>
            </Link>

            {/* Staff Card */}
            <Link href="/staff" className="group">
              <div className="bg-white/10 backdrop-blur-lg rounded-2xl shadow-2xl p-8 border border-white/20 transform transition-all duration-300 hover:scale-105 hover:bg-white/20">
                <div className="text-6xl mb-4 group-hover:animate-bounce">👨‍⚕️</div>
                <h2 className="text-2xl font-bold text-white mb-2">Staff</h2>
                <p className="text-white/80 mb-4">Monitor patient information in real-time</p>
                <div className="inline-flex items-center text-white/90 group-hover:text-white">
                  <span>View Dashboard</span>
                  <svg className="w-5 h-5 ml-2 group-hover:translate-x-2 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </div>
              </div>
            </Link>
          </div>

          {/* Features */}
          <div className="mt-16 grid grid-cols-1 sm:grid-cols-3 gap-4 text-white/80">
            <div className="flex items-center justify-center gap-2">
              <span className="text-2xl">⚡</span>
              <span>Real-time Sync</span>
            </div>
            <div className="flex items-center justify-center gap-2">
              <span className="text-2xl">📱</span>
              <span>Responsive Design</span>
            </div>
            <div className="flex items-center justify-center gap-2">
              <span className="text-2xl">🔒</span>
              <span>Secure & Private</span>
            </div>
          </div>
        </div>
      </div>

      <style jsx global>{`
        @keyframes blob {
          0% { transform: translate(0px, 0px) scale(1); }
          33% { transform: translate(30px, -50px) scale(1.1); }
          66% { transform: translate(-20px, 20px) scale(0.9); }
          100% { transform: translate(0px, 0px) scale(1); }
        }
        .animate-blob {
          animation: blob 7s infinite;
        }
        .animation-delay-2000 {
          animation-delay: 2s;
        }
        .animation-delay-4000 {
          animation-delay: 4s;
        }
        @keyframes float {
          0% { transform: translateY(0px); }
          50% { transform: translateY(-20px); }
          100% { transform: translateY(0px); }
        }
        .animate-float {
          animation: float 6s ease-in-out infinite;
        }
        @keyframes fade-in {
          from { opacity: 0; transform: translateY(20px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .animate-fade-in {
          animation: fade-in 1s ease-out;
        }
        .animate-fade-in-up {
          animation: fade-in 1s ease-out 0.3s both;
        }
      `}</style>
    </div>
  );
}