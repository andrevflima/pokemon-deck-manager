import React, { useState, useMemo } from 'react';
import { parsePtcglDeck } from '../utils/ptcglParser';
import { analyzeDeckAgainstCollection } from '../utils/cardLogic';
import { getCardTypeColors } from '../utils/cardApi';
import { 
  CheckCircle2, AlertTriangle, XCircle, Save, Sparkles, FileText, Plus, Minus, Check, 
  Layers, MapPin, ArrowRightLeft 
} from 'lucide-react';

const SAMPLE_DECK_1 = `Pokémon: 10
4 Charmander OBF 26
2 Charmeleon OBF 27
2 Charizard ex OBF 125
1 Pidgey OBF 162
1 Pidgeot ex OBF 164

Treinador: 36
4 Arven SVI 166
4 Ultra Ball SVI 196
4 Rare Candy SVI 191
3 Buddy-Buddy Poffin TEF 144
2 Iono PAL 185
2 Boss's Orders PAL 172
2 Super Rod PAL 188
2 Defiance Band SVI 169
2 Technical Machine: Evolution PAR 178
1 Counter Catcher PAR 160
1 Forest Seal Stone SIT 156
1 Lost Vacuum CRZ 135
1 Prime Catcher TEF 157
3 Collapsed Stadium BRS 137

Energia: 14
6 Basic {R} Energy SVE 2
4 Jet Energy PAL 190
4 Reversal Energy PAL 192`;

const SAMPLE_DECK_2 = `Pokémon: 12
3 Ralts ASR 60
3 Kirlia SIT 68
2 Gardevoir ex SVI 86
2 Drifloon SVI 89
1 Radiant Greninja ASR 46
1 Manaphy BRS 41

Treinador: 34
4 Arven SVI 166
4 Ultra Ball SVI 196
4 Buddy-Buddy Poffin TEF 144
3 Iono PAL 185
2 Boss's Orders PAL 172
2 Super Rod PAL 188
2 Rare Candy SVI 191
2 Earthen Vessel PAR 163
1 Technical Machine: Evolution PAR 178
1 Counter Catcher PAR 160
1 Unfair Stamp TWM 165
4 Artazon PAL 171

Energia: 14
10 Basic {P} Energy SVE 5
4 Reversal Energy PAL 192`;

