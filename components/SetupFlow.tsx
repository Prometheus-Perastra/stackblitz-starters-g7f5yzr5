'use client';

import React, { useState } from 'react';
import { Building2, ShieldCheck, ChevronRight, Users, Briefcase } from 'lucide-react';

export type UserRole = 'agent' | 'agency_owner';

interface SetupFlowProps {
  onComplete: (role: UserRole) => void;
}

export default function SetupFlow({ onComplete }: SetupFlowProps) {
  const [userRole, setUserRole] = useState<UserRole | ''>('');
  const [legalAccepted, setLegalAccepted] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!userRole) {
      setError('Please select your professional role to configure the workspace.');
      return;
    }
    if (!legalAccepted) {
      setError('You must accept the EU Data Processing Agreement to proceed.');
      return;
    }
    setError('');
    onComplete(userRole as UserRole);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-slate-100 flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-lg">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-blue-600 shadow-lg shadow-blue-600/30 mb-4">
            <Building2 className="w-8 h-8 text-white" strokeWidth={2.2} />
          </div>
          <h1 className="text-3xl font-bold text-slate-900 tracking-tight">AgencyMatch Pro</h1>
          <p className="text-slate-500 mt-2 text-sm leading-relaxed max-w-sm mx-auto">
            Configure your GDPR-compliant real estate matchmaking workspace
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Step 1: Role Selection */}
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200/60">
            <div className="flex items-center gap-2 mb-1">
              <span className="text-xs font-bold text-blue-600 tracking-wider">STEP 1</span>
              <div className="flex-1 h-px bg-slate-200" />
            </div>
            <h2 className="text-lg font-bold text-slate-900 mb-1.5">Select Workspace Context</h2>
            <p className="text-sm text-slate-500 mb-4 leading-relaxed">
              This configures your dashboard variables, commission structures, and permission scopes.
            </p>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setUserRole('agent')}
                className={`flex flex-col items-center gap-2 p-4 rounded-xl border-2 transition-all duration-200 ${
                  userRole === 'agent'
                    ? 'border-blue-500 bg-blue-50 shadow-sm'
                    : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                }`}
              >
                <Users
                  className={`w-7 h-7 ${userRole === 'agent' ? 'text-blue-600' : 'text-slate-400'}`}
                  strokeWidth={2}
                />
                <span
                  className={`text-sm font-semibold ${
                    userRole === 'agent' ? 'text-blue-700' : 'text-slate-600'
                  }`}
                >
                  Licensed Agent
                </span>
              </button>

              <button
                type="button"
                onClick={() => setUserRole('agency_owner')}
                className={`flex flex-col items-center gap-2 p-4 rounded-xl border-2 transition-all duration-200 ${
                  userRole === 'agency_owner'
                    ? 'border-blue-500 bg-blue-50 shadow-sm'
                    : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                }`}
              >
                <Briefcase
                  className={`w-7 h-7 ${userRole === 'agency_owner' ? 'text-blue-600' : 'text-slate-400'}`}
                  strokeWidth={2}
                />
                <span
                  className={`text-sm font-semibold ${
                    userRole === 'agency_owner' ? 'text-blue-700' : 'text-slate-600'
                  }`}
                >
                  Agency Owner
                </span>
              </button>
            </div>
          </div>

          {/* Step 2: GDPR Consent */}
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200/60">
            <div className="flex items-center gap-2 mb-1">
              <span className="text-xs font-bold text-blue-600 tracking-wider">STEP 2</span>
              <div className="flex-1 h-px bg-slate-200" />
            </div>
            <h2 className="text-lg font-bold text-slate-900 mb-1.5 flex items-center gap-2">
              EU Data Sovereignty
              <ShieldCheck className="w-5 h-5 text-emerald-500" />
            </h2>
            <p className="text-sm text-slate-500 mb-4 leading-relaxed">
              By initializing, you confirm all data processing and cloud storage resides within EU
              territory constraints under GDPR Article 6.
            </p>

            <label
              htmlFor="legalCheckbox"
              className="flex items-start gap-3 cursor-pointer group"
            >
              <div className="relative flex-shrink-0 mt-0.5">
                <input
                  id="legalCheckbox"
                  type="checkbox"
                  checked={legalAccepted}
                  onChange={(e) => setLegalAccepted(e.target.checked)}
                  className="w-5 h-5 rounded border-2 border-slate-300 text-blue-600 focus:ring-2 focus:ring-blue-500 focus:ring-offset-1 cursor-pointer transition-all"
                />
              </div>
              <span className="text-sm text-slate-700 font-medium leading-relaxed group-hover:text-slate-900 transition-colors">
                I accept the EU Data Processing Addendum (DPA) guidelines and consent to processing
                personal data for real estate matchmaking purposes.
              </span>
            </label>
          </div>

          {/* Error */}
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-xl px-4 py-3 flex items-start gap-2">
              <span className="font-medium">{error}</span>
            </div>
          )}

          {/* Launch */}
          <button
            type="submit"
            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-4 rounded-xl shadow-lg shadow-blue-600/25 transition-all duration-200 flex items-center justify-center gap-2 group"
          >
            Initialize Matchmaking Node
            <ChevronRight className="w-5 h-5 group-hover:translate-x-0.5 transition-transform" />
          </button>
        </form>
      </div>
    </div>
  );
}
