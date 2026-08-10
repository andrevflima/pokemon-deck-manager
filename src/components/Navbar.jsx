import React from 'react';
import { Layers, Library, Sparkles, PlusCircle, RefreshCw, Database, Users } from 'lucide-react';

export default function Navbar({ activeTab, setActiveTab, totalDecks, totalCollectionCards, totalLoans, matchingMode, setMatchingMode }) {
  return (
    <header className="sticky top-0 z-40 bg-slate-950/80 backdrop-blur-md border-b border-slate-800/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          
          {/* Logo & Titulo */}
          <div className="flex items-center space-x-3 cursor-pointer" onClick={() => setActiveTab('decks')}>
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-red-600 via-amber-500 to-yellow-400 p-0.5 shadow-lg shadow-red-500/20">
              <div className="w-full h-full bg-slate-950 rounded-[10px] flex items-center justify-center">
                <Sparkles className="w-5 h-5 text-amber-400 animate-pulse" />
              </div>
            </div>
            <div>
              <h1 className="text-lg font-bold bg-gradient-to-r from-red-400 via-amber-300 to-yellow-200 bg-clip-text text-transparent">
                PokéDeck Manager
              </h1>
              <p className="text-xs text-slate-400">Coleção & Importador PTCGL</p>
            </div>
          </div>

          {/* Navegação principal */}
          <nav className="flex items-center space-x-1 sm:space-x-2">
            <button
              onClick={() => setActiveTab('import')}
              className={`flex items-center space-x-2 px-3 py-2 rounded-lg text-sm font-medium transition-all ${
                activeTab === 'import'
                  ? 'bg-gradient-to-r from-red-600 to-amber-600 text-white shadow-lg shadow-red-600/30'
                  : 'text-slate-300 hover:bg-slate-800/60 hover:text-white'
              }`}
            >
              <PlusCircle className="w-4 h-4" />
              <span className="hidden md:inline">Importar Deck</span>
            </button>

            <button
              onClick={() => setActiveTab('decks')}
              className={`flex items-center space-x-2 px-3 py-2 rounded-lg text-sm font-medium transition-all ${
                activeTab === 'decks'
                  ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-lg shadow-blue-600/30'
                  : 'text-slate-300 hover:bg-slate-800/60 hover:text-white'
              }`}
            >
              <Layers className="w-4 h-4" />
              <span>Meus Decks</span>
              {totalDecks > 0 && (
                <span className="ml-1 px-1.5 py-0.5 text-xs rounded-full bg-slate-800 text-slate-300">
                  {totalDecks}
                </span>
              )}
            </button>

            <button
              onClick={() => setActiveTab('collection')}
              className={`flex items-center space-x-2 px-3 py-2 rounded-lg text-sm font-medium transition-all ${
                activeTab === 'collection'
                  ? 'bg-gradient-to-r from-amber-600 to-emerald-600 text-white shadow-lg shadow-amber-600/30'
                  : 'text-slate-300 hover:bg-slate-800/60 hover:text-white'
              }`}
            >
              <Library className="w-4 h-4" />
              <span>Minha Coleção</span>
              {totalCollectionCards > 0 && (
                <span className="ml-1 px-1.5 py-0.5 text-xs rounded-full bg-slate-800 text-slate-300">
                  {totalCollectionCards}
                </span>
              )}
            </button>

            <button
              onClick={() => setActiveTab('loans')}
              className={`flex items-center space-x-2 px-3 py-2 rounded-lg text-sm font-medium transition-all ${
                activeTab === 'loans'
                  ? 'bg-gradient-to-r from-teal-600 to-cyan-600 text-white shadow-lg shadow-teal-600/30'
                  : 'text-slate-300 hover:bg-slate-800/60 hover:text-white'
              }`}
            >
              <Users className="w-4 h-4" />
              <span>Empréstimos</span>
              {totalLoans > 0 && (
                <span className="ml-1 px-1.5 py-0.5 text-xs rounded-full bg-teal-900 text-teal-200 border border-teal-700">
                  {totalLoans}
                </span>
              )}
            </button>

            <button
              onClick={() => setActiveTab('shared')}
              className={`flex items-center space-x-2 px-3 py-2 rounded-lg text-sm font-medium transition-all ${
                activeTab === 'shared'
                  ? 'bg-gradient-to-r from-purple-600 to-pink-600 text-white shadow-lg shadow-purple-600/30'
                  : 'text-slate-300 hover:bg-slate-800/60 hover:text-white'
              }`}
            >
              <RefreshCw className="w-4 h-4" />
              <span className="hidden sm:inline">Reaproveitamento</span>
            </button>
          </nav>

          {/* Toggle de Modo de Correspondência */}
          <div className="hidden lg:flex items-center space-x-2 bg-slate-900 border border-slate-800 p-1 rounded-lg text-xs">
            <span className="text-slate-400 pl-2 flex items-center gap-1">
              <Database className="w-3.5 h-3.5 text-indigo-400" /> Modo:
            </span>
            <button
              onClick={() => setMatchingMode('flexible')}
              className={`px-2.5 py-1 rounded-md font-medium transition-colors ${
                matchingMode === 'flexible'
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
              title="Reconhece cartas pelo nome"
            >
              Flexível
            </button>
            <button
              onClick={() => setMatchingMode('exact')}
              className={`px-2.5 py-1 rounded-md font-medium transition-colors ${
                matchingMode === 'exact'
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
              title="Exige exatamente a mesma coleção e número"
            >
              Exato
            </button>
          </div>

        </div>
      </div>
    </header>
  );
}
