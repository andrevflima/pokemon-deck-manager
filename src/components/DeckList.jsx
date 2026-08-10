import React, { useState } from 'react';
import { analyzeDeckAgainstCollection } from '../utils/cardLogic';
import { copyToClipboard } from '../utils/clipboard';
import { 
  Layers, CheckCircle2, AlertTriangle, XCircle, Eye, Trash2, Copy, PlusCircle, 
  Check, Box, Users, ArrowRightLeft, MapPin, X 
} from 'lucide-react';

export default function DeckList({ 
  decks, 
  collectionMaps, 
  matchingMode, 
  loans = [],
  onViewDeck, 
  onDeleteDeck, 
  onToggleDeckStatus,
  onLendDeck,
  onReturnDeck,
  onGoToImport 
}) {
  const [copiedId, setCopiedId] = useState(null);
  const [deleteDeckCandidate, setDeleteDeckCandidate] = useState(null);
  const [lendDeckId, setLendDeckId] = useState(null);
  const [lendPlayerName, setLendPlayerName] = useState('');

  if (!decks || decks.length === 0) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-16 text-center animate-fadeIn">
        <div className="glass-panel max-w-md mx-auto p-10 rounded-2xl flex flex-col items-center justify-center space-y-4">
          <div className="w-16 h-16 rounded-2xl bg-indigo-500/10 border border-indigo-500/30 flex items-center justify-center">
            <Layers className="w-8 h-8 text-indigo-400" />
          </div>
          <h3 className="text-xl font-bold text-slate-200">Nenhum Deck Cadastrado</h3>
          <p className="text-sm text-slate-400">
            Você ainda não cadastrou nenhum deck. Importe uma lista do Pokémon TCG Live para começar a rastrear sua coleção!
          </p>
          <button
            onClick={onGoToImport}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-red-600 to-amber-600 hover:from-red-500 hover:to-amber-500 text-white font-semibold text-sm shadow-lg shadow-red-600/30 transition-all mt-2 cursor-pointer"
          >
            <PlusCircle className="w-4 h-4" />
            Importar Meu Primeiro Deck
          </button>
        </div>
      </div>
    );
  }

  const handleCopy = async (deck) => {
    const ok = await copyToClipboard(deck.rawExport || '');
    if (ok) {
      setCopiedId(deck.id);
      setTimeout(() => setCopiedId(null), 2000);
    }
  };

  const handleConfirmLendDeck = (deck) => {
    if (!lendPlayerName.trim()) return alert('Informe o nome do jogador que pegou o deck.');
    onLendDeck(deck.id, lendPlayerName.trim(), deck.cards);
    setLendDeckId(null);
    setLendPlayerName('');
  };

  const handleExecuteDelete = (removeExclusiveCards = false) => {
    if (!deleteDeckCandidate) return;
    onDeleteDeck(deleteDeckCandidate.id, removeExclusiveCards);
    setDeleteDeckCandidate(null);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 space-y-6 animate-fadeIn">
      
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-100 flex items-center gap-2">
            <Layers className="w-6 h-6 text-indigo-400" />
            Meus Decks Cadastrados ({decks.length})
          </h2>
          <p className="text-slate-400 text-sm mt-1">
            Sinalização de montagem <span className="text-emerald-400 font-semibold">Simultânea (Cartas no Fichário)</span> vs <span className="text-amber-400 font-semibold">Com Transferência de Decks</span>.
          </p>
        </div>

        <button
          onClick={onGoToImport}
          className="flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-red-600 to-amber-600 text-white font-semibold text-sm shadow-md transition-all hover:opacity-90 cursor-pointer"
        >
          <PlusCircle className="w-4 h-4" />
          Novo Deck
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {decks.map(deck => {
          const isLent = deck.status === 'lent';
          const isAssembled = deck.status !== 'disassembled' && !isLent;

          const analysis = analyzeDeckAgainstCollection(
            deck.cards || [],
            collectionMaps.exactMap,
            collectionMaps.nameMap,
            matchingMode,
            loans,
            decks,
            deck.id
          );

          const pokemonCount = (deck.cards || []).filter(c => c.category === 'Pokémon').reduce((sum, c) => sum + c.count, 0);
          const trainerCount = (deck.cards || []).filter(c => c.category === 'Treinador').reduce((sum, c) => sum + c.count, 0);
          const energyCount = (deck.cards || []).filter(c => c.category === 'Energia').reduce((sum, c) => sum + c.count, 0);

          return (
            <div
              key={deck.id}
              className={`glass-panel p-6 rounded-2xl flex flex-col justify-between space-y-5 holo-effect group transition-all relative border ${
                isLent
                  ? 'border-cyan-500/50 bg-cyan-950/10'
                  : isAssembled 
                  ? 'border-indigo-500/40' 
                  : 'border-slate-800 opacity-90'
              }`}
            >
              {/* Área Clicável para Abrir os Detalhes do Deck */}
              <div
                onClick={() => onViewDeck(deck)}
                className="space-y-3 cursor-pointer"
              >
                {/* Nome, Status de Montagem / Empréstimo */}
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-bold text-lg text-white group-hover:text-amber-300 transition-colors">
                      {deck.name}
                    </h3>
                    <p className="text-xs text-slate-500">
                      Cadastrado em {new Date(deck.createdAt).toLocaleDateString('pt-BR')}
                    </p>
                  </div>

                  {/* Seletor de Status: Montado vs Desmontado vs Emprestado */}
                  {isLent ? (
                    <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 shrink-0 flex items-center gap-1">
                      <Users className="w-3.5 h-3.5" /> EMPRESTADO P/ {deck.lentToPlayer || 'Jogador'}
                    </span>
                  ) : (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleDeckStatus(deck.id, isAssembled ? 'disassembled' : 'assembled');
                      }}
                      className={`px-2.5 py-1 rounded-full text-xs font-bold border transition-all cursor-pointer flex items-center gap-1.5 shrink-0 ${
                        isAssembled
                          ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40 shadow-sm shadow-emerald-500/20'
                          : 'bg-slate-800 text-slate-400 border-slate-700 hover:text-white'
                      }`}
                      title="Clique para alterar status do deck"
                    >
                      <Box className="w-3.5 h-3.5" />
                      {isAssembled ? '🟢 MONTADO' : '⚪ DESMONTADO'}
                    </button>
                  )}
                </div>

                {/* Badge de Prontidão: SIMULTÂNEO vs COM TRANSFERÊNCIA vs FALTAM CARTAS */}
                <div className="flex items-center space-x-2">
                  {analysis.assemblyReadiness === 'CONCURRENT' && (
                    <span className="flex items-center gap-1 px-2.5 py-1 rounded-md bg-emerald-500/20 text-emerald-300 text-xs font-bold border border-emerald-500/40">
                      <CheckCircle2 className="w-3.5 h-3.5" /> MONTÁVEL SIMULTÂNEO
                    </span>
                  )}
                  {analysis.assemblyReadiness === 'WITH_TRANSFERS' && (
                    <span className="flex items-center gap-1 px-2.5 py-1 rounded-md bg-amber-500/20 text-amber-300 text-xs font-bold border border-amber-500/40">
                      <ArrowRightLeft className="w-3.5 h-3.5" /> REQUER TRANSFERÊNCIAS
                    </span>
                  )}
                  {analysis.assemblyReadiness === 'INCOMPLETE' && (
                    <span className="flex items-center gap-1 px-2.5 py-1 rounded-md bg-red-500/20 text-red-300 text-xs font-bold border border-red-500/40">
                      <XCircle className="w-3.5 h-3.5" /> FALTAM {analysis.totalMissing} CARTAS
                    </span>
                  )}
                </div>

                {/* Orientação de Transferência (se houver) */}
                {analysis.transfersRequiredList.length > 0 && (
                  <p className="text-[10px] text-amber-300 font-semibold bg-slate-950 p-2 rounded-lg border border-slate-800">
                    💡 Pegar {analysis.transfersRequiredList[0].countNeeded}x {analysis.transfersRequiredList[0].cardName} no Deck "{analysis.transfersRequiredList[0].fromDeckName}"
                  </p>
                )}

                {/* Composição do Deck */}
                <div className="flex items-center gap-2 text-xs flex-wrap">
                  <span className="px-2 py-1 rounded-md bg-indigo-950/60 border border-indigo-800/40 text-indigo-300 font-medium">
                    ⚡ {pokemonCount} Pokémons
                  </span>
                  <span className="px-2 py-1 rounded-md bg-cyan-950/60 border border-cyan-800/40 text-cyan-300 font-medium">
                    🧪 {trainerCount} Treinadores
                  </span>
                  <span className="px-2 py-1 rounded-md bg-amber-950/60 border border-amber-800/40 text-amber-300 font-medium">
                    💎 {energyCount} Energias
                  </span>
                </div>

                {/* Progresso de Cartas Possuídas */}
                <div className="space-y-1 pt-2">
                  <div className="flex justify-between text-xs font-mono">
                    <span className="text-slate-400">Livres no fichário:</span>
                    <span className="text-slate-200">
                      <strong className="text-emerald-400">{analysis.totalLooseInBinderForDeck}</strong> / {analysis.totalRequired}
                    </span>
                  </div>
                  <div className="w-full h-2.5 bg-slate-900 rounded-full overflow-hidden border border-slate-800">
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
              </div>

              {/* Botões de Ação */}
              <div className="flex items-center justify-between pt-4 border-t border-slate-800/80">
                <button
                  onClick={() => onViewDeck(deck)}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold transition-all shadow-md cursor-pointer"
                >
                  <Eye className="w-3.5 h-3.5" />
                  Ver Detalhes
                </button>

                {/* Ação de Emprestar / Receber Deck */}
                <div className="flex items-center space-x-1.5">
                  {isLent ? (
                    <button
                      onClick={() => onReturnDeck(deck.id)}
                      className="px-2.5 py-1.5 rounded-lg bg-cyan-950 border border-cyan-700 hover:bg-emerald-950 text-cyan-300 hover:text-emerald-300 text-xs font-semibold transition-all cursor-pointer flex items-center gap-1"
                      title="Receber este deck de volta do jogador"
                    >
                      <ArrowRightLeft className="w-3.5 h-3.5" /> Receber Deck
                    </button>
                  ) : lendDeckId === deck.id ? (
                    <div className="flex items-center gap-1 bg-cyan-950 border border-cyan-800 p-1 rounded-lg animate-fadeIn text-xs">
                      <input
                        type="text"
                        placeholder="Para quem?"
                        value={lendPlayerName}
                        onChange={(e) => setLendPlayerName(e.target.value)}
                        className="w-24 px-1.5 py-0.5 rounded bg-slate-900 text-white text-xs border border-slate-700 focus:outline-none"
                      />
                      <button
                        onClick={() => handleConfirmLendDeck(deck)}
                        className="px-2 py-0.5 bg-cyan-600 text-white font-bold rounded cursor-pointer"
                      >
                        Ok
                      </button>
                      <button
                        onClick={() => setLendDeckId(null)}
                        className="px-1.5 py-0.5 bg-slate-800 text-slate-400 font-bold rounded cursor-pointer"
                      >
                        X
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={() => setLendDeckId(deck.id)}
                      className="p-1.5 rounded-lg text-slate-300 hover:text-cyan-300 hover:bg-cyan-950/40 transition-colors cursor-pointer border border-slate-800 hover:border-cyan-800"
                      title="Emprestar este deck montado para outro jogador"
                    >
                      <Users className="w-4 h-4" />
                    </button>
                  )}

                  {/* Copiar PTCGL */}
                  <button
                    onClick={() => handleCopy(deck)}
                    className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer border border-slate-800 hover:border-slate-700"
                    title="Copiar lista no formato PTCGL"
                  >
                    {copiedId === deck.id ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                  </button>

                  {/* Excluir Deck com Opções de Coleção */}
                  <button
                    onClick={() => setDeleteDeckCandidate(deck)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-red-400 hover:bg-red-950/40 transition-colors cursor-pointer border border-slate-800 hover:border-red-900/50"
                    title="Excluir este deck"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

            </div>
          );
        })}
      </div>

      {/* Modal de Opções ao Excluir Deck */}
      {deleteDeckCandidate && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 animate-fadeIn">
          <div className="glass-panel max-w-md w-full p-6 rounded-2xl space-y-5 border border-red-500/40 relative">
            
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <Trash2 className="w-5 h-5 text-red-400" /> Excluir Deck: {deleteDeckCandidate.name}
              </h3>
              <button
                onClick={() => setDeleteDeckCandidate(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed">
              Como você deseja proceder com a exclusão deste deck e o gerenciamento das cartas físicas na sua coleção?
            </p>

            <div className="space-y-3">
              {/* Opção 1: Excluir Apenas o Deck */}
              <button
                onClick={() => handleExecuteDelete(false)}
                className="w-full text-left p-3.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 hover:border-indigo-500/40 transition-all group cursor-pointer space-y-1"
              >
                <h4 className="font-bold text-sm text-indigo-300 group-hover:text-white flex items-center justify-between">
                  <span>🗑️ Excluir Apenas a Entrada do Deck</span>
                  <span className="text-[10px] px-2 py-0.5 rounded bg-indigo-950 border border-indigo-800/40 text-indigo-300">Mantém Tudo</span>
                </h4>
                <p className="text-xs text-slate-400">
                  Apaga somente a lista deste deck do aplicativo. Todas as suas cartas físicas continuarão 100% salvas na sua coleção.
                </p>
              </button>

              {/* Opção 2: Excluir Deck + Cartas Exclusivas que Outros Decks Não Usam */}
              <button
                onClick={() => handleExecuteDelete(true)}
                className="w-full text-left p-3.5 rounded-xl bg-red-950/20 hover:bg-red-950/40 border border-red-500/30 hover:border-red-500/60 transition-all group cursor-pointer space-y-1"
              >
                <h4 className="font-bold text-sm text-red-300 group-hover:text-red-200 flex items-center justify-between">
                  <span>🧹 Excluir Deck + Cartas Exclusivas da Coleção</span>
                  <span className="text-[10px] px-2 py-0.5 rounded bg-red-950 border border-red-800/40 text-red-300">Limpeza Segura</span>
                </h4>
                <p className="text-xs text-slate-400">
                  Remove da coleção física <strong>apenas as cartas exclusivas deste deck</strong>. As cartas compartilhadas que outros decks precisam <strong>serão mantidas intactas</strong>!
                </p>
              </button>
            </div>

            <div className="flex justify-end pt-2 border-t border-slate-800">
              <button
                onClick={() => setDeleteDeckCandidate(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs font-semibold hover:bg-slate-700 cursor-pointer"
              >
                Cancelar
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
