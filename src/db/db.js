import Dexie from 'dexie';

export const db = new Dexie('PokemonDeckManagerDB');

// Schema do banco de dados IndexedDB
db.version(2).stores({
  collection: 'id, nameKey, category, owned, updatedAt',
  decks: 'id, name, status, createdAt, updatedAt',
  loans: 'id, cardKey, nameKey, cardName, type, playerName, deckId, createdAt'
}).upgrade(tx => {
  // Garantir propriedade status em todos os decks existentes no upgrade
  return tx.table('decks').toCollection().modify(deck => {
    if (!deck.status) deck.status = 'assembled';
  });
});

/**
 * Funções de Acesso aos Dados do IndexedDB
 */

export async function getCollectionArray() {
  try {
    const col = await db.collection.toArray();
    return Array.isArray(col) ? col : [];
  } catch (err) {
    console.error('Erro ao ler coleção do IndexedDB:', err);
    return getFallbackCollection();
  }
}

export async function getLoansArray() {
  try {
    const lns = await db.loans.toArray();
    return Array.isArray(lns) ? lns : [];
  } catch (err) {
    console.error('Erro ao ler empréstimos:', err);
    return [];
  }
}

// Salvar Empréstimo de Carta Solta ou de Deck
export async function addLoan(loanData) {
  const newLoan = {
    id: `loan_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
    cardKey: loanData.cardKey || `${loanData.set}-${loanData.number?.padStart(3, '0')}`,
    nameKey: loanData.nameKey || (loanData.cardName || '').toLowerCase().replace(/[^a-z0-9]/g, ''),
    cardName: loanData.cardName || 'Carta Solta',
    set: loanData.set || '',
    number: loanData.number || '',
    category: loanData.category || 'Geral',
    type: loanData.type || 'borrowed', // 'borrowed' (peguei) ou 'lent' (emprestei)
    playerName: loanData.playerName || 'Desconhecido',
    quantity: parseInt(loanData.quantity, 10) || 1,
    deckId: loanData.deckId || null,
    createdAt: new Date().toISOString()
  };

  await db.loans.put(newLoan);
  return newLoan;
}

// Excluir Empréstimo Solto
export async function deleteLoan(loanId) {
  await db.loans.delete(loanId);
}

// Devolução Parcial de Empréstimo
export async function partialReturnLoan(loanId, returnQty) {
  await db.transaction('rw', db.loans, db.decks, async () => {
    const loan = await db.loans.get(loanId);
    if (!loan) return;

    if (returnQty >= loan.quantity) {
      await db.loans.delete(loanId);
    } else {
      await db.loans.update(loanId, {
        quantity: loan.quantity - returnQty
      });
    }

    // Se o empréstimo estava vinculado a um deck inteiro, verificar se sobrou alguma carta emprestada desse deck
    if (loan.deckId) {
      const remainingLoans = await db.loans.where('deckId').equals(loan.deckId).toArray();
      if (remainingLoans.length === 0) {
        await db.decks.update(loan.deckId, {
          status: 'assembled',
          lentToPlayer: null
        });
      }
    }
  });
}

// Devolução em Lote de Empréstimos (Bulk Delete / Partial)
export async function bulkReturnLoans(loanItems) {
  await db.transaction('rw', db.loans, db.decks, async () => {
    const deckIdsToCheck = new Set();

    for (const item of loanItems) {
      const loanId = typeof item === 'string' ? item : item.loanId;
      const returnQty = typeof item === 'object' ? item.returnQty : null;

      const loan = await db.loans.get(loanId);
      if (!loan) continue;

      if (loan.deckId) deckIdsToCheck.add(loan.deckId);

      if (returnQty && returnQty < loan.quantity) {
        await db.loans.update(loanId, { quantity: loan.quantity - returnQty });
      } else {
        await db.loans.delete(loanId);
      }
    }

    // Checar se decks vinculados ficaram totalmente devolvidos
    for (const deckId of deckIdsToCheck) {
      const remaining = await db.loans.where('deckId').equals(deckId).toArray();
      if (remaining.length === 0) {
        await db.decks.update(deckId, {
          status: 'assembled',
          lentToPlayer: null
        });
      }
    }
  });
}

// Alternar status do deck (Montado: 'assembled' | Desmontado: 'disassembled')
export async function toggleDeckStatusInDb(deckId, newStatus) {
  try {
    await db.decks.update(deckId, {
      status: newStatus,
      updatedAt: new Date().toISOString()
    });
  } catch (err) {
    console.error('Erro ao atualizar status do deck:', err);
  }
}

// Emprestar um Deck Inteiro (todas as 60 cartas vão para empréstimos)
export async function lendEntireDeck(deckId, playerName, deckCards) {
  await db.transaction('rw', db.decks, db.loans, async () => {
    await db.decks.update(deckId, {
      status: 'lent',
      lentToPlayer: playerName,
      updatedAt: new Date().toISOString()
    });

    // Registrar empréstimo para cada carta do deck
    for (const card of (deckCards || [])) {
      const cardKey = card.cardKey || `${card.set}-${card.number?.padStart(3, '0')}`;
      const nameKey = (card.name || '').toLowerCase().replace(/[^a-z0-9]/g, '');

      await db.loans.put({
        id: `loan_deck_${deckId}_${cardKey}`,
        cardKey,
        nameKey,
        cardName: card.name,
        set: card.set,
        number: card.number,
        category: card.category || 'Geral',
        type: 'lent', // Emprestei meu deck para outro jogador
        playerName: playerName,
        quantity: card.count || 1,
        deckId: deckId,
        createdAt: new Date().toISOString()
      });
    }
  });
}

// Receber um Deck Inteiro de Volta (devolve todas as cartas do deck)
export async function returnEntireDeck(deckId) {
  await db.transaction('rw', db.decks, db.loans, async () => {
    await db.decks.update(deckId, {
      status: 'assembled',
      lentToPlayer: null,
      updatedAt: new Date().toISOString()
    });

    // Excluir todos os empréstimos vinculados a este deckId
    const deckLoans = await db.loans.where('deckId').equals(deckId).toArray();
    for (const loan of deckLoans) {
      await db.loans.delete(loan.id);
    }
  });
}

// Excluir Deck com Opção Inteligente de Excluir Apenas Cartas Exclusivas da Coleção
export async function deleteDeckAndCards(deckId, removeExclusiveCards = false) {
  await db.transaction('rw', db.decks, db.collection, db.loans, async () => {
    const deck = await db.decks.get(deckId);
    if (!deck) return;

    if (removeExclusiveCards && deck.cards && deck.cards.length > 0) {
      const allDecks = await db.decks.toArray();
      const otherDecks = allDecks.filter(d => d.id !== deckId);

      // Calcular demanda de cada carta nos OUTROS decks ativos
      const otherDecksDemand = new Map(); // cardKey -> max count required in other decks
      otherDecks.forEach(d => {
        (d.cards || []).forEach(c => {
          const key = c.cardKey || `${c.set}-${c.number?.padStart(3, '0')}`;
          const currentDemand = otherDecksDemand.get(key) || 0;
          otherDecksDemand.set(key, Math.max(currentDemand, c.count || 1));
        });
      });

      // Para cada carta do deck que está sendo excluído:
      for (const card of deck.cards) {
        const cardKey = card.cardKey || `${card.set}-${card.number?.padStart(3, '0')}`;
        const existingInColl = await db.collection.get(cardKey);

        if (existingInColl) {
          const neededByOthers = otherDecksDemand.get(cardKey) || 0;
          const currentOwned = existingInColl.owned || 0;

          // Se possuímos mais do que os outros decks precisam, reduzir a quantidade para a demanda dos outros decks
          if (currentOwned > neededByOthers) {
            if (neededByOthers === 0) {
              // Nenhum outro deck necessita desta carta: excluir totalmente da coleção
              await db.collection.delete(cardKey);
            } else {
              // Outros decks precisam de 'neededByOthers': ajustar estoque mantendo as cartas dos outros decks intocadas
              await db.collection.update(cardKey, {
                owned: neededByOthers,
                updatedAt: new Date().toISOString()
              });
            }
          }
        }
      }
    }

    // Excluir empréstimos vinculados ao deck se houver
    const deckLoans = await db.loans.where('deckId').equals(deckId).toArray();
    for (const loan of deckLoans) {
      await db.loans.delete(loan.id);
    }

    // Excluir a entrada do deck
    await db.decks.delete(deckId);
  });
}

// Salvar ou atualizar quantidade de uma carta na coleção física
export async function setCardOwnedQuantity(cardData, newOwnedQuantity) {
  const cardKey = cardData.cardKey || cardData.id || `${cardData.set}-${cardData.number?.padStart(3, '0')}`;
  const nameKey = (cardData.name || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  const qty = Math.max(0, parseInt(newOwnedQuantity, 10) || 0);

  const existing = await db.collection.get(cardKey);

  if (existing) {
    await db.collection.update(cardKey, {
      owned: qty,
      updatedAt: new Date().toISOString()
    });
  } else {
    await db.collection.put({
      id: cardKey,
      name: cardData.name,
      set: cardData.set,
      number: cardData.number,
      category: cardData.category || 'Geral',
      nameKey,
      owned: qty,
      updatedAt: new Date().toISOString()
    });
  }
}

// Incrementa a quantidade possuída de uma lista de cartas
export async function importCardsToCollection(cardsArray, mode = 'ensure_min') {
  await db.transaction('rw', db.collection, async () => {
    for (const item of cardsArray) {
      const cardKey = item.cardKey || item.id || `${item.set}-${item.number?.padStart(3, '0')}`;
      const nameKey = (item.name || '').toLowerCase().replace(/[^a-z0-9]/g, '');
      const neededQty = item.count || item.owned || 1;

      const existing = await db.collection.get(cardKey);

      if (existing) {
        let newQty = existing.owned;
        if (mode === 'add') {
          newQty += neededQty;
        } else if (mode === 'ensure_min') {
          newQty = Math.max(existing.owned, neededQty);
        }
        await db.collection.update(cardKey, {
          owned: newQty,
          updatedAt: new Date().toISOString()
        });
      } else {
        await db.collection.put({
          id: cardKey,
          name: item.name,
          set: item.set,
          number: item.number,
          category: item.category || 'Geral',
          nameKey,
          owned: neededQty,
          updatedAt: new Date().toISOString()
        });
      }
    }
  });
}

// Excluir uma carta específica da coleção física
export async function deleteSingleCardFromCollection(cardId) {
  try {
    await db.collection.delete(cardId);
  } catch (err) {
    console.error('Erro ao deletar carta da coleção:', err);
  }
}

// Excluir múltiplas cartas da coleção física em lote
export async function deleteMultipleCardsFromCollection(cardIdsArray) {
  try {
    await db.collection.bulkDelete(cardIdsArray);
  } catch (err) {
    console.error('Erro ao deletar cartas em lote da coleção:', err);
  }
}

// Excluir toda a coleção física (limpar)
export async function clearEntireCollection() {
  try {
    await db.collection.clear();
  } catch (err) {
    console.error('Erro ao limpar toda a coleção:', err);
  }
}

// Restaurar Backup Completo JSON
export async function restoreFullBackup(backupData) {
  let decksCount = 0;
  let collectionCount = 0;
  let loansCount = 0;

  await db.transaction('rw', db.decks, db.collection, db.loans, async () => {
    if (backupData.decks && Array.isArray(backupData.decks)) {
      await db.decks.clear();
      await db.decks.bulkPut(backupData.decks);
      decksCount = backupData.decks.length;
    }

    if (backupData.collection && Array.isArray(backupData.collection)) {
      await db.collection.clear();
      await db.collection.bulkPut(backupData.collection);
      collectionCount = backupData.collection.length;
    }

    if (backupData.loans && Array.isArray(backupData.loans)) {
      await db.loans.clear();
      await db.loans.bulkPut(backupData.loans);
      loansCount = backupData.loans.length;
    }
  });

  return { decksCount, collectionCount, loansCount };
}

function getFallbackCollection() {
  try {
    const raw = localStorage.getItem('pkmn_collection');
    return raw ? JSON.parse(raw) : [];
  } catch (e) {
    return [];
  }
}
