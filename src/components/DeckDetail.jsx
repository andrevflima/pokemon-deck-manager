import React, { useState, useMemo } from 'react';
import { analyzeDeckAgainstCollection } from '../utils/cardLogic';
import { copyToClipboard } from '../utils/clipboard';
import { getCardTypeColors } from '../utils/cardApi';
import { 
  ArrowLeft, CheckCircle2, AlertTriangle, XCircle, Plus, Minus, 
  Copy, Check, Filter, Box, Users, ArrowDownLeft, ArrowUpRight, MapPin, ArrowRightLeft 
} from 'lucide-react';

export default function DeckDetail({ 
  deck, 
  collectionMaps, 
  matchingMode, 
  loans = [],
  allDecks = [],
  onBack, 
  onUpdateCardQty, 
  onMarkAllOwned,
  onToggleDeckStatus,
  onLendDeck,
  onReturnDeck,
  onAddLoan
}) {
  const [cardFilter, setCardFilter] = useState('ALL'); // 'ALL' | 'ACTION_NEEDED' | 'MISSING_ONLY'
  const [copied, setCopied] = useState(false);
  
  // Prompt de Empréstimo por Carta
  const [activeLoanCard, setActiveLoanCard] = useState(null);
  const [loanType, setLoanType] = useState('borrowed'); // 'borrowed' | 'lent'
  const [loanPlayer, setLoanPlayer] = useState('');
  const [loanQty, setLoanQty] = useState(1);

  // Deck Lending Modal
  const [showLendDeckPrompt, setShowLendDeckPrompt] = useState(false);
  const [lendDeckPlayer, setLendDeckPlayer] = useState('');

  const isLent = deck.status === 'lent';
  const isAssembled = deck.status !== 'disassembled' && !isLent;

  const analysis = useMemo(() => {
    return analyzeDeckAgainstCollection(
      deck.cards || [],
      collectionMaps.exactMap,
      collectionMaps.nameMap,
      matchingMode,
      loans,
      allDecks,
      deck.id
    );
  }, [deck, collectionMaps, matchingMode, loans, allDecks]);

  const cardFilterCounts = useMemo(() => {
    let actionNeeded = 0;
    let missingOnly = 0;

    (analysis.cards || []).forEach(card => {
      const isMissing = card.status === 'MISSING' || card.status === 'PARTIAL' || card.missing > 0;
      const requiresTransfer = !card.canCoverFromBinderConcurrently || card.countFromOtherDecks > 0;

      if (isMissing) missingOnly++;
      if (isMissing || requiresTransfer) actionNeeded++;
    });

    return { actionNeeded, missingOnly };
  }, [analysis]);

  const groupedCards = useMemo(() => {
    const categories = { 'Pokémon': [], 'Treinador': [], 'Energia': [], 'Outros': [] };
    
    analysis.cards.forEach(card => {
      const isMissing = card.status === 'MISSING' || card.status === 'PARTIAL' || card.missing > 0;
      const requiresTransfer = !card.canCoverFromBinderConcurrently || card.countFromOtherDecks > 0;

      if (cardFilter === 'MISSING_ONLY' && !isMissing) return;
      if (cardFilter === 'ACTION_NEEDED' && (!isMissing && !requiresTransfer)) return;

      const cat = card.category || 'Outros';
      if (categories[cat]) {
        categories[cat].push(card);
      } else {
        categories['Outros'].push(card);
      }
    });

    return categories;
  }, [analysis, cardFilter]);

  const handleCopyPtcgl = async () => {
    const ok = await copyToClipboard(deck.rawExport || '');
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleConfirmAddCardLoan = (card) => {
    if (!loanPlayer.trim()) return alert('Informe o nome do jogador.');
    
    onAddLoan({
      cardKey: card.cardKey || `${card.set}-${card.number}`,
      cardName: card.name,
      set: card.set,
      number: card.number,
      type: loanType,
      playerName: loanPlayer.trim(),
      quantity: parseInt(loanQty, 10) || 1,
      deckId: deck.id
    });

    setActiveLoanCard(null);
    setLoanPlayer('');
    setLoanQty(1);
  };

  const handleConfirmLendDeck = () => {
    if (!lendDeckPlayer.trim()) return alert('Informe o nome do jogador.');
    onLendDeck(deck.id, lendDeckPlayer.trim(), deck.cards);
    setShowLendDeckPrompt(false);
    setLendDeckPlayer('');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 space-y-6 animate-fadeIn">
      
      {/* Voltar & Ações de Cabeçalho */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <button
          onClick={onBack}
          className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-sm font-medium transition-colors w-fit cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Voltar para Decks
        </button>

        <div className="flex items-center gap-3 flex-wrap">
          {/* Status do Deck: Montado / Desmontado / Emprestado */}
          {isLent ? (
            <button
              onClick={() => onReturnDeck(deck.id)}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-cyan-950 text-cyan-300 border border-cyan-700 hover:bg-emerald-950 hover:text-emerald-300 text-xs font-bold transition-all cursor-pointer shadow-md"
            >
              <ArrowRightLeft className="w-4 h-4" />
              Emprestado p/ {deck.lentToPlayer || 'Jogador'} (Clique para Receber)
            </button>
          ) : showLendDeckPrompt ? (
            <div className="flex items-center gap-1.5 bg-cyan-950 border border-cyan-800 p-1.5 rounded-xl text-xs">
              <input
                type="text"
                placeholder="Nome do jogador..."
                value={lendDeckPlayer}
                onChange={(e) => setLendDeckPlayer(e.target.value)}
                className="px-2 py-1 rounded bg-slate-900 text-white text-xs border border-slate-700 focus:outline-none"
              />
              <button
                onClick={handleConfirmLendDeck}
                className="px-3 py-1 bg-cyan-600 hover:bg-cyan-500 text-white font-bold rounded cursor-pointer"
              >
                Emprestar Deck
              </button>
              <button
                onClick={() => setShowLendDeckPrompt(false)}
                className="px-2 py-1 bg-slate-800 text-slate-400 font-bold rounded cursor-pointer"
              >
                X
              </button>
            </div>
          ) : (
            <button
              onClick={() => setShowLendDeckPrompt(true)}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-800 hover:bg-cyan-950 text-slate-300 hover:text-cyan-300 border border-slate-700 text-xs font-semibold transition-all cursor-pointer"
            >
              <Users className="w-4 h-4" />
              Emprestar este Deck
            </button>
          )}

          {!isLent && (
            <button
              onClick={() => onToggleDeckStatus(deck.id, isAssembled ? 'disassembled' : 'assembled')}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                isAssembled
                  ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40 shadow-md shadow-emerald-500/20'
                  : 'bg-slate-800 text-slate-400 border-slate-700 hover:text-white'
              }`}
            >
              <Box className="w-4 h-4" />
              Status: {isAssembled ? '🟢 MONTADO' : '⚪ DESMONTADO'}
            </button>
          )}

          <button
            onClick={() => onMarkAllOwned(deck.cards)}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs shadow-md transition-all cursor-pointer"
          >
            <CheckCircle2 className="w-4 h-4" />
            Marcar Todas como Possuídas (100%)
          </button>

          <button
            onClick={handleCopyPtcgl}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-medium text-xs border border-slate-700 transition-all cursor-pointer"
          >
            {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
            {copied ? 'Copiado!' : 'Exportar PTCGL'}
          </button>
        </div>
      </div>

      {/* Titulo do Deck & Sinalização Geral */}
      <div className="glass-panel p-6 rounded-2xl space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center space-x-3 flex-wrap gap-y-2">
              <h1 className="text-2xl font-bold text-white">{deck.name}</h1>
              
              {analysis.assemblyReadiness === 'CONCURRENT' ? (
                <span className="px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 text-xs font-bold flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" /> MONTÁVEL SIMULTANEAMENTE
                </span>
              ) : analysis.assemblyReadiness === 'WITH_TRANSFERS' ? (
                <span className="px-3 py-1 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/40 text-xs font-bold flex items-center gap-1">
                  <ArrowRightLeft className="w-3.5 h-3.5" /> REQUER TRANSFERÊNCIAS
                </span>
              ) : (
                <span className="px-3 py-1 rounded-full bg-red-500/20 text-red-300 border border-red-500/40 text-xs font-bold flex items-center gap-1">
                  <XCircle className="w-3.5 h-3.5" /> FALTAM {analysis.totalMissing} CARTAS
                </span>
              )}
            </div>

            <p className="text-xs text-slate-400 mt-1">
              Composição: {analysis.totalRequired} cartas totais • Status: <strong className={isLent ? 'text-cyan-300' : isAssembled ? 'text-emerald-400' : 'text-slate-400'}>{isLent ? `Emprestado para ${deck.lentToPlayer}` : isAssembled ? 'Montado nas sleeves' : 'Desmontado no fichário'}</strong>
            </p>
          </div>

          <div className="flex items-center gap-4">
            <div className="text-right">
              <span className="text-xs text-slate-400 block font-semibold">Livres no Fichário</span>
              <span className="text-xl font-extrabold text-emerald-400 font-mono">
                {analysis.totalLooseInBinderForDeck} / {analysis.totalRequired}
              </span>
            </div>
            <div className="text-right">
              <span className="text-xs text-slate-400 block font-semibold">Possuo na Coleção</span>
              <span className="text-xl font-extrabold text-amber-400 font-mono">
                {analysis.totalOwnedForDeck} / {analysis.totalRequired}
              </span>
            </div>
          </div>
        </div>

        {/* Banner de Instrução de Transferências */}
        {analysis.transfersRequiredList.length > 0 && (
          <div className="p-3 bg-amber-950/40 border border-amber-500/40 rounded-xl space-y-1 text-xs text-amber-200">
            <span className="font-bold flex items-center gap-1.5 text-amber-300">
              <MapPin className="w-4 h-4 text-amber-400" /> Para montar este deck, transfira as seguintes cartas:
            </span>
            <ul className="list-disc list-inside space-y-0.5 text-slate-300 font-mono">
              {analysis.transfersRequiredList.map((t, i) => (
                <li key={i}>
                  Retirar <strong className="text-white">{t.countNeeded}x {t.cardName}</strong> do deck <strong className="text-amber-300">"{t.fromDeckName}"</strong>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Progress Bar */}
        <div className="space-y-1">
          <div className="w-full h-3 bg-slate-900 rounded-full overflow-hidden border border-slate-800">
            <div
              className={`h-full transition-all duration-500 ${
                analysis.assemblyReadiness === 'CONCURRENT'
                  ? 'bg-emerald-500'
                  : analysis.assemblyReadiness === 'WITH_TRANSFERS'
                  ? 'bg-gradient-to-r from-amber-500 to-emerald-500'
                  : 'bg-red-500'
              }`}
              style={{ width: `${analysis.completionPercentage}%` }}
            />
          </div>
        </div>

        {/* Filtros de Exibição das Cartas */}
        <div className="flex items-center space-x-2 pt-2 flex-wrap gap-y-2">
          <span className="text-xs text-slate-400 font-semibold flex items-center gap-1">
            <Filter className="w-3.5 h-3.5 text-slate-400" /> Filtrar Cartas:
          </span>

          <button
            onClick={() => setCardFilter('ALL')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all cursor-pointer ${
              cardFilter === 'ALL'
                ? 'bg-slate-800 border-slate-700 text-white'
                : 'bg-slate-900/60 border-slate-800 text-slate-400 hover:text-white'
            }`}
          >
            Todas ({analysis.cards.length})
          </button>

          <button
            onClick={() => setCardFilter('ACTION_NEEDED')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all cursor-pointer flex items-center gap-1.5 ${
              cardFilter === 'ACTION_NEEDED'
                ? 'bg-amber-950/80 border-amber-500/60 text-amber-300 shadow-md shadow-amber-950/40'
                : 'bg-slate-900/60 border-slate-800 text-slate-400 hover:text-amber-300'
            }`}
          >
            <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
            Faltantes / Requer Transferência ({cardFilterCounts.actionNeeded})
          </button>

          <button
            onClick={() => setCardFilter('MISSING_ONLY')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all cursor-pointer flex items-center gap-1.5 ${
              cardFilter === 'MISSING_ONLY'
                ? 'bg-red-950/80 border-red-500/60 text-red-300 shadow-md shadow-red-950/40'
                : 'bg-slate-900/60 border-slate-800 text-slate-400 hover:text-red-300'
            }`}
          >
            <XCircle className="w-3.5 h-3.5 text-red-400" />
            Apenas Faltantes ({cardFilterCounts.missingOnly})
          </button>
        </div>
      </div>

      {/* Categorias (Pokémon, Treinador, Energia) */}
      <div className="space-y-8">
        {Object.entries(groupedCards).map(([category, cards]) => {
          if (cards.length === 0) return null;

          return (
            <div key={category} className="space-y-3">
              <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                <h2 className="text-lg font-bold text-slate-200 flex items-center gap-2">
                  <span>{category === 'Pokémon' ? '⚡' : category === 'Treinador' ? '🧪' : '💎'}</span>
                  {category} ({cards.reduce((sum, c) => sum + c.required, 0)}x)
                </h2>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {cards.map((card, idx) => {
                  const typeStyle = getCardTypeColors(card.category, card.name);

                  const isComplete = card.status === 'COMPLETE';
                  const isPartial = card.status === 'PARTIAL';
                  const isMissing = card.status === 'MISSING';

                  const ownedOfThisPrint = card.specificOwned ?? 0;

                  return (
                    <div
                      key={idx}
                      className={`glass-card p-4 rounded-xl border flex flex-col justify-between space-y-3 transition-all ${
                        card.canCoverFromBinderConcurrently
                          ? 'border-emerald-950/60 bg-emerald-950/10'
                          : isComplete
                          ? 'border-amber-500/30 bg-amber-950/10'
                          : 'border-red-500/30 bg-red-950/10'
                      }`}
                    >
                      {/* Linha Superior: Badges e Nome */}
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-1 flex-wrap">
                          <span className={`px-2 py-0.5 text-[10px] font-bold rounded border ${typeStyle.badge}`}>
                            {card.set} {card.number}
                          </span>

                          {/* Sinalização de Prontidão */}
                          {card.canCoverFromBinderConcurrently ? (
                            <span className="text-[10px] font-bold text-emerald-300 bg-emerald-500/20 px-2 py-0.5 rounded-md border border-emerald-500/40 flex items-center gap-1">
                              <CheckCircle2 className="w-3 h-3" /> LIVRE NO FICHÁRIO ({card.looseInBinder}/{card.required})
                            </span>
                          ) : isComplete ? (
                            <span className="text-[10px] font-bold text-amber-300 bg-amber-500/20 px-2 py-0.5 rounded-md border border-amber-500/40 flex items-center gap-1">
                              <ArrowRightLeft className="w-3 h-3" /> REQUER TRANSFERÊNCIA
                            </span>
                          ) : (
                            <span className="text-[10px] font-bold text-red-300 bg-red-500/20 px-2 py-0.5 rounded-md border border-red-500/40 flex items-center gap-1">
                              <XCircle className="w-3 h-3" /> PRECISO ({card.missing})
                            </span>
                          )}
                        </div>

                        <h4 className="font-semibold text-sm text-white truncate" title={card.name}>
                          {card.name}
                        </h4>

                        <div className="flex items-center space-x-3 text-xs font-mono">
                          <span className="text-slate-400">Requerido: <strong className="text-white">{card.required}x</strong></span>
                          <span className="text-emerald-400">Livres: <strong>{card.looseInBinder}x</strong></span>
                          <span className="text-slate-400">Edição: <strong className="text-amber-400">{ownedOfThisPrint}x</strong></span>
                        </div>

                        {/* Sinalizadores de Empréstimo */}
                        {(card.totalBorrowed > 0 || card.totalLent > 0) && (
                          <div className="space-y-1 text-[11px] pt-1 border-t border-slate-800/60">
                            {card.borrowedList.map((b, i) => (
                              <div key={i} className="flex items-center gap-1 text-teal-300 bg-teal-950/40 px-2 py-0.5 rounded border border-teal-800/40">
                                <ArrowDownLeft className="w-3 h-3 text-teal-400 shrink-0" />
                                <span>{b.quantity}x pegas emprestadas de <strong>{b.playerName}</strong></span>
                              </div>
                            ))}

                            {card.lentList.map((l, i) => (
                              <div key={i} className="flex items-center gap-1 text-amber-300 bg-amber-950/40 px-2 py-0.5 rounded border border-amber-800/40">
                                <ArrowUpRight className="w-3 h-3 text-amber-400 shrink-0" />
                                <span>{l.quantity}x minhas emprestadas para <strong>{l.playerName}</strong></span>
                              </div>
                            ))}
                          </div>
                        )}

                        {/* Localização das Cartas em Decks Montados vs Fichário */}
                        {card.inOtherAssembledDecks.length > 0 && (
                          <div className="text-[10px] text-slate-400 bg-slate-950 p-2 rounded-lg border border-slate-800 space-y-1">
                            <span className="font-semibold text-indigo-300 flex items-center gap-1">
                              <MapPin className="w-3 h-3" /> Localização das cópias:
                            </span>
                            {card.looseInBinder > 0 && (
                              <p className="text-emerald-300 font-mono">
                                • {card.looseInBinder}x disponível(is) livre no Fichário/Gaveta
                              </p>
                            )}
                            {card.inOtherAssembledDecks.map((d, i) => (
                              <p key={i} className="text-slate-300">
                                • {d.count}x guardada no Deck Montado <strong className="text-white">"{d.deckName}"</strong>
                              </p>
                            ))}
                            {card.looseInBinder < card.required && (
                              <p className="text-amber-300 font-semibold pt-0.5">
                                💡 Transfira {card.required - card.looseInBinder}x do deck "{card.inOtherAssembledDecks[0]?.deckName}" para montar este deck.
                              </p>
                            )}
                          </div>
                        )}
                      </div>

                      {/* Modal Rápido de Registrar Empréstimo para a Carta */}
                      {activeLoanCard === idx ? (
                        <div className="p-2 bg-slate-950 rounded-xl border border-teal-500/40 space-y-2 text-xs animate-fadeIn">
                          <div className="flex items-center justify-between text-[10px] font-bold">
                            <span className="text-teal-300">Registrar Empréstimo</span>
                            <button onClick={() => setActiveLoanCard(null)} className="text-slate-400 hover:text-white">X</button>
                          </div>
                          <div className="grid grid-cols-2 gap-1 text-[10px]">
                            <button
                              type="button"
                              onClick={() => setLoanType('borrowed')}
                              className={`py-1 rounded font-semibold ${loanType === 'borrowed' ? 'bg-teal-600 text-white' : 'bg-slate-800 text-slate-400'}`}
                            >
                              Peguei De
                            </button>
                            <button
                              type="button"
                              onClick={() => setLoanType('lent')}
                              className={`py-1 rounded font-semibold ${loanType === 'lent' ? 'bg-amber-600 text-white' : 'bg-slate-800 text-slate-400'}`}
                            >
                              Emprestei Para
                            </button>
                          </div>
                          <input
                            type="text"
                            placeholder="Nome do Jogador..."
                            value={loanPlayer}
                            onChange={(e) => setLoanPlayer(e.target.value)}
                            className="w-full px-2 py-1 bg-slate-900 text-white text-xs border border-slate-800 rounded focus:outline-none"
                          />
                          <div className="flex items-center justify-between">
                            <input
                              type="number"
                              min="1"
                              value={loanQty}
                              onChange={(e) => setLoanQty(parseInt(e.target.value, 10) || 1)}
                              className="w-16 px-2 py-0.5 bg-slate-900 text-white font-mono text-xs border border-slate-800 rounded"
                            />
                            <button
                              onClick={() => handleConfirmAddCardLoan(card)}
                              className="px-3 py-1 bg-teal-600 hover:bg-teal-500 text-white font-bold text-xs rounded cursor-pointer"
                            >
                              Salvar
                            </button>
                          </div>
                        </div>
                      ) : (
                        /* Botões Rápidos de Ação: Marcar Tenho / Preciso & Adicionar Empréstimo */
                        <div className="pt-2 border-t border-slate-800/80 space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <button
                              onClick={() => onUpdateCardQty(card, card.required)}
                              className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all flex items-center gap-1 cursor-pointer ${
                                isComplete
                                  ? 'bg-emerald-600 text-white shadow'
                                  : 'bg-slate-800 text-slate-300 hover:bg-emerald-950 hover:text-emerald-300 hover:border-emerald-500/40 border border-slate-700'
                              }`}
                              title="Marcar que possui todas as cópias na coleção própria"
                            >
                              <Check className="w-3.5 h-3.5" /> Tenho {card.required}
                            </button>

                            <div className="flex items-center space-x-1 bg-slate-950 p-1 rounded-lg border border-slate-800">
                              <button
                                onClick={() => onUpdateCardQty(card, Math.max(0, ownedOfThisPrint - 1))}
                                className="w-6 h-6 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 flex items-center justify-center transition-colors cursor-pointer"
                                title="Diminuir 1 na minha coleção própria desta edição"
                              >
                                <Minus className="w-3 h-3" />
                              </button>
                              <span className="font-mono text-xs font-bold text-white px-1">
                                {ownedOfThisPrint}
                              </span>
                              <button
                                onClick={() => onUpdateCardQty(card, ownedOfThisPrint + 1)}
                                className="w-6 h-6 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 flex items-center justify-center transition-colors cursor-pointer"
                                title="Aumentar 1 na minha coleção própria desta edição"
                              >
                                <Plus className="w-3 h-3" />
                              </button>
                            </div>
                          </div>

                          <button
                            onClick={() => setActiveLoanCard(idx)}
                            className="w-full py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-[11px] text-slate-400 hover:text-teal-300 font-medium transition-colors cursor-pointer flex items-center justify-center gap-1"
                          >
                            <Users className="w-3 h-3" /> Registrar Empréstimo desta Carta
                          </button>
                        </div>
                      )}

                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

    </div>
  );
}
