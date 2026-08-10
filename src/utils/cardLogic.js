/**
 * Utilitário para cálculo de análise de decks, inventário compartilhado, empréstimos e status de decks (Montado/Desmontado).
 */

/**
 * Análise de um único Deck contra a Coleção do usuário, Empréstimos e Status dos Decks
 * @param {Array} deckCards - Array de cartas do deck [{ count, name, set, number, cardKey, nameKey }]
 * @param {Map} exactMap - Mapa cardKey -> quantidade possuída
 * @param {Map} nameMap - Mapa nameKey -> quantidade possuída
 * @param {string} matchingMode - 'flexible' (por nome) ou 'exact' (por set e número)
 * @param {Array} loans - Lista de todos os empréstimos registrados [{ cardKey, nameKey, type, playerName, quantity }]
 * @param {Array} allDecks - Lista de todos os decks cadastrados no sistema (para checar quais estão Montados/Desmontados)
 * @param {string} currentDeckId - ID do deck atual (para excluir o próprio deck ao calcular localização)
 */
export function analyzeDeckAgainstCollection(
  deckCards, 
  exactMap, 
  nameMap, 
  matchingMode = 'flexible',
  loans = [],
  allDecks = [],
  currentDeckId = null
) {
  let totalRequired = 0;
  let totalOwnedForDeck = 0;
  let totalMissing = 0;

  let totalLooseInBinderForDeck = 0;
  const transfersRequiredList = [];

  // 1. Mapear demandas de outros decks MONTADOS para saber exatamente o consumo de cada carta
  const otherAssembledDecksDemand = new Map(); // nameKey/cardKey -> count used in other assembled decks
  (allDecks || []).forEach(d => {
    if (!d || d.id === currentDeckId || d.status === 'disassembled') return;
    (d.cards || []).forEach(c => {
      if (!c) return;
      const key = matchingMode === 'exact'
        ? (c.cardKey || `${c.set}-${c.number}`)
        : (c.nameKey || (c.name || '').toLowerCase().replace(/[^a-z0-9]/g, ''));
      otherAssembledDecksDemand.set(key, (otherAssembledDecksDemand.get(key) || 0) + (c.count || 1));
    });
  });

  // 2. Criar pool de cartas LIVRES NO FICHÁRIO por nome/key (Estoque Físico Total - Em uso em Decks Montados)
  const remainingLooseBinderPool = new Map();
  if (nameMap && nameMap instanceof Map) {
    nameMap.forEach((totalOwned, key) => {
      // Empréstimos para este nome
      const cardLoans = (loans || []).filter(l => l && (matchingMode === 'exact' ? l.cardKey === key : l.nameKey === key));
      const totalBorrowed = cardLoans.filter(l => l.type === 'borrowed').reduce((sum, l) => sum + (l.quantity || 1), 0);
      const totalLent = cardLoans.filter(l => l.type === 'lent').reduce((sum, l) => sum + (l.quantity || 1), 0);

      const netOwned = Math.max(0, totalOwned + totalBorrowed - totalLent);
      const usedInOtherDecks = otherAssembledDecksDemand.get(key) || 0;
      const looseInBinder = Math.max(0, netOwned - usedInOtherDecks);

      remainingLooseBinderPool.set(key, looseInBinder);
    });
  }

  // Pool flexível secundário para distribuição sequencial de estoque total
  const flexiblePool = new Map();
  if (nameMap && nameMap instanceof Map) {
    nameMap.forEach((qty, nameKey) => {
      flexiblePool.set(nameKey, qty);
    });
  }

  // PASSO 1: Mapear cartas do deck e alocar primeiramente os prints exatos (specificOwned)
  const preparedCards = (deckCards || []).map(card => {
    if (!card) return null;
    const cardKey = card.cardKey || `${card.set}-${card.number?.padStart(3, '0')}`;
    const nameKey = card.nameKey || (card.name || '').toLowerCase().replace(/[^a-z0-9]/g, '');
    const required = card.count || 0;

    const specificOwned = exactMap?.get(cardKey) || 0;
    const nameTotalOwned = nameMap?.get(nameKey) || 0;

    // Empréstimos para esta carta específica
    const cardLoans = (loans || []).filter(l => 
      l && (matchingMode === 'exact' ? l.cardKey === cardKey : (l.nameKey === nameKey || l.cardKey === cardKey))
    );
    const borrowedList = cardLoans.filter(l => l.type === 'borrowed');
    const lentList = cardLoans.filter(l => l.type === 'lent');

    const totalBorrowed = borrowedList.reduce((sum, l) => sum + (l.quantity || 1), 0);
    const totalLent = lentList.reduce((sum, l) => sum + (l.quantity || 1), 0);

    // Alocação exata da versão/print específico
    const exactAllocated = Math.min(required, Math.max(0, specificOwned + totalBorrowed - totalLent));
    
    // Deduzir o valor já alocado de specificOwned do pool flexível por nome
    if (matchingMode !== 'exact' && flexiblePool.has(nameKey)) {
      flexiblePool.set(nameKey, Math.max(0, (flexiblePool.get(nameKey) || 0) - exactAllocated));
    }

    return {
      ...card,
      cardKey,
      nameKey,
      required,
      specificOwned,
      nameTotalOwned,
      exactAllocated,
      totalBorrowed,
      totalLent,
      borrowedList,
      lentList
    };
  }).filter(Boolean);

  // PASSO 2: Alocar o pool flexível e calcular precisamente a disponibilidade no Fichário vs Transferências
  const analyzedCards = preparedCards.map(card => {
    const { cardKey, nameKey, required, specificOwned, nameTotalOwned, exactAllocated, totalBorrowed, totalLent, borrowedList, lentList } = card;

    const groupKey = matchingMode === 'exact' ? cardKey : nameKey;

    let flexAllocated = 0;
    const stillNeeded = Math.max(0, required - exactAllocated);

    if (matchingMode !== 'exact' && stillNeeded > 0 && flexiblePool.has(nameKey)) {
      const availableInPool = flexiblePool.get(nameKey) || 0;
      flexAllocated = Math.min(stillNeeded, availableInPool);
      flexiblePool.set(nameKey, Math.max(0, availableInPool - flexAllocated));
    }

    // Quantidade disponível na coleção física total para esta carta
    const totalPhysicalInCollection = Math.max(0, (matchingMode === 'exact' ? specificOwned : nameTotalOwned) + totalBorrowed - totalLent);
    const netAvailablePhysical = exactAllocated + flexAllocated;
    const availableForDeck = Math.min(required, netAvailablePhysical);
    const missing = Math.max(0, required - netAvailablePhysical);

    // Mapear em quais outros decks MONTADOS esta carta está
    const inOtherAssembledDecks = [];
    (allDecks || []).forEach(d => {
      if (!d || d.id === currentDeckId) return;
      const isAssembled = d.status !== 'disassembled';

      if (isAssembled) {
        const found = (d.cards || []).find(c => 
          c && (matchingMode === 'exact' 
            ? (c.cardKey === cardKey || `${c.set}-${c.number}` === cardKey)
            : ((c.nameKey || (c.name || '').toLowerCase().replace(/[^a-z0-9]/g, '')) === nameKey))
        );
        if (found) {
          inOtherAssembledDecks.push({
            deckId: d.id,
            deckName: d.name,
            count: found.count || 1
          });
        }
      }
    });

    const qtyInAssembledDecks = inOtherAssembledDecks.reduce((sum, d) => sum + d.count, 0);

    // Disponibilidade Livre no Fichário Rastreável
    const currentLoosePool = remainingLooseBinderPool.get(groupKey) ?? Math.max(0, totalPhysicalInCollection - qtyInAssembledDecks);
    const countFromBinder = Math.min(required, currentLoosePool);

    // Abater do pool livre para não duplicar entre múltiplos prints do mesmo Pokémon no mesmo deck
    remainingLooseBinderPool.set(groupKey, Math.max(0, currentLoosePool - countFromBinder));

    // Quantidade que realmente precisa ser transferida de outros decks montados (apenas se o fichário não cobrir tudo)
    const countFromOtherDecks = Math.min(required - countFromBinder, qtyInAssembledDecks);

    totalRequired += required;
    totalOwnedForDeck += availableForDeck;
    totalMissing += missing;
    totalLooseInBinderForDeck += countFromBinder;

    if (countFromOtherDecks > 0 && inOtherAssembledDecks.length > 0) {
      transfersRequiredList.push({
        cardName: card.name,
        set: card.set,
        number: card.number,
        countNeeded: countFromOtherDecks,
        fromDeckName: inOtherAssembledDecks[0].deckName
      });
    }

    let status = 'MISSING';
    if (availableForDeck >= required) {
      status = 'COMPLETE';
    } else if (availableForDeck > 0) {
      status = 'PARTIAL';
    }

    return {
      ...card,
      required,
      specificOwned,
      physicalOwned: netAvailablePhysical,
      totalBorrowed,
      totalLent,
      borrowedList,
      lentList,
      netAvailablePhysical,
      availableForDeck,
      countFromBinder,
      countFromOtherDecks,
      missing,
      status,
      inOtherAssembledDecks,
      qtyInAssembledDecks,
      looseInBinder: currentLoosePool,
      canCoverFromBinderConcurrently: countFromBinder >= required
    };
  });

  const completionPercentage = totalRequired > 0 ? Math.round((totalOwnedForDeck / totalRequired) * 100) : 100;
  
  const canAssembleConcurrently = analyzedCards.every(c => c.canCoverFromBinderConcurrently);
  const isComplete = totalMissing === 0;

  let assemblyReadiness = 'INCOMPLETE';
  if (isComplete && canAssembleConcurrently) {
    assemblyReadiness = 'CONCURRENT';
  } else if (isComplete) {
    assemblyReadiness = 'WITH_TRANSFERS';
  }

  return {
    cards: analyzedCards,
    totalRequired,
    totalOwnedForDeck,
    totalMissing,
    totalLooseInBinderForDeck,
    completionPercentage,
    isComplete,
    canAssembleConcurrently,
    assemblyReadiness,
    transfersRequiredList
  };
}

