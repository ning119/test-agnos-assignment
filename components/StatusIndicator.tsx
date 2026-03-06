import React from 'react';

interface StatusIndicatorProps {
  status: 'active' | 'inactive' | 'submitted';
  lastUpdated?: number;
}

const StatusIndicator: React.FC<StatusIndicatorProps> = ({ status, lastUpdated }) => {
  const getStatusConfig = () => {
    switch (status) {
      case 'active':
        return {
          color: 'bg-green-500',
          text: 'Active',
          animation: 'animate-pulse',
          icon: '✏️'
        };
      case 'inactive':
        return {
          color: 'bg-gray-400',
          text: 'Inactive',
          animation: '',
          icon: '⏸️'
        };
      case 'submitted':
        return {
          color: 'bg-blue-500',
          text: 'Submitted',
          animation: '',
          icon: '✅'
        };
    }
  };

  const config = getStatusConfig();
  const timeAgo = lastUpdated ? new Date(lastUpdated).toLocaleTimeString() : '';

  return (
    <div className="flex items-center space-x-2 bg-white/80 backdrop-blur-sm px-3 py-1.5 rounded-full shadow-sm border border-gray-200">
      <div className="flex items-center space-x-1">
        <span className="text-sm">{config.icon}</span>
        <div className={`w-2 h-2 rounded-full ${config.color} ${config.animation}`} />
      </div>
      <span className="text-xs font-medium text-gray-700">{config.text}</span>
      {lastUpdated && (
        <span className="text-xs text-gray-400">• {timeAgo}</span>
      )}
    </div>
  );
};

export default StatusIndicator;