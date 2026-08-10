import React, { useState, useEffect, useCallback, useMemo } from 'react';
import Navbar from './components/Navbar';
import DeckImporter from './components/DeckImporter';
import DeckList from './components/DeckList';
import DeckDetail from './components/DeckDetail';
import CollectionView from './components/CollectionView';
import SharedCardsMatrix from './components/SharedCardsMatrix';
import LoansView from './components/LoansView';
import { ErrorBoundary } from './components/ErrorBoundary';

import { 
  db, 
  getCollectionArray, 
  getLoansArray,
  addLoan,
  deleteLoan,
  partialReturnLoan,
  bulkReturnLoans,
  lendEntireDeck,
  returnEntireDeck,
  toggleDeckStatusInDb,
  deleteDeckAndCards,
  restoreFullBackup,
  setCardOwnedQuantity, 
  importCardsToCollection,
  deleteSingleCardFromCollection,
  deleteMultipleCardsFromCollection,
  clearEntireCollection
} from './db/db';

export default function App() {
  const [activeTab, setActiveTab] = useState('decks'); // 'import' | 'decks' | 'collection' | 'loans' | 'shared'
  const [activeDeck, setActiveDeck] = useState(null);

  const [collection, setCollection] = useState([]);
  const [decks, setDecks] = useState([]);
  const [loans, setLoans] = useState([]);
  const [matchingMode, setMatchingMode] = useState('flexible'); // 'flexible' | 'exact'
  const [loading, setLoading] = useState(true);

  // Carregar coleção, decks e empréstimos do IndexedDB
  const refreshData = useCallback(async () => {
    try {
      const col = await getCollectionArray();
      const dks = await db.decks.toArray();
      const lns = await getLoansArray();
      setCollection(Array.isArray(col) ? col : []);
      setDecks(Array.isArray(dks) ? dks.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0)) : []);
      setLoans(Array.isArray(lns) ? lns.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0)) : []);
    } catch (err) {
      console.error('Erro ao carregar dados do IndexedDB:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshData();
  }, [refreshData]);

  // Mapa de Coleção para consulta rápida O(1)
  const collectionMaps = useMemo(() => {
    const exactMap = new Map();
    const nameMap = new Map();

    for (const card of collection) {
      if (!card) continue;
      if (card.id) {
        exactMap.set(card.id, (exactMap.get(card.id) || 0) + (card.owned || 0));
      }
      if (card.nameKey) {
        nameMap.set(card.nameKey, (nameMap.get(card.nameKey) || 0) + (card.owned || 0));
      }
    }

    return { exactMap, nameMap };
  }, [collection]);

  // Alternar Status do Deck (Montado vs Desmontado)
  const handleToggleDeckStatus = async (deckId, newStatus) => {
    try {
      await toggleDeckStatusInDb(deckId, newStatus);
      if (activeDeck && activeDeck.id === deckId) {
        setActiveDeck(prev => ({ ...prev, status: newStatus }));
      }
      await refreshData();
    } catch (err) {
      console.error('Erro ao mudar status do deck:', err);
    }
  };

  // Emprestar um Deck Inteiro
  const handleLendDeck = async (deckId, playerName, deckCards) => {
    try {
      await lendEntireDeck(deckId, playerName, deckCards);
      if (activeDeck && activeDeck.id === deckId) {
        setActiveDeck(prev => ({ ...prev, status: 'lent', lentToPlayer: playerName }));
      }
      await refreshData();
    } catch (err) {
      console.error('Erro ao emprestar deck:', err);
    }
  };

  // Receber um Deck Inteiro de volta
  const handleReturnDeck = async (deckId) => {
    try {
      await returnEntireDeck(deckId);
      if (activeDeck && activeDeck.id === deckId) {
        setActiveDeck(prev => ({ ...prev, status: 'assembled', lentToPlayer: null }));
      }
      await refreshData();
    } catch (err) {
      console.error('Erro ao receber deck de volta:', err);
    }
  };

  // Salvar Novo Empréstimo de Carta
  const handleAddLoan = async (loanData) => {
    try {
      await addLoan(loanData);
      await refreshData();
    } catch (err) {
      console.error('Erro ao salvar empréstimo:', err);
    }
  };

  // Devolução parcial de empréstimo (carta individual)
  const handlePartialReturnLoan = async (loanId, returnQty) => {
    try {
      await partialReturnLoan(loanId, returnQty);
      await refreshData();
    } catch (err) {
      console.error('Erro ao devolver parcial empréstimo:', err);
    }
  };

  // Devolução em lote de empréstimos
  const handleBulkReturnLoans = async (loanItemsArray) => {
    try {
      await bulkReturnLoans(loanItemsArray);
      await refreshData();
    } catch (err) {
      console.error('Erro ao devolver lote de empréstimos:', err);
    }
  };

  // Excluir / Encerrar Empréstimo
  const handleDeleteLoan = async (loanId) => {
    try {
      await deleteLoan(loanId);
      await refreshData();
    } catch (err) {
      console.error('Erro ao deletar empréstimo:', err);
    }
  };

  // Salvar novo Deck importado
  const handleSaveDeck = async (deckData, autoAddMissing = false) => {
    try {
      const newDeck = {
        id: `deck_${Date.now()}`,
        name: deckData.name,
        status: 'assembled', // Padrão: Montado
        rawExport: deckData.rawExport,
        cards: deckData.cards,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };

      await db.decks.put(newDeck);

      if (autoAddMissing) {
        await importCardsToCollection(deckData.cards, 'ensure_min');
      }

      await refreshData();
      setActiveTab('decks');
    } catch (err) {
      console.error('Erro ao salvar deck:', err);
      alert('Ocorreu um erro ao salvar o deck.');
    }
  };

  // Atualizar quantidade de uma carta na coleção física
  const handleUpdateCardQty = async (cardData, newQty) => {
    try {
      await setCardOwnedQuantity(cardData, newQty);
      await refreshData();
    } catch (err) {
      console.error('Erro ao atualizar quantidade:', err);
    }
  };

  // Marcar todas as cartas de um deck como possuídas
  const handleMarkAllOwned = async (deckCards) => {
    try {
      await importCardsToCollection(deckCards, 'ensure_min');
      await refreshData();
    } catch (err) {
      console.error('Erro ao marcar todas como possuídas:', err);
    }
  };

  // Excluir uma carta individual da coleção
  const handleDeleteSingleCard = async (cardId) => {
    try {
      await deleteSingleCardFromCollection(cardId);
      await refreshData();
    } catch (err) {
      console.error('Erro ao excluir carta:', err);
    }
  };

  // Excluir múltiplas cartas da coleção em lote
  const handleDeleteMultipleCards = async (cardIdsArray) => {
    try {
      await deleteMultipleCardsFromCollection(cardIdsArray);
      await refreshData();
    } catch (err) {
      console.error('Erro ao excluir cartas em lote:', err);
    }
  };

  // Limpar toda a coleção física
  const handleClearCollection = async () => {
    try {
      await clearEntireCollection();
      await refreshData();
    } catch (err) {
      console.error('Erro ao limpar coleção:', err);
    }
  };

  // Adicionar Bulk de Cartas Avulsas
  const handleAddBulkCards = async (cardsArray) => {
    try {
      await importCardsToCollection(cardsArray, 'add');
      await refreshData();
    } catch (err) {
      console.error('Erro ao adicionar cartas em bulk:', err);
    }
  };

  // Excluir Deck com Inteligência de Limpeza de Cartas Exclusivas
  const handleDeleteDeck = async (deckId, removeExclusiveCards = false) => {
    try {
      await deleteDeckAndCards(deckId, removeExclusiveCards);
      if (activeDeck && activeDeck.id === deckId) {
        setActiveDeck(null);
      }
      await refreshData();
    } catch (err) {
      console.error('Erro ao excluir deck:', err);
    }
  };

  // Exportar Backup Completo JSON
  const handleExportBackup = () => {
    const backupData = {
      collection,
      decks,
      loans,
      exportedAt: new Date().toISOString()
    };
    const jsonStr = JSON.stringify(backupData, null, 2);
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    
    const a = document.createElement('a');
    a.href = url;
    a.download = `pokemon_tcg_backup_COMPLETO_${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Restaurar Backup Completo JSON
  const handleImportBackup = async (backupJsonData) => {
    try {
      const res = await restoreFullBackup(backupJsonData);
      await refreshData();
      alert(`Backup Completo restaurado com sucesso!\n\n• Decks cadastrados: ${res.decksCount}\n• Cartas na coleção: ${res.collectionCount}\n• Empréstimos: ${res.loansCount}`);
    } catch (err) {
      console.error('Erro ao restaurar backup:', err);
      alert('Erro ao restaurar arquivo de backup. Verifique se o formato do JSON está correto.');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center text-slate-300 font-medium">
        <div className="flex items-center space-x-3">
          <div className="w-6 h-6 border-2 border-amber-400 border-t-transparent rounded-full animate-spin" />
          <span>Carregando sua coleção Pokémon...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0b0f19] text-slate-100 flex flex-col selection:bg-amber-500 selection:text-slate-950">
      
      {/* Barra de Navegação Header */}
      <Navbar
        activeTab={activeTab}
        setActiveTab={(tab) => {
          setActiveTab(tab);
          setActiveDeck(null);
        }}
        totalDecks={decks.length}
        totalCollectionCards={collection.reduce((sum, c) => sum + (c?.owned || 0), 0)}
        totalLoans={loans.length}
        matchingMode={matchingMode}
        setMatchingMode={setMatchingMode}
      />

      {/* Conteúdo Principal com Error Boundary */}
      <main className="flex-1 pb-16">
        <ErrorBoundary key={activeTab + (activeDeck ? activeDeck.id : 'no_deck')}>
          {activeDeck ? (
            <DeckDetail
              deck={activeDeck}
              collectionMaps={collectionMaps}
              matchingMode={matchingMode}
              loans={loans}
              allDecks={decks}
              onBack={() => setActiveDeck(null)}
              onUpdateCardQty={handleUpdateCardQty}
              onMarkAllOwned={handleMarkAllOwned}
              onToggleDeckStatus={handleToggleDeckStatus}
              onLendDeck={handleLendDeck}
              onReturnDeck={handleReturnDeck}
              onAddLoan={handleAddLoan}
            />
          ) : (
            <>
              {activeTab === 'import' && (
                <DeckImporter
                  collectionMaps={collectionMaps}
                  matchingMode={matchingMode}
                  decks={decks}
                  loans={loans}
                  onSaveDeck={handleSaveDeck}
                  onUpdateCardQty={handleUpdateCardQty}
                />
              )}

              {activeTab === 'decks' && (
                <DeckList
                  decks={decks}
                  collectionMaps={collectionMaps}
                  matchingMode={matchingMode}
                  loans={loans}
                  onViewDeck={(deck) => setActiveDeck(deck)}
                  onDeleteDeck={handleDeleteDeck}
                  onToggleDeckStatus={handleToggleDeckStatus}
                  onLendDeck={handleLendDeck}
                  onReturnDeck={handleReturnDeck}
                  onGoToImport={() => setActiveTab('import')}
                />
              )}

              {activeTab === 'collection' && (
                <CollectionView
                  collection={collection}
                  decks={decks}
                  onUpdateCardQty={handleUpdateCardQty}
                  onDeleteSingleCard={handleDeleteSingleCard}
                  onDeleteMultipleCards={handleDeleteMultipleCards}
                  onClearCollection={handleClearCollection}
                  onAddBulkCards={handleAddBulkCards}
                  onExportBackup={handleExportBackup}
                  onImportBackup={handleImportBackup}
                />
              )}

              {activeTab === 'loans' && (
                <LoansView
                  loans={loans}
                  decks={decks}
                  onAddLoan={handleAddLoan}
                  onDeleteLoan={handleDeleteLoan}
                  onPartialReturnLoan={handlePartialReturnLoan}
                  onBulkReturnLoans={handleBulkReturnLoans}
                  onReturnDeck={handleReturnDeck}
                />
              )}

              {activeTab === 'shared' && (
                <SharedCardsMatrix
                  decks={decks}
                  collection={collection}
                  matchingMode={matchingMode}
                  loans={loans}
                />
              )}
            </>
          )}
        </ErrorBoundary>
      </main>

      {/* Rodapé */}
      <footer className="py-6 border-t border-slate-900 text-center text-xs text-slate-500">
        <p>PokéDeck Manager • Sistema de Gerenciamento de Decks & Inventário Pokémon TCG</p>
      </footer>

    </div>
  );
}
