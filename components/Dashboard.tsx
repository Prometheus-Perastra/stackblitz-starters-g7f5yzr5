'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { supabase } from '@/lib/supabaseClient';
import { Buyer, Property, LOCATIONS } from '@/lib/types';
import { generateMatches, MatchResult } from '@/lib/matching';
import MatchCard from './MatchCard';
import AddBuyerModal from './AddBuyerModal';
import AddPropertyModal from './AddPropertyModal';
import ImportModal from './ImportModal';
import { UserRole } from './SetupFlow';
import {
  Building2,
  Users,
  Home,
  TrendingUp,
  Settings,
  UserPlus,
  HousePlus,
  Download,
  Loader2,
  Filter,
  ArrowDownWideNarrow,
  Sparkles,
  RefreshCw,
} from 'lucide-react';

interface DashboardProps {
  role: UserRole;
  onReconfigure: () => void;
}

type SortMode = 'score' | 'commission' | 'budget';

export default function Dashboard({ role, onReconfigure }: DashboardProps) {
  const [buyers, setBuyers] = useState<Buyer[]>([]);
  const [properties, setProperties] = useState<Property[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddBuyer, setShowAddBuyer] = useState(false);
  const [showAddProperty, setShowAddProperty] = useState(false);
  const [showImport, setShowImport] = useState(false);
  const [locationFilter, setLocationFilter] = useState<string>('');
  const [sortMode, setSortMode] = useState<SortMode>('score');
  const [minScore, setMinScore] = useState(50);
  const [refreshKey, setRefreshKey] = useState(0);

  const loadData = useCallback(async () => {
    setLoading(true);
    const [buyersRes, propsRes] = await Promise.all([
      supabase.from('buyers').select('*').order('created_at', { ascending: false }),
      supabase.from('properties').select('*').order('created_at', { ascending: false }),
    ]);
    if (buyersRes.data) setBuyers(buyersRes.data as Buyer[]);
    if (propsRes.data) setProperties(propsRes.data as Property[]);
    setLoading(false);
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData, refreshKey]);

  // Generate matches from loaded data
  const allMatches = useMemo(
    () => generateMatches(buyers, properties, 0),
    [buyers, properties],
  );

  // Apply filters and sorting
  const filteredMatches = useMemo(() => {
    let result = allMatches.filter((m) => m.score >= minScore);
    if (locationFilter) {
      result = result.filter(
        (m) =>
          m.property.location.toLowerCase() === locationFilter.toLowerCase() ||
          m.buyer.preferred_location.toLowerCase() === locationFilter.toLowerCase(),
      );
    }
    if (sortMode === 'score') {
      result = result.sort((a, b) => b.score - a.score);
    } else if (sortMode === 'commission') {
      result = result.sort((a, b) => b.projectedCommission - a.projectedCommission);
    } else {
      result = result.sort((a, b) => b.buyer.budget_max - a.buyer.budget_max);
    }
    return result;
  }, [allMatches, minScore, locationFilter, sortMode]);

  // Stats
  const stats = useMemo(() => {
    const totalCommission = filteredMatches.reduce((sum, m) => sum + m.projectedCommission, 0);
    const totalAgentSplit = filteredMatches.reduce((sum, m) => sum + m.agentSplit, 0);
    const highScoreMatches = filteredMatches.filter((m) => m.score >= 85).length;
    const gdprReady = filteredMatches.filter(
      (m) => m.buyer.gdpr_consent && m.property.gdpr_consent,
    ).length;
    const importedCount = properties.filter((p) => p.source_url).length;
    const duplicatesFound = properties.filter((p) => p.source_hash).length;
    return {
      totalMatches: filteredMatches.length,
      totalCommission,
      totalAgentSplit,
      highScoreMatches,
      gdprReady,
      importedCount,
    };
  }, [filteredMatches]);

  const handleIntroduce = async (match: MatchResult) => {
    const { error } = await supabase.from('matches').insert({
      buyer_id: match.buyer.id,
      property_id: match.property.id,
      match_score: match.score,
      status: 'introduced',
      projected_commission: match.projectedCommission,
      agent_split: match.agentSplit,
      introduced_at: new Date().toISOString(),
      notes: `Introduction generated via ${role === 'agent' ? 'Agent' : 'Agency Owner'} workspace.`,
    });
    if (error) {
      alert(`Failed to log introduction: ${error.message}`);
      return;
    }
    alert(
      `Match Introduced!\n\n` +
        `Buyer: ${match.buyer.name}\n` +
        `Property: ${match.property.title}\n` +
        `Score: ${match.score}/100\n` +
        `Commission: €${match.projectedCommission.toLocaleString('en-US', { maximumFractionDigits: 0 })}\n` +
        `Agent Split: €${match.agentSplit.toLocaleString('en-US', { maximumFractionDigits: 0 })}\n\n` +
        `Secure introduction logged to database.`,
    );
  };

  const handleReject = async (match: MatchResult) => {
    const { error } = await supabase.from('matches').insert({
      buyer_id: match.buyer.id,
      property_id: match.property.id,
      match_score: match.score,
      status: 'rejected',
      projected_commission: match.projectedCommission,
      agent_split: match.agentSplit,
      notes: 'Rejected by agent.',
    });
    if (error) {
      alert(`Failed to log rejection: ${error.message}`);
      return;
    }
    setRefreshKey((k) => k + 1);
  };

  const handleBuyerSaved = (buyer: Buyer) => {
    setBuyers((prev) => [buyer, ...prev]);
    setShowAddBuyer(false);
  };

  const handlePropertySaved = (property: Property) => {
    setProperties((prev) => [property, ...prev]);
    setShowAddProperty(false);
  };

  const handleImportSaved = (property: Property) => {
    setProperties((prev) => [property, ...prev]);
    setShowImport(false);
  };

  const handleCrossCheckAvailability = async () => {
    setLoading(true);
    const imported = properties.filter((p) => p.source_url);
    for (const prop of imported) {
      try {
        const apiUrl = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/import-listing`;
        const response = await fetch(apiUrl, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY}`,
          },
          body: JSON.stringify({ url: prop.source_url }),
        });
        if (response.ok) {
          const result = await response.json();
          if (result.success && result.data?.availability_text) {
            await supabase
              .from('properties')
              .update({
                availability_status: result.data.availability_text,
                availability_checked_at: new Date().toISOString(),
              })
              .eq('id', prop.id);
          }
        }
      } catch {
        // Skip individual failures
      }
    }
    setRefreshKey((k) => k + 1);
  };

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center shadow-sm shadow-blue-600/20">
                <Building2 className="w-5 h-5 text-white" strokeWidth={2.2} />
              </div>
              <div>
                <h1 className="text-lg font-bold text-slate-900 leading-tight">AgencyMatch Pro</h1>
                <p className="text-xs text-slate-500">
                  {role === 'agent' ? 'Agent Workspace' : 'Agency Owner Root'}
                </p>
              </div>
            </div>
            <button
              onClick={onReconfigure}
              className="flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-700 font-medium px-3 py-2 rounded-lg hover:bg-slate-100 transition-all"
            >
              <Settings className="w-4 h-4" />
              <span className="hidden sm:inline">Reconfigure</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6">
        {/* Stats Row */}
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-4 mb-6">
          <StatCard
            icon={<Sparkles className="w-5 h-5" />}
            label="Total Matches"
            value={stats.totalMatches.toString()}
            sub={`${stats.highScoreMatches} high-score`}
            color="blue"
          />
          <StatCard
            icon={<TrendingUp className="w-5 h-5" />}
            label="Est. Commission"
            value={`€${(stats.totalCommission / 1000).toFixed(1)}k`}
            sub={`€${(stats.totalAgentSplit / 1000).toFixed(1)}k agent split`}
            color="emerald"
          />
          <StatCard
            icon={<Users className="w-5 h-5" />}
            label="Active Buyers"
            value={buyers.length.toString()}
            sub={`${buyers.filter((b) => b.gdpr_consent).length} GDPR-ready`}
            color="amber"
          />
          <StatCard
            icon={<Home className="w-5 h-5" />}
            label="Listings"
            value={properties.length.toString()}
            sub={`${properties.filter((p) => p.gdpr_consent).length} GDPR-ready`}
            color="slate"
          />
          <StatCard
            icon={<Download className="w-5 h-5" />}
            label="Imported"
            value={stats.importedCount.toString()}
            sub="from external sites"
            color="violet"
          />
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap gap-3 mb-5">
          <button
            onClick={() => setShowAddBuyer(true)}
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm px-4 py-2.5 rounded-xl shadow-sm shadow-blue-600/20 transition-all"
          >
            <UserPlus className="w-4 h-4" />
            Add Buyer
          </button>
          <button
            onClick={() => setShowAddProperty(true)}
            className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm px-4 py-2.5 rounded-xl shadow-sm shadow-emerald-600/20 transition-all"
          >
            <HousePlus className="w-4 h-4" />
            Add Property
          </button>
          <button
            onClick={() => setShowImport(true)}
            className="flex items-center gap-2 bg-violet-600 hover:bg-violet-700 text-white font-semibold text-sm px-4 py-2.5 rounded-xl shadow-sm shadow-violet-600/20 transition-all"
          >
            <Download className="w-4 h-4" />
            Import from URL
          </button>
          {properties.some((p) => p.source_url) && (
            <button
              onClick={handleCrossCheckAvailability}
              disabled={loading}
              className="flex items-center gap-2 border border-slate-300 hover:bg-slate-100 text-slate-600 font-semibold text-sm px-4 py-2.5 rounded-xl transition-all disabled:opacity-50"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
              Cross-Check Availability
            </button>
          )}
        </div>

        {/* Filters Bar */}
        <div className="bg-white rounded-xl border border-slate-200/60 p-3 mb-5 flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1.5 text-sm font-semibold text-slate-600">
            <Filter className="w-4 h-4" />
            Filters
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-500">Location</span>
            <select
              value={locationFilter}
              onChange={(e) => setLocationFilter(e.target.value)}
              className="text-sm rounded-lg border border-slate-200 px-2.5 py-1.5 text-slate-700 focus:border-blue-400 focus:ring-2 focus:ring-blue-100 outline-none transition-all"
            >
              <option value="">All</option>
              {LOCATIONS.map((loc) => (
                <option key={loc} value={loc}>{loc}</option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-500">Min Score</span>
            <input
              type="range"
              min="0"
              max="100"
              value={minScore}
              onChange={(e) => setMinScore(parseInt(e.target.value))}
              className="w-24 accent-blue-600"
            />
            <span className="text-xs font-semibold text-slate-700 w-7">{minScore}</span>
          </div>

          <div className="flex items-center gap-2 ml-auto">
            <ArrowDownWideNarrow className="w-4 h-4 text-slate-400" />
            <span className="text-xs text-slate-500">Sort</span>
            <select
              value={sortMode}
              onChange={(e) => setSortMode(e.target.value as SortMode)}
              className="text-sm rounded-lg border border-slate-200 px-2.5 py-1.5 text-slate-700 focus:border-blue-400 focus:ring-2 focus:ring-blue-100 outline-none transition-all"
            >
              <option value="score">Match Score</option>
              <option value="commission">Commission</option>
              <option value="budget">Buyer Budget</option>
            </select>
          </div>
        </div>

        {/* Match Feed */}
        <div>
          <h2 className="text-lg font-bold text-slate-900 mb-4 flex items-center gap-2">
            Live Cross-Matches
            <span className="text-sm font-normal text-slate-400">({filteredMatches.length})</span>
          </h2>

          {loading ? (
            <div className="flex items-center justify-center py-20">
              <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
            </div>
          ) : filteredMatches.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200/60 p-12 text-center">
              <Sparkles className="w-10 h-10 text-slate-300 mx-auto mb-3" />
              <h3 className="text-base font-semibold text-slate-700 mb-1">No matches yet</h3>
              <p className="text-sm text-slate-400 max-w-sm mx-auto">
                Add buyer profiles and property listings to generate cross-matches. Adjust filters if
                results are too narrow.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {filteredMatches.map((match, idx) => (
                <MatchCard
                  key={`${match.buyer.id}-${match.property.id}-${idx}`}
                  match={match}
                  onIntroduce={handleIntroduce}
                  onReject={handleReject}
                />
              ))}
            </div>
          )}
        </div>
      </main>

      {/* Modals */}
      {showAddBuyer && (
        <AddBuyerModal onClose={() => setShowAddBuyer(false)} onSaved={handleBuyerSaved} />
      )}
      {showAddProperty && (
        <AddPropertyModal onClose={() => setShowAddProperty(false)} onSaved={handlePropertySaved} />
      )}
      {showImport && (
        <ImportModal
          onClose={() => setShowImport(false)}
          onSaved={handleImportSaved}
          existingProperties={properties}
        />
      )}
    </div>
  );
}

function StatCard({
  icon,
  label,
  value,
  sub,
  color,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  sub: string;
  color: 'blue' | 'emerald' | 'amber' | 'slate' | 'violet';
}) {
  const colorMap = {
    blue: 'bg-blue-50 text-blue-600',
    emerald: 'bg-emerald-50 text-emerald-600',
    amber: 'bg-amber-50 text-amber-600',
    slate: 'bg-slate-100 text-slate-600',
    violet: 'bg-violet-50 text-violet-600',
  };
  return (
    <div className="bg-white rounded-xl border border-slate-200/60 p-4">
      <div className="flex items-center gap-2 mb-2">
        <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${colorMap[color]}`}>
          {icon}
        </div>
        <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">{label}</span>
      </div>
      <p className="text-2xl font-bold text-slate-900 leading-tight">{value}</p>
      <p className="text-xs text-slate-400 mt-0.5">{sub}</p>
    </div>
  );
}
