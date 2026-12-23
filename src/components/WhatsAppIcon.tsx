import React from 'react';

interface WhatsAppIconProps {
  className?: string;
}

export const WhatsAppIcon: React.FC<WhatsAppIconProps> = ({
  className = 'h-4 w-4',
}) => {
  return (
    <span
      aria-hidden="true"
      className={`ozaas-whatsapp-icon ${className}`}
    />
  );
};
