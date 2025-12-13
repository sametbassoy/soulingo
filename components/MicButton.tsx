import React from 'react';

interface MicButtonProps {
  isRecording: boolean;
  onPress: () => void;
  disabled?: boolean;
}

export const MicButton: React.FC<MicButtonProps> = ({ isRecording, onPress, disabled }) => {
  return (
    <button
      onClick={onPress}
      disabled={disabled}
      className={`relative group flex items-center justify-center w-20 h-20 rounded-full transition-all duration-300 ${
        disabled ? 'opacity-50 cursor-not-allowed bg-gray-700' : 'hover:scale-105 active:scale-95'
      } ${isRecording ? 'bg-red-500' : 'bg-gradient-to-br from-indigo-500 to-purple-600'}`}
    >
      {/* Pulse Effect when recording */}
      {isRecording && (
        <span className="absolute w-full h-full rounded-full bg-red-500 animate-ping opacity-75"></span>
      )}
      
      {/* Icon */}
      <svg
        xmlns="http://www.w3.org/2000/svg"
        fill="none"
        viewBox="0 0 24 24"
        strokeWidth={2}
        stroke="currentColor"
        className="w-8 h-8 text-white z-10"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M12 18.75a6 6 0 006-6v-1.5m-6 7.5a6 6 0 01-6-6v-1.5m6 7.5v3.75m-3.75 0h7.5M12 15.75a3 3 0 01-3-3V4.5a3 3 0 116 0v8.25a3 3 0 01-3 3z"
        />
      </svg>
    </button>
  );
};