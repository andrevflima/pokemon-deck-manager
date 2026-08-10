/**
 * Parser para exportação de listas de decks do Pokémon TCG Live (PTCGL).
 * Suporta formatos em Português (Pokémon, Treinador, Energia) e Inglês (Pokemon, Trainer, Energy).
 */

export function parsePtcglDeck(text) {
  if (!text || typeof text !== 'string') {
    return { name: 'Novo Deck', cards: [], errors: ['Nenhum texto fornecido'] };
  }

  const lines = text.split(/\r?\n/).map(line => line.trim()).filter(Boolean);
  const cards = [];
  const errors = [];
  
  let currentCategory = 'Geral';
  let deckNameCandidate = '';

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    // Ignorar comentários ou linhas vazias
    if (line.startsWith('//') || line.startsWith('#')) continue;

    // Título do Deck (ex: "Deck: Charizard ex" ou primeira linha se não tiver formato padrão)
    if (line.toLowerCase().startsWith('deck:') || line.toLowerCase().startsWith('nome:')) {
      deckNameCandidate = line.replace(/^(deck:|nome:)/i, '').trim();
      continue;
    }

    // Identificação de seções/categorias
    const lowerLine = line.toLowerCase();
    if (lowerLine.startsWith('pokémon:') || lowerLine.startsWith('pokemon:') || lowerLine === 'pokémon' || lowerLine === 'pokemon') {
      currentCategory = 'Pokémon';
      continue;
    }
    if (lowerLine.startsWith('treinador:') || lowerLine.startsWith('trainer:') || lowerLine.startsWith('treinadores:') || lowerLine === 'treinador' || lowerLine === 'trainer') {
      currentCategory = 'Treinador';
      continue;
    }
    if (lowerLine.startsWith('energia:') || lowerLine.startsWith('energy:') || lowerLine.startsWith('energias:') || lowerLine === 'energia' || lowerLine === 'energy') {
      currentCategory = 'Energia';
      continue;
    }

    // Padrão de linha do PTCGL:
    // Exemplo: "4 Charmander OBF 26"
    // Exemplo: "3 Basic {R} Energy SVE 2"
    // Exemplo: "1 Charizard ex PR-SV 56"
    const match = line.match(/^(\d+)\s+(.+?)\s+([A-Z0-9]{2,6}(?:-[A-Z0-9]+)?)\s+(\d+|[A-Z0-9]+)$/i);

    if (match) {
      const count = parseInt(match[1], 10);
      let cardName = match[2].trim();
      const setCode = match[3].toUpperCase().trim();
      const collectorNumber = match[4].trim();

      if (cardName.includes('Basic') || cardName.includes('Energia Básica')) {
        cardName = normalizeEnergyName(cardName);
      }

      const cardKey = `${setCode}-${collectorNumber.padStart(3, '0')}`;
      const nameKey = cardName.toLowerCase().replace(/[^a-z0-9]/g, '');

      cards.push({
        count,
        name: cardName,
        set: setCode,
        number: collectorNumber,
        category: currentCategory,
        cardKey,
        nameKey,
        rawLine: line
      });
    } else {
      if (!deckNameCandidate && i === 0 && !line.includes(':')) {
        deckNameCandidate = line;
      } else {
        const fallbackMatch = line.match(/^(\d+)\s+(.+)$/);
        if (fallbackMatch) {
          const count = parseInt(fallbackMatch[1], 10);
          const fullName = fallbackMatch[2].trim();
          cards.push({
            count,
            name: fullName,
            set: 'GEN',
            number: '000',
            category: currentCategory,
            cardKey: `GEN-${fullName.toLowerCase().replace(/[^a-z0-9]/g, '')}`,
            nameKey: fullName.toLowerCase().replace(/[^a-z0-9]/g, ''),
            rawLine: line
          });
        }
      }
    }
  }

  if (!deckNameCandidate) {
    const mainPokemon = cards.find(c => c.category === 'Pokémon' && c.count >= 2);
    if (mainPokemon) {
      deckNameCandidate = `Deck ${mainPokemon.name}`;
    } else {
      deckNameCandidate = `Deck Importado (${new Date().toLocaleDateString('pt-BR')})`;
    }
  }

  return {
    name: deckNameCandidate,
    cards,
    totalCards: cards.reduce((sum, c) => sum + c.count, 0),
    errors
  };
}

function normalizeEnergyName(name) {
  if (name.includes('{R}') || name.toLowerCase().includes('fire')) return 'Energia Básica {R} (Fogo)';
  if (name.includes('{W}') || name.toLowerCase().includes('water')) return 'Energia Básica {W} (Água)';
  if (name.includes('{G}') || name.toLowerCase().includes('grass')) return 'Energia Básica {G} (Planta)';
  if (name.includes('{L}') || name.toLowerCase().includes('lightning')) return 'Energia Básica {L} (Raios)';
  if (name.includes('{P}') || name.toLowerCase().includes('psychic')) return 'Energia Básica {P} (Psíquico)';
  if (name.includes('{F}') || name.toLowerCase().includes('fighting')) return 'Energia Básica {F} (Luta)';
  if (name.includes('{D}') || name.toLowerCase().includes('darkness')) return 'Energia Básica {D} (Escuridão)';
  if (name.includes('{M}') || name.toLowerCase().includes('metal')) return 'Energia Básica {M} (Metal)';
  if (name.includes('{Y}') || name.toLowerCase().includes('fairy')) return 'Energia Básica {Y} (Fada)';
  return name;
}
