import React, { useState, useMemo } from 'react';
import { getCardTypeColors } from '../utils/cardApi';
import { 
  Users, Plus, Minus, Trash2, ArrowDownLeft, ArrowUpRight, Check, X, Search, 
  Layers, Eye, CheckSquare, Square, RefreshCw, Box
} from 'lucide-react';

export default function LoansView({ 
  loans = [], 
  decks = [],
  onAddLoan, 
  onDeleteLoan, 
  onPartialReturnLoan,
  onBulkReturnLoans,
  onReturnDeck
}) {
  const [showAddModal, setShowAddModal] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  // Modal para Inspecionar Deck Emprestado
  const [inspectingDeck, setInspectingDeck] = useState(null);
  const [deckReturnQtyMap, setDeckReturnQtyMap] = useState({}); // loanId -> quantity to return
  const [selectedDeckLoanIds, setSelectedDeckLoanIds] = useState([]);

  // Seleção Múltipla para Devolução em Lote de Cartas Individuais
  const [selectedLoanIds, setSelectedLoanIds] = useState([]);
  const [partialQtys, setPartialQtys] = useState({}); // loanId -> quantity

  // Form State para Novo Empréstimo
  const [loanType, setLoanType] = useState('borrowed');
  const [cardName, setCardName] = useState('');
  const [setCode, setSetCode] = useState('SVI');
  const [collectorNumber, setCollectorNumber] = useState('001');
  const [playerName, setPlayerName] = useState('');
  const [quantity, setQuantity] = useState(1);

  const safeLoans = useMemo(() => Array.isArray(loans) ? loans.filter(Boolean) : [], [loans]);
  const safeDecks = useMemo(() => Array.isArray(decks) ? decks.filter(Boolean) : [], [decks]);

  const handleSaveLoan = (e) => {
    e.preventDefault();
    if (!cardName.trim()) return alert('Por favor, informe o nome da carta.');
    if (!playerName.trim()) return alert('Por favor, informe o nome do jogador.');

    if (onAddLoan) {
      onAddLoan({
        type: loanType,
        cardName: cardName.trim(),
        set: setCode.trim().toUpperCase(),
        number: collectorNumber.trim(),
        playerName: playerName.trim(),
        quantity: parseInt(quantity, 10) || 1
      });
    }

    setCardName('');
    setPlayerName('');
    setQuantity(1);
    setShowAddModal(false);
  };

  // Filtrar Decks Emprestados
  const lentDecks = useMemo(() => {
    return safeDecks.filter(d => d && d.status === 'lent');
  }, [safeDecks]);

  // Filtrar Empréstimos Individuais (por busca)
  const filteredLoans = useMemo(() => {
    return safeLoans.filter(l => {
      if (!l) return false;
      const matchCard = (l.cardName || '').toLowerCase().includes((searchTerm || '').toLowerCase());
      const matchPlayer = (l.playerName || '').toLowerCase().includes((searchTerm || '').toLowerCase());
      return matchCard || matchPlayer;
    });
  }, [safeLoans, searchTerm]);

  const borrowedLoans = useMemo(() => filteredLoans.filter(l => l && l.type === 'borrowed'), [filteredLoans]);
  const lentLoans = useMemo(() => filteredLoans.filter(l => l && l.type === 'lent'), [filteredLoans]);

  // Handlers para Devolução em Lote de Cartas Individuais
  const toggleSelectLoan = (loanId) => {
    if (selectedLoanIds.includes(loanId)) {
      setSelectedLoanIds(selectedLoanIds.filter(id => id !== loanId));
    } else {
      setSelectedLoanIds([...selectedLoanIds, loanId]);
    }
  };

  const handleBulkReturn = () => {
    if (selectedLoanIds.length === 0) return;
    const items = selectedLoanIds.map(id => ({
      loanId: id,
      returnQty: partialQtys[id] || null
    }));
    if (onBulkReturnLoans) onBulkReturnLoans(items);
    setSelectedLoanIds([]);
  };

  // Obter empréstimos de um deck inspecionado
  const deckLoansForInspecting = useMemo(() => {
    if (!inspectingDeck) return [];
    return safeLoans.filter(l => l && l.deckId === inspectingDeck.id);
  }, [inspectingDeck, safeLoans]);

  const handleReturnInspectingDeckPartial = () => {
    if (selectedDeckLoanIds.length === 0) return;
    const items = selectedDeckLoanIds.map(id => ({
      loanId: id,
      returnQty: deckReturnQtyMap[id] || null
    }));
    if (onBulkReturnLoans) onBulkReturnLoans(items);
    setSelectedDeckLoanIds([]);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 space-y-8 animate-fadeIn">
      
      {/* Cabeçalho */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-100 flex items-center gap-2">
            <Users className="w-6 h-6 text-teal-400" />
            Gerenciamento de Empréstimos & Decks
          </h2>
          <p className="text-slate-400 text-sm mt-1">
            Controle devoluções parciais, devoluções em lote e decks inteiros emprestados.
          </p>
        </div>

        <button
          onClick={() => setShowAddModal(true)}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-teal-600 to-cyan-600 hover:from-teal-500 hover:to-cyan-500 text-white font-semibold text-xs shadow-lg shadow-teal-600/30 transition-all cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Registrar Novo Empréstimo Solto
        </button>
      </div>

      {/* Seção 0: Decks Emprestados Inteiros */}
      {lentDecks.length > 0 && (
        <div className="glass-panel p-6 rounded-2xl border border-cyan-500/40 bg-cyan-950/20 space-y-4">
          <div className="flex items-center justify-between border-b border-cyan-800/60 pb-3">
            <h3 className="text-lg font-bold text-cyan-300 flex items-center gap-2">
              <Layers className="w-5 h-5 text-cyan-400" />
              Decks Inteiros Emprestados ({lentDecks.length})
            </h3>
            <span className="text-xs text-cyan-200">
              Você pode abrir o deck para devolver cartas específicas ou o deck completo!
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {lentDecks.map(deck => {
              const deckLoans = safeLoans.filter(l => l && l.deckId === deck.id);
              const remainingCardsCount = deckLoans.reduce((sum, l) => sum + (l.quantity || 1), 0);

              return (
                <div
                  key={deck.id}
                  className="bg-slate-900/90 p-4 rounded-xl border border-cyan-500/40 space-y-3 flex flex-col justify-between"
                >
                  <div className="space-y-1">
                    <span className="px-2 py-0.5 text-[10px] font-bold rounded bg-cyan-500/20 text-cyan-300 border border-cyan-500/40">
                      EMPRESTADO P/ {deck.lentToPlayer || 'Jogador'}
                    </span>
                    <h4 className="font-bold text-base text-white">{deck.name}</h4>
                    <p className="text-xs text-slate-400">
                      Cartas ainda emprestadas: <strong className="text-cyan-300 font-mono">{remainingCardsCount}x</strong>
                    </p>
                  </div>

                  <div className="flex items-center gap-2 pt-2 border-t border-slate-800">
                    <button
                      onClick={() => {
                        setInspectingDeck(deck);
                        setSelectedDeckLoanIds([]);
                        setDeckReturnQtyMap({});
                      }}
                      className="flex-1 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold flex items-center justify-center gap-1 transition-colors cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" /> Abrir & Devolver Cartas
                    </button>
                    <button
                      onClick={() => onReturnDeck && onReturnDeck(deck.id)}
                      className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-emerald-950 text-slate-300 hover:text-emerald-300 border border-slate-700 text-xs font-semibold transition-colors cursor-pointer"
                      title="Devolver todo o deck"
                    >
                      <Check className="w-3.5 h-3.5" /> Devolver Tudo
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Busca e Barra de Ações em Lote */}
      <div className="glass-panel p-4 rounded-2xl space-y-3">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Buscar empréstimos por nome da carta ou jogador..."
            className="w-full pl-10 pr-4 py-2 rounded-xl bg-slate-900/90 border border-slate-800 text-white placeholder-slate-500 focus:outline-none focus:border-teal-500 text-sm"
          />
        </div>

        {/* Barra de Seleção Múltipla para Devolução em Lote */}
        {selectedLoanIds.length > 0 && (
          <div className="flex items-center justify-between p-2.5 bg-teal-950/80 border border-teal-500/40 rounded-xl text-xs text-teal-200 animate-fadeIn">
            <span className="font-semibold">
              {selectedLoanIds.length} empréstimo(s) selecionado(s) para devolução
            </span>
            <div className="flex items-center space-x-2">
              <button
                onClick={handleBulkReturn}
                className="px-3 py-1 rounded-lg bg-teal-600 hover:bg-teal-500 text-white font-bold transition-all cursor-pointer flex items-center gap-1"
              >
                <Check className="w-3.5 h-3.5" /> Devolver Selecionados em Lote
              </button>
              <button
                onClick={() => setSelectedLoanIds([])}
                className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold"
              >
                Cancelar
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Duas Seções: Empréstimos Recebidos vs Empréstimos Concedidos */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        
        {/* Seção 1: Peguei Emprestado (De Terceiros) */}
        <div className="space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-2">
            <h3 className="text-lg font-bold text-teal-300 flex items-center gap-2">
              <ArrowDownLeft className="w-5 h-5 text-teal-400" />
              Peguei Emprestado de Outros ({borrowedLoans.length})
            </h3>
          </div>

          {borrowedLoans.length === 0 ? (
            <div className="glass-panel p-8 rounded-2xl text-center text-slate-400 text-xs">
              Nenhum empréstimo recebido registrado.
            </div>
          ) : (
            <div className="space-y-3">
              {borrowedLoans.map(loan => {
                const typeStyle = getCardTypeColors(loan.category || 'Treinador', loan.cardName || '');
                const isSelected = selectedLoanIds.includes(loan.id);
                const loanQty = loan.quantity || 1;
                const currentReturnQty = partialQtys[loan.id] !== undefined ? partialQtys[loan.id] : loanQty;

                return (
                  <div
                    key={loan.id}
                    className={`glass-card p-4 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-all ${
                      isSelected ? 'border-teal-500 bg-teal-950/30' : 'border-teal-500/30 bg-teal-950/10'
                    }`}
                  >
                    <div className="flex items-start space-x-3">
                      <button
                        onClick={() => toggleSelectLoan(loan.id)}
                        className="mt-0.5 text-slate-500 hover:text-teal-400 cursor-pointer"
                      >
                        {isSelected ? <CheckSquare className="w-5 h-5 text-teal-400" /> : <Square className="w-5 h-5 text-slate-600" />}
                      </button>

                      <div className="space-y-1">
                        <div className="flex items-center space-x-2">
                          <span className={`px-2 py-0.5 text-[10px] font-bold rounded border ${typeStyle.badge}`}>
                            {loan.cardKey || `${loan.set || ''}-${loan.number || ''}`}
                          </span>
                          <span className="text-xs font-bold text-teal-300">
                            {loanQty}x de {loan.playerName || 'Jogador'}
                          </span>
                        </div>
                        <h4 className="font-semibold text-sm text-white">{loan.cardName || 'Carta sem nome'}</h4>
                      </div>
                    </div>

                    {/* Controles de Devolução Parcial ou Total */}
                    <div className="flex items-center space-x-2 self-end sm:self-center">
                      <div className="flex items-center space-x-1 bg-slate-950 p-1 rounded-lg border border-slate-800 text-xs">
                        <span className="text-[10px] text-slate-400 px-1 font-semibold">Devolver:</span>
                        <button
                          onClick={() => setPartialQtys({ ...partialQtys, [loan.id]: Math.max(1, currentReturnQty - 1) })}
                          className="w-5 h-5 rounded bg-slate-800 text-slate-300 flex items-center justify-center cursor-pointer"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="font-mono text-xs font-bold text-teal-300 px-1">{currentReturnQty}</span>
                        <button
                          onClick={() => setPartialQtys({ ...partialQtys, [loan.id]: Math.min(loanQty, currentReturnQty + 1) })}
                          className="w-5 h-5 rounded bg-slate-800 text-slate-300 flex items-center justify-center cursor-pointer"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>

                      <button
                        onClick={() => onPartialReturnLoan && onPartialReturnLoan(loan.id, currentReturnQty)}
                        className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-teal-950 text-teal-300 border border-slate-700 hover:border-teal-700 text-xs font-semibold flex items-center gap-1 transition-colors cursor-pointer shrink-0"
                      >
                        <Check className="w-3.5 h-3.5" /> {currentReturnQty >= loanQty ? 'Devolver Tudo' : `Devolver ${currentReturnQty}`}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Seção 2: Emprestei Minhas Cartas (Para Terceiros) */}
        <div className="space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-2">
            <h3 className="text-lg font-bold text-amber-300 flex items-center gap-2">
              <ArrowUpRight className="w-5 h-5 text-amber-400" />
              Emprestei Minhas Cartas ({lentLoans.length})
            </h3>
          </div>

          {lentLoans.length === 0 ? (
            <div className="glass-panel p-8 rounded-2xl text-center text-slate-400 text-xs">
              Nenhuma carta sua emprestada para terceiros.
            </div>
          ) : (
            <div className="space-y-3">
              {lentLoans.map(loan => {
                const typeStyle = getCardTypeColors(loan.category || 'Treinador', loan.cardName || '');
                const isSelected = selectedLoanIds.includes(loan.id);
                const loanQty = loan.quantity || 1;
                const currentReturnQty = partialQtys[loan.id] !== undefined ? partialQtys[loan.id] : loanQty;

                return (
                  <div
                    key={loan.id}
                    className={`glass-card p-4 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-all ${
                      isSelected ? 'border-amber-500 bg-amber-950/30' : 'border-amber-500/30 bg-amber-950/10'
                    }`}
                  >
                    <div className="flex items-start space-x-3">
                      <button
                        onClick={() => toggleSelectLoan(loan.id)}
                        className="mt-0.5 text-slate-500 hover:text-amber-400 cursor-pointer"
                      >
                        {isSelected ? <CheckSquare className="w-5 h-5 text-amber-400" /> : <Square className="w-5 h-5 text-slate-600" />}
                      </button>

                      <div className="space-y-1">
                        <div className="flex items-center space-x-2">
                          <span className={`px-2 py-0.5 text-[10px] font-bold rounded border ${typeStyle.badge}`}>
                            {loan.cardKey || `${loan.set || ''}-${loan.number || ''}`}
                          </span>
                          <span className="text-xs font-bold text-amber-300">
                            {loanQty}x para {loan.playerName || 'Jogador'}
                          </span>
                        </div>
                        <h4 className="font-semibold text-sm text-white">{loan.cardName || 'Carta sem nome'}</h4>
                      </div>
                    </div>

                    {/* Controles de Devolução Parcial ou Total */}
                    <div className="flex items-center space-x-2 self-end sm:self-center">
                      <div className="flex items-center space-x-1 bg-slate-950 p-1 rounded-lg border border-slate-800 text-xs">
                        <span className="text-[10px] text-slate-400 px-1 font-semibold">Receber:</span>
                        <button
                          onClick={() => setPartialQtys({ ...partialQtys, [loan.id]: Math.max(1, currentReturnQty - 1) })}
                          className="w-5 h-5 rounded bg-slate-800 text-slate-300 flex items-center justify-center cursor-pointer"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="font-mono text-xs font-bold text-amber-300 px-1">{currentReturnQty}</span>
                        <button
                          onClick={() => setPartialQtys({ ...partialQtys, [loan.id]: Math.min(loanQty, currentReturnQty + 1) })}
                          className="w-5 h-5 rounded bg-slate-800 text-slate-300 flex items-center justify-center cursor-pointer"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>

                      <button
                        onClick={() => onPartialReturnLoan && onPartialReturnLoan(loan.id, currentReturnQty)}
                        className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-emerald-950 text-amber-300 hover:text-emerald-300 border border-slate-700 hover:border-emerald-700 text-xs font-semibold flex items-center gap-1 transition-colors cursor-pointer shrink-0"
                      >
                        <Check className="w-3.5 h-3.5" /> {currentReturnQty >= loanQty ? 'Receber Tudo' : `Receber ${currentReturnQty}`}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

      </div>

      {/* Modal para Inspecionar e Devolver Cartas de um Deck Emprestado */}
      {inspectingDeck && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 animate-fadeIn">
          <div className="glass-panel max-w-2xl w-full p-6 rounded-2xl space-y-5 border border-cyan-500/40 relative">
            
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div>
                <h3 className="text-lg font-bold text-white flex items-center gap-2">
                  <Layers className="w-5 h-5 text-cyan-400" /> Deck Emprestado: {inspectingDeck.name}
                </h3>
                <p className="text-xs text-cyan-300">
                  Emprestado para <strong>{inspectingDeck.lentToPlayer || 'Jogador'}</strong>
                </p>
              </div>
              <button
                onClick={() => setInspectingDeck(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Ações em Lote do Deck */}
            {selectedDeckLoanIds.length > 0 && (
              <div className="flex items-center justify-between p-2.5 bg-cyan-950 border border-cyan-500/40 rounded-xl text-xs text-cyan-200">
                <span>{selectedDeckLoanIds.length} cartas selecionadas do deck</span>
                <button
                  onClick={handleReturnInspectingDeckPartial}
                  className="px-3 py-1 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white font-bold cursor-pointer"
                >
                  ↩️ Devolver Selecionadas do Deck
                </button>
              </div>
            )}

            {/* Lista de Cartas do Deck Emprestado */}
            <div className="max-h-[350px] overflow-y-auto space-y-2 pr-1">
              {deckLoansForInspecting.map(loan => {
                const typeStyle = getCardTypeColors(loan.category || 'Treinador', loan.cardName || '');
                const isSelected = selectedDeckLoanIds.includes(loan.id);
                const loanQty = loan.quantity || 1;
                const returnQty = deckReturnQtyMap[loan.id] !== undefined ? deckReturnQtyMap[loan.id] : loanQty;

                return (
                  <div
                    key={loan.id}
                    className="p-3 rounded-xl bg-slate-900/90 border border-slate-800 flex items-center justify-between space-x-3 text-xs"
                  >
                    <div className="flex items-center space-x-3">
                      <button
                        onClick={() => {
                          if (isSelected) setSelectedDeckLoanIds(selectedDeckLoanIds.filter(id => id !== loan.id));
                          else setSelectedDeckLoanIds([...selectedDeckLoanIds, loan.id]);
                        }}
                        className="text-slate-500 hover:text-cyan-400 cursor-pointer"
                      >
                        {isSelected ? <CheckSquare className="w-4 h-4 text-cyan-400" /> : <Square className="w-4 h-4 text-slate-600" />}
                      </button>

                      <div>
                        <span className={`px-1.5 py-0.5 text-[9px] font-bold rounded border ${typeStyle.badge}`}>
                          {loan.cardKey || `${loan.set || ''}-${loan.number || ''}`}
                        </span>
                        <p className="font-semibold text-white mt-0.5">{loan.cardName || 'Carta sem nome'}</p>
                        <p className="text-[10px] text-slate-400">Emprestadas: <strong className="text-cyan-300 font-mono">{loanQty}x</strong></p>
                      </div>
                    </div>

                    {/* Devolução Parcial por Carta do Deck */}
                    <div className="flex items-center space-x-2">
                      <div className="flex items-center space-x-1 bg-slate-950 p-1 rounded-lg border border-slate-800">
                        <button
                          onClick={() => setDeckReturnQtyMap({ ...deckReturnQtyMap, [loan.id]: Math.max(1, returnQty - 1) })}
                          className="w-5 h-5 rounded bg-slate-800 text-slate-300 flex items-center justify-center cursor-pointer"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="font-mono text-xs font-bold text-cyan-300 px-1">{returnQty}</span>
                        <button
                          onClick={() => setDeckReturnQtyMap({ ...deckReturnQtyMap, [loan.id]: Math.min(loanQty, returnQty + 1) })}
                          className="w-5 h-5 rounded bg-slate-800 text-slate-300 flex items-center justify-center cursor-pointer"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>

                      <button
                        onClick={() => onPartialReturnLoan && onPartialReturnLoan(loan.id, returnQty)}
                        className="px-2.5 py-1 bg-slate-800 hover:bg-emerald-950 text-cyan-300 hover:text-emerald-300 border border-slate-700 text-xs font-bold rounded cursor-pointer"
                      >
                        Devolver {returnQty}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Ações Finais do Modal */}
            <div className="flex items-center justify-between pt-3 border-t border-slate-800">
              <button
                onClick={() => {
                  if (onReturnDeck) onReturnDeck(inspectingDeck.id);
                  setInspectingDeck(null);
                }}
                className="px-4 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-bold text-xs cursor-pointer flex items-center gap-1"
              >
                <Check className="w-4 h-4" /> Devolver Deck Completo (Todas as Cartas)
              </button>

              <button
                onClick={() => setInspectingDeck(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs font-semibold hover:bg-slate-700 cursor-pointer"
              >
                Fechar
              </button>
            </div>

          </div>
        </div>
      )}

      {/* Modal para Registrar Novo Empréstimo Solto */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 animate-fadeIn">
          <div className="glass-panel max-w-md w-full p-6 rounded-2xl space-y-4 border border-slate-800 relative">
            
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <Users className="w-5 h-5 text-teal-400" /> Registrar Empréstimo Solto
              </h3>
              <button
                onClick={() => setShowAddModal(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveLoan} className="space-y-4">
              <div>
                <label className="block text-xs text-slate-300 font-semibold mb-1">Tipo de Empréstimo</label>
                <div className="grid grid-cols-2 gap-2 p-1 bg-slate-900 rounded-xl text-xs font-semibold border border-slate-800">
                  <button
                    type="button"
                    onClick={() => setLoanType('borrowed')}
                    className={`py-2 rounded-lg transition-colors cursor-pointer flex items-center justify-center gap-1 ${
                      loanType === 'borrowed' ? 'bg-teal-600 text-white shadow' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    <ArrowDownLeft className="w-4 h-4" /> Peguei Emprestado
                  </button>
                  <button
                    type="button"
                    onClick={() => setLoanType('lent')}
                    className={`py-2 rounded-lg transition-colors cursor-pointer flex items-center justify-center gap-1 ${
                      loanType === 'lent' ? 'bg-amber-600 text-white shadow' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    <ArrowUpRight className="w-4 h-4" /> Emprestei Minha
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs text-slate-300 font-semibold mb-1">Nome da Carta</label>
                <input
                  type="text"
                  required
                  value={cardName}
                  onChange={(e) => setCardName(e.target.value)}
                  placeholder="Ex: Ultra Ball, Arven, Charizard ex"
                  className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-white text-sm focus:outline-none focus:border-teal-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-slate-300 font-semibold mb-1">Expansão / Set</label>
                  <input
                    type="text"
                    value={setCode}
                    onChange={(e) => setSetCode(e.target.value)}
                    placeholder="Ex: SVI, OBF"
                    className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-white text-sm uppercase font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-300 font-semibold mb-1">Número</label>
                  <input
                    type="text"
                    value={collectorNumber}
                    onChange={(e) => setCollectorNumber(e.target.value)}
                    placeholder="Ex: 196, 026"
                    className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-white text-sm font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-slate-300 font-semibold mb-1">
                    {loanType === 'borrowed' ? 'Dono (De Quem Pegou)' : 'Jogador (Para Quem Emprestou)'}
                  </label>
                  <input
                    type="text"
                    required
                    value={playerName}
                    onChange={(e) => setPlayerName(e.target.value)}
                    placeholder="Ex: João, Maria"
                    className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-white text-sm focus:outline-none focus:border-teal-500"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-300 font-semibold mb-1">Quantidade</label>
                  <input
                    type="number"
                    min="1"
                    value={quantity}
                    onChange={(e) => setQuantity(parseInt(e.target.value, 10) || 1)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-white text-sm font-mono"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end space-x-2 pt-2 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs font-semibold hover:bg-slate-700 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-xs font-semibold shadow-md cursor-pointer flex items-center gap-1"
                >
                  <Check className="w-4 h-4" /> Salvar Empréstimo
                </button>
              </div>
            </form>

          </div>
        </div>
      )}

    </div>
  );
}
