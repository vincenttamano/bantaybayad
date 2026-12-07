import React from 'react';

export default function Logo({ size = 40, className = '' }) {
  return (
    <div className={`relative inline-flex items-center justify-center ${className}`} style={{ width: size, height: size }}>
      <img
        src="/logo%20(2).png"
        alt=""
        width={size}
        height={size}
        className="object-contain"
      />
    </div>
  );
}