export default function DeckImporter({ collectionMaps, matchingMode, decks = [], loans = [], onSaveDeck, onUpdateCardQty }) {
  const [deckText, setDeckText] = useState('');
  const [deckNameOverride, setDeckNameOverride] = useState('');

  // Parser do texto do PTCGL
  const parsed = useMemo(() => {
    return parsePtcglDeck(deckText);
  }, [deckText]);

  // Análise instantânea contra a coleção física do usuário, empréstimos e decks montados
  const analysis = useMemo(() => {
    if (!parsed || parsed.cards.length === 0) return null;
    return analyzeDeckAgainstCollection(
      parsed.cards,
      collectionMaps.exactMap,
      collectionMaps.nameMap,
      matchingMode,
      loans,
      decks
    );
  }, [parsed, collectionMaps, matchingMode, loans, decks]);

  const deckName = deckNameOverride || parsed.name || 'Novo Deck';

  const handleSave = (autoAddMissing = false) => {
    if (!parsed || parsed.cards.length === 0) return;
    onSaveDeck({
      name: deckName,
      rawExport: deckText,
      cards: parsed.cards
    }, autoAddMissing);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 space-y-8 animate-fadeIn">
      
      {/* Cabeçalho */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-100 flex items-center gap-2">
            <Sparkles className="w-6 h-6 text-amber-400" />
            Importar Deck do Pokémon TCG Live
          </h2>
          <p className="text-slate-400 text-sm mt-1">
            Análise instantânea de <span className="text-emerald-400 font-semibold">Cartas Livres no Fichário</span> vs <span className="text-amber-400 font-semibold">Cartas em Outros Decks Montados</span>.
          </p>
        </div>

        {/* Botões de Amostra */}
        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-400">Exemplos Rápidos:</span>
          <button
            onClick={() => { setDeckText(SAMPLE_DECK_1); setDeckNameOverride('Charizard ex / Pidgeot ex'); }}
            className="px-3 py-1.5 rounded-lg bg-red-950/60 border border-red-800/40 text-xs text-red-300 hover:bg-red-900/60 transition-colors cursor-pointer"
          >
            🔥 Charizard ex
          </button>
          <button
            onClick={() => { setDeckText(SAMPLE_DECK_2); setDeckNameOverride('Gardevoir ex'); }}
            className="px-3 py-1.5 rounded-lg bg-purple-950/60 border border-purple-800/40 text-xs text-purple-300 hover:bg-purple-900/60 transition-colors cursor-pointer"
          >
            🔮 Gardevoir ex
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Painel Esquerdo: Entrada de Texto */}
        <div className="lg:col-span-5 space-y-4">
          <div className="glass-panel p-5 rounded-2xl space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1">
                Nome do Deck
              </label>
              <input
                type="text"
                value={deckNameOverride}
                onChange={(e) => setDeckNameOverride(e.target.value)}
                placeholder={parsed.name || 'Ex: Charizard ex / Pidgeot ex'}
                className="w-full px-4 py-2 rounded-xl bg-slate-900/90 border border-slate-800 text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1">
                Lista Exportada do PTCGL
              </label>
              <textarea
                value={deckText}
                onChange={(e) => setDeckText(e.target.value)}
                placeholder={`Cole sua lista aqui...\n\nExemplo:\nPokémon: 3\n4 Charmander OBF 26\n3 Charmeleon OBF 27\n\nTreinador: 2\n4 Ultra Ball SVI 196`}
                rows={16}
                className="w-full px-4 py-3 rounded-xl bg-slate-900/90 border border-slate-800 text-white font-mono text-xs placeholder-slate-600 focus:outline-none focus:border-indigo-500 leading-relaxed resize-y"
              />
            </div>

            {parsed.cards.length > 0 && (
              <div className="flex items-center justify-between text-xs text-slate-400 pt-2 border-t border-slate-800">
                <span>Cartas no Deck: <strong className="text-white">{parsed.totalCards}</strong></span>
                <span>Variedades: <strong className="text-white">{parsed.cards.length}</strong></span>
              </div>
            )}
          </div>
        </div>

        {/* Painel Direito: Análise de Disponibilidade & Prontidão de Montagem */}
        <div className="lg:col-span-7 space-y-4">
          {!analysis ? (
            <div className="glass-panel p-12 rounded-2xl text-center flex flex-col items-center justify-center min-h-[400px]">
              <FileText className="w-16 h-16 text-slate-700 mb-4 animate-bounce" />
              <h3 className="text-lg font-semibold text-slate-300">Aguardando Lista de Deck</h3>
              <p className="text-slate-500 text-sm max-w-sm mt-1">
                Cole o texto exportado do Pokémon TCG Live no campo ao lado para visualizar a análise completa de disponibilidade.
              </p>
            </div>
          ) : (
            <div className="glass-panel p-6 rounded-2xl space-y-6">
              
              {/* Banner do Status de Prontidão de Montagem */}
              {analysis.assemblyReadiness === 'CONCURRENT' ? (
                <div className="p-4 rounded-xl bg-emerald-950/40 border border-emerald-500/50 flex items-start gap-3 animate-fadeIn">
                  <CheckCircle2 className="w-6 h-6 text-emerald-400 shrink-0 mt-0.5" />
                  <div>
                    <h4 className="font-bold text-emerald-300 text-sm">🟢 PODE MONTAR ESTE DECK SIMULTANEAMENTE!</h4>
                    <p className="text-xs text-emerald-200 mt-0.5">
                      Você possui cartas novas e livres no fichário suficientes para montar este deck <strong>sem precisar tirar cartas de nenhum outro deck montado</strong>!
                    </p>
                  </div>
                </div>
              ) : analysis.assemblyReadiness === 'WITH_TRANSFERS' ? (
                <div className="p-4 rounded-xl bg-amber-950/40 border border-amber-500/50 flex items-start gap-3 animate-fadeIn">
                  <ArrowRightLeft className="w-6 h-6 text-amber-400 shrink-0 mt-0.5" />
                  <div>
                    <h4 className="font-bold text-amber-300 text-sm">🟡 PODE MONTAR, MAS REQUER TRANSFERÊNCIAS</h4>
                    <p className="text-xs text-amber-200 mt-0.5">
                      Você tem 100% das cartas físicas na coleção, mas algumas já estão alocadas em outros decks montados. Para jogar este deck, pegue as cartas indicadas abaixo.
                    </p>
                  </div>
                </div>
              ) : (
                <div className="p-4 rounded-xl bg-red-950/40 border border-red-500/50 flex items-start gap-3 animate-fadeIn">
                  <XCircle className="w-6 h-6 text-red-400 shrink-0 mt-0.5" />
                  <div>
                    <h4 className="font-bold text-red-300 text-sm">🔴 FALTAM CARTAS FÍSICAS NA COLEÇÃO</h4>
                    <p className="text-xs text-red-200 mt-0.5">
                      Faltam <strong>{analysis.totalMissing}x</strong> cartas físicas na sua coleção para conseguir montar este deck.
                    </p>
                  </div>
                </div>
              )}

              {/* Resumo Estatístico */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800 text-center">
                  <span className="text-xs text-slate-400 block font-semibold">Total do Deck</span>
                  <span className="text-xl font-extrabold text-white">{analysis.totalRequired}</span>
                </div>
                
                <div className="p-3 rounded-xl bg-emerald-950/40 border border-emerald-800/40 text-center">
                  <span className="text-xs text-emerald-400 block font-medium">Livres no Fichário</span>
                  <span className="text-xl font-extrabold text-emerald-400">{analysis.totalLooseInBinderForDeck}</span>
                </div>

                <div className="p-3 rounded-xl bg-amber-950/40 border border-amber-800/40 text-center">
                  <span className="text-xs text-amber-400 block font-medium">Em Outros Decks</span>
                  <span className="text-xl font-extrabold text-amber-400">{analysis.totalOwnedForDeck - analysis.totalLooseInBinderForDeck}</span>
                </div>

                <div className="p-3 rounded-xl bg-red-950/40 border border-red-800/40 text-center">
                  <span className="text-xs text-red-400 block font-medium">Preciso Adquirir</span>
                  <span className="text-xl font-extrabold text-red-400">{analysis.totalMissing}</span>
                </div>
              </div>

              {/* Lista de Transferências Necessárias (se houver) */}
              {analysis.transfersRequiredList.length > 0 && (
                <div className="p-3 bg-slate-900/90 rounded-xl border border-slate-800 space-y-2">
                  <span className="text-xs font-bold text-amber-300 flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-amber-400" /> Cartas a retirar de outros decks montados:
                  </span>
                  <div className="space-y-1 text-xs">
                    {analysis.transfersRequiredList.map((t, i) => (
                      <div key={i} className="flex items-center justify-between text-slate-300">
                        <span>• <strong>{t.countNeeded}x {t.cardName}</strong></span>
                        <span className="text-slate-400">Pegar no Deck <strong className="text-white">"{t.fromDeckName}"</strong></span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Botões de Salvar */}
              <div className="flex flex-col sm:flex-row gap-3 pt-2">
                <button
                  onClick={() => handleSave(false)}
                  className="flex-1 flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-semibold text-sm shadow-lg shadow-blue-600/30 transition-all cursor-pointer"
                >
                  <Save className="w-4 h-4" />
                  Salvar Deck na Base
                </button>

                {analysis.totalMissing > 0 && (
                  <button
                    onClick={() => handleSave(true)}
                    className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-emerald-300 border border-emerald-500/30 font-medium text-xs transition-all cursor-pointer"
                    title="Salva o deck e automaticamente adiciona as cartas faltantes à sua coleção física"
                  >
                    <Plus className="w-4 h-4 text-emerald-400" />
                    Adicionar Faltantes à Coleção
                  </button>
                )}
              </div>

              {/* Lista Detalhada com Contador Editável por Carta */}
              <div className="space-y-3 pt-4 border-t border-slate-800">
                <h3 className="text-sm font-bold text-slate-200 uppercase tracking-wider">
                  Detalhamento por Carta ({analysis.cards.length})
                </h3>

                <div className="max-h-[380px] overflow-y-auto space-y-2 pr-1">
                  {analysis.cards.map((card, idx) => {
                    const typeStyle = getCardTypeColors(card.category, card.name);

                    const isComplete = card.status === 'COMPLETE';
                    const isPartial = card.status === 'PARTIAL';
                    const isMissing = card.status === 'MISSING';

                    const ownedOfThisPrint = card.specificOwned ?? 0;

                    return (
                      <div
                        key={idx}
                        className={`flex flex-col sm:flex-row sm:items-center justify-between p-3 rounded-xl border gap-2 transition-all ${
                          isComplete
                            ? 'bg-emerald-950/20 border-emerald-800/30'
                            : isPartial
                            ? 'bg-amber-950/20 border-amber-800/30'
                            : 'bg-red-950/20 border-red-800/30'
                        }`}
                      >
                        <div className="flex items-center space-x-3">
                          <span className={`px-2 py-0.5 text-[10px] font-bold rounded border ${typeStyle.badge}`}>
                            {card.set} {card.number}
                          </span>
                          <div>
                            <p className="text-sm font-semibold text-slate-100">{card.name}</p>
                            <div className="flex items-center gap-2 text-xs flex-wrap">
                              <span className="text-slate-400">Requer: <strong className="text-white">{card.required}x</strong></span>
                              <span className="text-emerald-400">Livres: <strong>{card.looseInBinder}x</strong></span>
                              {card.inOtherAssembledDecks.length > 0 && (
                                <span className="text-amber-400">
                                  Em decks: <strong>{card.qtyInAssembledDecks}x ({card.inOtherAssembledDecks[0]?.deckName})</strong>
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center space-x-3 self-end sm:self-center">
                          {/* Seletor Interativo de Quantidade (Contador) */}
                          <div className="flex items-center space-x-1.5 bg-slate-950 p-1 rounded-xl border border-slate-800">
                            <span className="text-[10px] text-slate-400 font-semibold uppercase px-1 hidden md:inline">Tenho</span>
                            <button
                              onClick={() => onUpdateCardQty && onUpdateCardQty(card, Math.max(0, ownedOfThisPrint - 1))}
                              className="w-6 h-6 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 flex items-center justify-center transition-colors cursor-pointer"
                              title="Diminuir 1 na minha coleção"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <span className="font-mono text-xs font-bold text-white px-1">
                              {ownedOfThisPrint}
                            </span>
                            <button
                              onClick={() => onUpdateCardQty && onUpdateCardQty(card, ownedOfThisPrint + 1)}
                              className="w-6 h-6 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 flex items-center justify-center transition-colors cursor-pointer"
                              title="Aumentar 1 na minha coleção"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>

                          {/* Botão de 1 Clique "Tenho Todas" */}
                          {onUpdateCardQty && (
                            <button
                              onClick={() => onUpdateCardQty(card, isComplete ? 0 : card.required)}
                              className={`p-1.5 rounded-lg border text-xs font-semibold transition-all cursor-pointer ${
                                isComplete
                                  ? 'bg-emerald-900/60 border-emerald-700 text-emerald-300 hover:bg-red-950 hover:text-red-300'
                                  : 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-emerald-600 hover:text-white'
                              }`}
                              title={isComplete ? 'Zerar estoque desta carta' : `Marcar que tenho todas (${card.required})`}
                            >
                              <Check className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

            </div>
          )}
        </div>

      </div>
    </div>
  );
}
