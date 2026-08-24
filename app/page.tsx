'use client';

import React, { useState } from 'react';
import SetupFlow, { UserRole } from '@/components/SetupFlow';
import Dashboard from '@/components/Dashboard';

export default function Home() {
  const [isSetupComplete, setIsSetupComplete] = useState(false);
  const [userRole, setUserRole] = useState<UserRole>('agent');

  const handleSetupComplete = (role: UserRole) => {
    setUserRole(role);
    setIsSetupComplete(true);
  };

  const handleReconfigure = () => {
    setIsSetupComplete(false);
  };

  if (!isSetupComplete) {
    return <SetupFlow onComplete={handleSetupComplete} />;
  }

  return <Dashboard role={userRole} onReconfigure={handleReconfigure} />;
}
