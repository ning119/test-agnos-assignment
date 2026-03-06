import React from 'react';
import { UseFormRegister } from 'react-hook-form';

interface FormFieldProps {
  label: string;
  name: string;
  type?: string;
  required?: boolean;
  register: UseFormRegister<any>;
  error?: string;
  options?: { value: string; label: string }[];
  placeholder?: string;
  rows?: number;
}

const FormField: React.FC<FormFieldProps> = ({
  label,
  name,
  type = 'text',
  required = false,
  register,
  error,
  options,
  placeholder,
  rows
}) => {
  const baseInputClass = "w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all duration-200 bg-white/90 backdrop-blur-sm";
  const errorClass = error ? "border-red-500 bg-red-50" : "border-gray-300 hover:border-gray-400";

  // ลงทะเบียน field กับ react-hook-form
  const registration = register(name, { required });

  if (type === 'select' && options) {
    return (
      <div className="mb-4">
        <label className="block text-sm font-semibold text-gray-700 mb-1">
          {label}
          {required && <span className="text-red-500 ml-1">*</span>}
        </label>
        <select
          {...registration}
          className={`${baseInputClass} ${errorClass}`}
        >
          <option value="">Select {label}</option>
          {options.map(option => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        {error && (
          <p className="text-red-500 text-xs mt-1 animate-fadeIn">{error}</p>
        )}
      </div>
    );
  }

  if (type === 'textarea') {
    return (
      <div className="mb-4">
        <label className="block text-sm font-semibold text-gray-700 mb-1">
          {label}
          {required && <span className="text-red-500 ml-1">*</span>}
        </label>
        <textarea
          {...registration}
          placeholder={placeholder}
          rows={rows || 3}
          className={`${baseInputClass} ${errorClass} resize-none`}
        />
        {error && (
          <p className="text-red-500 text-xs mt-1 animate-fadeIn">{error}</p>
        )}
      </div>
    );
  }

  return (
    <div className="mb-4">
      <label className="block text-sm font-semibold text-gray-700 mb-1">
        {label}
        {required && <span className="text-red-500 ml-1">*</span>}
      </label>
      <input
        {...registration}
        type={type}
        placeholder={placeholder}
        className={`${baseInputClass} ${errorClass}`}
      />
      {error && (
        <p className="text-red-500 text-xs mt-1 animate-fadeIn">{error}</p>
      )}
    </div>
  );
};

export default FormField;