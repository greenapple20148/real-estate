
import React, { useState, useEffect, useRef } from 'react';
import { Property, SearchFilters } from './types';
import PropertyCard from './components/PropertyCard';
import PropertyModal from './components/PropertyModal';
import CompareModal from './components/CompareModal';
import ChatWidget from './components/ChatWidget';
import MapView from './components/MapView';
import { parseQueryWithAI, getSearchSuggestions } from './services/geminiService';
import { fetchListings, RepliersSearchParams } from './services/repliersService';

const App: React.FC = () => {
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('theme') as 'light' | 'dark' || 'dark';
    }
    return 'dark';
  });
  const [properties, setProperties] = useState<Property[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedProperty, setSelectedProperty] = useState<Property | null>(null);
  const [compareList, setCompareList] = useState<Property[]>([]);
  const [isCompareModalOpen, setIsCompareModalOpen] = useState(false);
  const [viewMode, setViewMode] = useState<'grid' | 'map'>('grid');
  const [searchQuery, setSearchQuery] = useState('');
  const [isAiSearching, setIsAiSearching] = useState(false);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [userCoords, setUserCoords] = useState<{ latitude: number; longitude: number } | undefined>();
  const lastProcessedQuery = useRef<string>('');
  
  const [filters, setFilters] = useState<SearchFilters>({
    query: '',
    minPrice: undefined,
    maxPrice: undefined
  });

  const suggestionsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    document.documentElement.className = theme;
    localStorage.setItem('theme', theme);
  }, [theme]);

  useEffect(() => {
    loadInitialData();
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setUserCoords({
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
          });
        },
        (error) => console.warn("Geolocation error:", error)
      );
    }
  }, []);

  const loadInitialData = async () => {
    setIsLoading(true);
    const data = await fetchListings({ resultsPerPage: 24 });
    setProperties(data);
    setIsLoading(false);
  };

  const handleAISearch = async (queryToUse?: string, force = false) => {
    const q = (queryToUse !== undefined ? queryToUse : searchQuery).trim();
    if (!force && q === lastProcessedQuery.current && properties.length > 0) return;
    
    lastProcessedQuery.current = q;
    setSearchQuery(q);
    setShowSuggestions(false);
    setIsAiSearching(true);
    setIsLoading(true);

    try {
      let params: RepliersSearchParams | null = null;
      if (q) {
        params = await parseQueryWithAI(q, userCoords);
      }

      const finalParams: RepliersSearchParams = {
        ...(params || (q ? { searchField: q } : {})),
        minPrice: filters.minPrice !== undefined ? filters.minPrice : params?.minPrice,
        maxPrice: filters.maxPrice !== undefined ? filters.maxPrice : params?.maxPrice,
        resultsPerPage: 40
      };

      const results = await fetchListings(finalParams);
      setProperties(results);
    } catch (e) {
      console.error(e);
    } finally {
      setIsAiSearching(false);
      setIsLoading(false);
    }
  };

  const handleMapSearch = async (lat: number, long: number) => {
    setIsLoading(true);
    try {
      const results = await fetchListings({
        lat,
        long,
        radius: 10, // 10km radius search
        resultsPerPage: 40
      });
      setProperties(results);
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(async () => {
      const trimmedQuery = searchQuery.trim();
      if (trimmedQuery.length >= 3 && !isAiSearching) {
        const fetched = await getSearchSuggestions(trimmedQuery, properties);
        setSuggestions(fetched);
        setShowSuggestions(fetched.length > 0);
      } else {
        setSuggestions([]);
        setShowSuggestions(false);
      }

      if (trimmedQuery.length >= 5 && trimmedQuery !== lastProcessedQuery.current) {
        handleAISearch(trimmedQuery);
      }
    }, 1200);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (suggestionsRef.current && !suggestionsRef.current.contains(event.target as Node)) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const toggleCompare = (property: Property) => {
    setCompareList(prev => {
      const exists = prev.find(p => p.id === property.id);
      if (exists) return prev.filter(p => p.id !== property.id);
      if (prev.length >= 4) return prev; // Limit to 4
      return [...prev, property];
    });
  };

  const clearSearch = () => {
    setSearchQuery('');
    setSuggestions([]);
    setShowSuggestions(false);
    lastProcessedQuery.current = '';
    loadInitialData();
  };

  const toggleTheme = () => setTheme(prev => prev === 'light' ? 'dark' : 'light');

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg-base)] text-[var(--text-main)] transition-colors duration-300">
      <nav className="glass-effect border-b border-[var(--border-color)] sticky top-0 z-30 transition-all">
        <div className="max-w-[1600px] mx-auto px-6 h-20 flex items-center justify-between">
          <div className="flex items-center gap-10">
            <div className="flex items-center gap-3 cursor-pointer group" onClick={() => window.location.reload()}>
              <div className="bg-emerald-500 p-2 rounded-xl shadow-lg shadow-emerald-500/20 group-hover:scale-110 transition-transform">
                <svg className="w-5 h-5 text-black" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
                </svg>
              </div>
              <span className="text-xl font-black tracking-tight text-[var(--text-main)] uppercase">Estate<span className="text-emerald-500">AI</span></span>
            </div>
            <div className="hidden lg:flex gap-8 text-[11px] font-black uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400">
              <a href="#" className="text-emerald-500 border-b-2 border-emerald-500 pb-7 -mb-7">Discover</a>
              <a href="#" className="hover:text-emerald-500 transition-colors">Portfolios</a>
              <a href="#" className="hover:text-emerald-500 transition-colors">Markets</a>
            </div>
          </div>
          
          <div className="flex items-center gap-4">
            <button 
              onClick={toggleTheme} 
              className="p-3 bg-slate-200 dark:bg-white/5 text-slate-700 dark:text-slate-300 rounded-xl hover:scale-105 transition-all border border-slate-300 dark:border-white/10"
              title={`Switch to ${theme === 'light' ? 'Dark' : 'Light'} Mode`}
            >
              {theme === 'light' ? (
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" /></svg>
              ) : (
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364-6.364l-.707.707M6.343 17.657l-.707.707M17.657 17.657l-.707-.707M6.343 6.343l-.707-.707M12 7a5 5 0 100 10 5 5 0 000-10z" /></svg>
              )}
            </button>
            <button className="text-xs font-black uppercase tracking-widest bg-slate-200 dark:bg-white/5 hover:bg-slate-300 dark:hover:bg-white/10 text-[var(--text-main)] px-6 py-3 rounded-xl transition-all border border-slate-300 dark:border-white/10">Sign In</button>
          </div>
        </div>
      </nav>

      <div className="bg-[var(--bg-base)] pt-12 pb-8 px-6 border-b border-[var(--border-color)]">
        <div className="max-w-4xl mx-auto flex flex-col gap-8">
          <div className="relative group" ref={suggestionsRef}>
            <div className="absolute inset-y-0 left-0 pl-7 flex items-center pointer-events-none">
              <svg className={`w-5 h-5 ${isAiSearching || isLoading ? 'text-emerald-400 animate-pulse' : 'text-slate-400 dark:text-slate-600'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>
            <input
              type="text"
              className="block w-full pl-16 pr-48 py-6 bg-white dark:bg-slate-900/50 border border-slate-200 dark:border-white/10 rounded-[2rem] text-lg font-bold text-[var(--text-main)] outline-none focus:border-emerald-500/50 shadow-sm dark:shadow-none transition-all"
              placeholder="Search by zip, city, or ask AI..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleAISearch(undefined, true)}
            />
            {searchQuery && (
              <button onClick={clearSearch} className="absolute right-40 inset-y-0 flex items-center px-4 text-slate-400 hover:text-emerald-500">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            )}
            <button onClick={() => handleAISearch(undefined, true)} className="absolute right-3 top-2.5 bottom-2.5 px-8 bg-emerald-500 text-black text-xs font-black uppercase tracking-widest rounded-[1.5rem] hover:bg-emerald-400 transition-all shadow-lg shadow-emerald-500/20">
              {isAiSearching ? 'Analysing...' : 'AI Search'}
            </button>
          </div>
        </div>
      </div>

      <main className="flex-1 flex overflow-hidden">
        <div className={`overflow-y-auto custom-scrollbar transition-all duration-500 ${viewMode === 'map' ? 'w-full md:w-[520px] border-r border-[var(--border-color)]' : 'w-full p-8'}`}>
          <div className="max-w-[1600px] mx-auto">
            <div className="flex justify-between items-center mb-10 px-4">
              <div>
                <h1 className="text-xl font-black text-[var(--text-main)] uppercase">{isLoading ? 'Scanning...' : `${properties.length} Active Listings`}</h1>
              </div>
              <div className="flex bg-slate-200 dark:bg-slate-900/50 p-1.5 rounded-2xl border border-slate-300 dark:border-white/10">
                <button onClick={() => setViewMode('grid')} className={`px-6 py-2.5 rounded-xl text-[10px] font-black uppercase transition-all ${viewMode === 'grid' ? 'bg-emerald-500 text-black shadow-md' : 'text-slate-500 dark:text-slate-400 hover:text-emerald-500'}`}>Gallery</button>
                <button onClick={() => setViewMode('map')} className={`px-6 py-2.5 rounded-xl text-[10px] font-black uppercase transition-all ${viewMode === 'map' ? 'bg-emerald-500 text-black shadow-md' : 'text-slate-500 dark:text-slate-400 hover:text-emerald-500'}`}>Map</button>
              </div>
            </div>

            {isLoading ? (
              <div className="grid gap-8 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {[1, 2, 3, 4].map(i => <div key={i} className="bg-slate-200 dark:bg-slate-900/50 rounded-3xl h-[450px] animate-pulse border border-slate-300 dark:border-white/5" />)}
              </div>
            ) : (
              <div className={`grid gap-8 pb-20 ${viewMode === 'grid' ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4' : 'grid-cols-1'}`}>
                {properties.map(p => (
                  <PropertyCard 
                    key={p.id} 
                    property={p} 
                    onClick={setSelectedProperty} 
                    onCompare={() => toggleCompare(p)}
                    isComparing={compareList.some(item => item.id === p.id)}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
        <div className={`flex-1 relative transition-all duration-700 ${viewMode === 'map' ? 'block' : 'hidden lg:block opacity-20 grayscale pointer-events-none'}`}>
          <MapView 
            properties={properties} 
            onPropertyClick={setSelectedProperty} 
            theme={theme} 
            isLoading={isLoading}
            userCoords={userCoords}
            onAreaSearch={handleMapSearch}
          />
        </div>
      </main>

      {compareList.length > 0 && (
        <div className="fixed bottom-32 left-1/2 -translate-x-1/2 z-40 animate-in slide-in-from-bottom-8 duration-500">
          <div className="glass-effect px-6 py-4 rounded-full shadow-2xl flex items-center gap-6 border-emerald-500/30">
            <div className="flex -space-x-3">
              {compareList.map(p => (
                <div key={p.id} className="w-10 h-10 rounded-full border-2 border-[var(--bg-base)] overflow-hidden bg-slate-300 dark:bg-slate-800">
                  <img src={p.images[0]} className="w-full h-full object-cover" alt="" />
                </div>
              ))}
            </div>
            <span className="text-xs font-black uppercase tracking-widest text-[var(--text-main)]">
              {compareList.length} {compareList.length === 1 ? 'Property' : 'Properties'} Selected
            </span>
            <div className="flex items-center gap-3">
              <button 
                onClick={() => setCompareList([])}
                className="text-[10px] font-black uppercase text-slate-500 hover:text-emerald-500 transition-colors"
              >
                Clear
              </button>
              <button 
                onClick={() => setIsCompareModalOpen(true)}
                className="bg-emerald-500 text-black text-[10px] font-black uppercase tracking-widest px-6 py-2.5 rounded-full hover:bg-emerald-400 transition-all shadow-lg shadow-emerald-500/20"
              >
                Compare Now
              </button>
            </div>
          </div>
        </div>
      )}

      <ChatWidget coords={userCoords} />
      <PropertyModal property={selectedProperty} onClose={() => setSelectedProperty(null)} />
      <CompareModal 
        properties={compareList} 
        isOpen={isCompareModalOpen} 
        onClose={() => setIsCompareModalOpen(false)}
        onRemove={toggleCompare}
      />
    </div>
  );
};

export default App;
