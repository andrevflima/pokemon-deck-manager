import React, { useMemo } from 'react';
import { calculateSharedInventoryMatrix } from '../utils/cardLogic';
import { getCardTypeColors } from '../utils/cardApi';
import { RefreshCw, CheckCircle2, AlertTriangle, Layers, Info, Box, Users, ArrowDownLeft, ArrowUpRight } from 'lucide-react';

export default function SharedCardsMatrix({ decks, collection, matchingMode, loans = [] }) {
  const sharedCards = useMemo(() => {
    return calculateSharedInventoryMatrix(decks, collection, matchingMode, loans);
  }, [decks, collection, matchingMode, loans]);

  const multiDeckCards = useMemo(() => {
    return sharedCards.filter(c => c.deckCount >= 1);
  }, [sharedCards]);

  if (decks.length === 0) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-16 text-center animate-fadeIn">
        <div className="glass-panel max-w-md mx-auto p-10 rounded-2xl flex flex-col items-center justify-center space-y-4">
          <RefreshCw className="w-12 h-12 text-purple-400" />
          <h3 className="text-xl font-bold text-slate-200">Nenhum Deck Cadastrado</h3>
          <p className="text-sm text-slate-400">
            Cadastre pelo menos 2 decks para visualizar o painel inteligente de reaproveitamento e compartilhamento de cartas!
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 space-y-6 animate-fadeIn">
      
      {/* Cabeçalho */}
      <div>
        <h2 className="text-2xl font-bold text-slate-100 flex items-center gap-2">
          <RefreshCw className="w-6 h-6 text-purple-400" />
          Painel de Reaproveitamento & Localização de Cartas
        </h2>
        <p className="text-slate-400 text-sm mt-1">
          Análise de compartilhamento de estoque físico, empréstimos e status de decks montados/desmontados.
        </p>
      </div>

      {/* Caixa Informativa */}
      <div className="glass-panel p-4 rounded-2xl border border-purple-500/30 bg-purple-950/20 flex items-start gap-3">
        <Info className="w-5 h-5 text-purple-400 shrink-0 mt-0.5" />
        <div className="text-xs text-purple-200 space-y-1">
          <p className="font-semibold text-purple-300">Como funciona o cálculo de estoque e localização:</p>
          <p>
            • <strong>Disponíveis em mãos</strong> = Suas cartas físicas + Empréstimos recebidos de terceiros - Suas cartas emprestadas a terceiros.
          </p>
          <p>
            • <strong>Decks Montados vs Desmontados</strong>: Decks marcados como <strong className="text-slate-200 font-mono">Desmontados</strong> liberam 100% das suas cartas de volta para a pasta/gaveta, ficando disponíveis para jogar qualquer outro deck sem transferências!
          </p>
        </div>
      </div>

      {/* Tabela / Grid de Reaproveitamento */}
      <div className="space-y-4">
        {multiDeckCards.map((card, idx) => {
          const typeStyle = getCardTypeColors(card.category, card.name);

          return (
            <div
              key={idx}
              className={`glass-panel p-5 rounded-2xl border transition-all ${
                card.canPlayAnyDeck
                  ? 'border-emerald-900/40 bg-slate-900/60'
                  : 'border-amber-900/40 bg-amber-950/10'
              }`}
            >
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                
                {/* Nome & Detalhes */}
                <div className="space-y-2">
                  <div className="flex items-center space-x-2 flex-wrap">
                    <span className={`px-2 py-0.5 text-[10px] font-bold rounded border ${typeStyle.badge}`}>
                      {card.set} {card.number}
                    </span>
                    <span className="text-xs text-slate-400">{card.category}</span>
                    <span className="px-2 py-0.5 text-[10px] font-bold rounded-full bg-purple-500/20 text-purple-300 border border-purple-500/30">
                      Usada em {card.deckCount} deck(s)
                    </span>
                  </div>

                  <h3 className="text-lg font-bold text-white">{card.name}</h3>

                  {/* Lista de Decks Utilizando e Status de Montado / Desmontado */}
                  <div className="flex items-center gap-2 flex-wrap pt-1">
                    {card.decksUsing.map((d, i) => (
                      <span
                        key={i}
                        className={`px-2 py-1 rounded-lg border text-xs flex items-center gap-1.5 ${
                          d.isAssembled
                            ? 'bg-slate-950 border-slate-800 text-slate-300'
                            : 'bg-slate-900 border-slate-700/60 text-slate-400 italic'
                        }`}
                      >
                        <Layers className="w-3 h-3 text-indigo-400" />
                        <span>{d.deckName}:</span>
                        <strong className="text-white font-mono">{d.requiredCount}x</strong>
                        <span className={`text-[9px] px-1 rounded ${d.isAssembled ? 'bg-emerald-950 text-emerald-300' : 'bg-slate-800 text-slate-400'}`}>
                          {d.isAssembled ? 'Montado' : 'Desmontado'}
                        </span>
                      </span>
                    ))}
                  </div>

                  {/* Detalhes de Empréstimos se houver */}
                  {(card.totalBorrowed > 0 || card.totalLent > 0) && (
                    <div className="flex items-center gap-2 text-xs pt-1">
                      {card.totalBorrowed > 0 && (
                        <span className="text-teal-300 font-medium flex items-center gap-1">
                          <ArrowDownLeft className="w-3.5 h-3.5" /> +{card.totalBorrowed} emprestada(s) por terceiros
                        </span>
                      )}
                      {card.totalLent > 0 && (
                        <span className="text-amber-300 font-medium flex items-center gap-1">
                          <ArrowUpRight className="w-3.5 h-3.5" /> -{card.totalLent} emprestada(s) para terceiros
                        </span>
                      )}
                    </div>
                  )}
                </div>

                {/* Métricas de Cobertura */}
                <div className="flex items-center gap-4 bg-slate-950/80 p-4 rounded-xl border border-slate-800/80 shrink-0">
                  <div className="text-center px-2">
                    <span className="text-[10px] text-slate-400 block font-semibold">Em Mãos</span>
                    <span className="text-xl font-extrabold text-amber-400 font-mono">
                      {card.effectiveAvailable}x
                    </span>
                    <span className="text-[9px] text-slate-500 block">({card.physicalOwned} minhas)</span>
                  </div>

                  <div className="h-8 w-px bg-slate-800" />

                  <div className="text-center px-2">
                    <span className="text-[10px] text-slate-400 block font-semibold">Máx em 1 Deck</span>
                    <span className="text-xl font-extrabold text-white font-mono">
                      {card.maxSingleDeckDemand}x
                    </span>
                  </div>

                  <div className="h-8 w-px bg-slate-800" />

                  {/* Status de Cobertura */}
                  <div className="px-2">
                    {card.canPlayAnyDeck ? (
                      <div className="flex flex-col items-center">
                        <span className="flex items-center gap-1 px-3 py-1 rounded-lg bg-emerald-500/20 text-emerald-300 text-xs font-bold border border-emerald-500/40">
                          <CheckCircle2 className="w-4 h-4" /> 100% Coberto p/ Qualquer Deck
                        </span>
                      </div>
                    ) : (
                      <div className="flex flex-col items-center">
                        <span className="flex items-center gap-1 px-3 py-1 rounded-lg bg-amber-500/20 text-amber-300 text-xs font-bold border border-amber-500/40">
                          <AlertTriangle className="w-4 h-4" /> Faltam {card.missingForAnySingleDeck} físicas
                        </span>
                      </div>
                    )}
                  </div>
                </div>

              </div>
            </div>
          );
        })}
      </div>

    </div>
  );
}