/**
 * Matriz de Inventário Compartilhado e Status entre Decks
 */
export function calculateSharedInventoryMatrix(decks, collection, matchingMode = 'flexible', loans = []) {
  const cardGroupMap = new Map();

  const collectionExact = new Map();
  const collectionName = new Map();

  for (const item of (collection || [])) {
    if (!item) continue;
    if (item.id) collectionExact.set(item.id, (collectionExact.get(item.id) || 0) + (item.owned || 0));
    if (item.nameKey) collectionName.set(item.nameKey, (collectionName.get(item.nameKey) || 0) + (item.owned || 0));
  }

  (decks || []).forEach(deck => {
    if (!deck) return;
    const isAssembled = deck.status !== 'disassembled';

    (deck.cards || []).forEach(card => {
      if (!card) return;
      const groupKey = matchingMode === 'exact' 
        ? (card.cardKey || `${card.set}-${card.number}`)
        : (card.nameKey || (card.name || '').toLowerCase().replace(/[^a-z0-9]/g, ''));

      if (!cardGroupMap.has(groupKey)) {
        let physicalOwned = 0;
        if (matchingMode === 'exact') {
          physicalOwned = collectionExact.get(groupKey) || 0;
        } else {
          physicalOwned = collectionName.get(groupKey) || 0;
        }

        const cardLoans = (loans || []).filter(l => 
          l && (matchingMode === 'exact' ? l.cardKey === groupKey : l.nameKey === groupKey)
        );

        cardGroupMap.set(groupKey, {
          groupKey,
          name: card.name,
          set: card.set,
          number: card.number,
          category: card.category || 'Geral',
          physicalOwned,
          borrowedList: cardLoans.filter(l => l.type === 'borrowed'),
          lentList: cardLoans.filter(l => l.type === 'lent'),
          decksUsing: []
        });
      }

      const group = cardGroupMap.get(groupKey);
      group.decksUsing.push({
        deckId: deck.id,
        deckName: deck.name,
        isAssembled,
        requiredCount: card.count
      });
    });
  });

  const result = [];
  cardGroupMap.forEach((group) => {
    const totalBorrowed = group.borrowedList.reduce((sum, l) => sum + (l.quantity || 1), 0);
    const totalLent = group.lentList.reduce((sum, l) => sum + (l.quantity || 1), 0);
    const effectiveAvailable = Math.max(0, group.physicalOwned + totalBorrowed - totalLent);

    const maxSingleDeckDemand = group.decksUsing.reduce((max, d) => Math.max(max, d.requiredCount), 0);
    const totalConcurrentDemand = group.decksUsing.reduce((sum, d) => sum + d.requiredCount, 0);
    
    const canPlayAnyDeck = effectiveAvailable >= maxSingleDeckDemand;
    const canPlayAllSimultaneously = effectiveAvailable >= totalConcurrentDemand;

    const missingForAnySingleDeck = Math.max(0, maxSingleDeckDemand - effectiveAvailable);

    result.push({
      ...group,
      totalBorrowed,
      totalLent,
      effectiveAvailable,
      maxSingleDeckDemand,
      totalConcurrentDemand,
      canPlayAnyDeck,
      canPlayAllSimultaneously,
      missingForAnySingleDeck,
      deckCount: group.decksUsing.length
    });
  });

  return result.sort((a, b) => b.deckCount - a.deckCount || b.maxSingleDeckDemand - a.maxSingleDeckDemand);
}
