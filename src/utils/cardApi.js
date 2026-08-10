/**
 * Utilitário para busca e cache de imagens de cartas Pokémon TCG.
 */

const imageCache = new Map();

// Mapeamento de códigos PTCGL para códigos de set da API Pokémon TCG
const SET_CODE_MAP = {
  'SVI': 'sv1',
  'PAL': 'sv2',
  'OBF': 'sv3',
  'MEW': 'sv3pt5',
  'PAR': 'sv4',
  'PAF': 'sv4pt5',
  'TEF': 'sv5',
  'TWM': 'sv6',
  'SFA': 'sv6pt5',
  'SCR': 'sv7',
  'SSP': 'sv8',
  'PRE': 'sv8pt5',
  'ASR': 'swsh10',
  'LOR': 'swsh11',
  'SIT': 'swsh12',
  'CRZ': 'swsh12pt5',
  'BRS': 'swsh9',
  'FST': 'swsh8',
  'EVS': 'swsh7',
  'CRE': 'swsh6',
  'BST': 'swsh5',
  'VIV': 'swsh4',
  'CPA': 'swsh3pt5',
  'DAA': 'swsh3',
  'RCL': 'swsh2',
  'SSH': 'swsh1',
  'SVE': 'sve'
};

/**
 * Obtém a URL da imagem da carta ou fallback inteligente
 */
export function getCardImageUrl(setCode, number, cardName) {
  const cacheKey = `${setCode}-${number}`;
  if (imageCache.has(cacheKey)) return imageCache.get(cacheKey);

  const cleanSet = (setCode || '').toUpperCase().trim();
  const cleanNum = (number || '').replace(/^0+/, ''); // remove zeros à esquerda se houver

  const apiSet = SET_CODE_MAP[cleanSet] || cleanSet.toLowerCase();

  // Tentar URL direta de imagem de alta qualidade do repositório da Pokemontcg.io
  const imageUrl = `https://images.pokemontcg.io/${apiSet}/${cleanNum}_hires.png`;
  
  imageCache.set(cacheKey, imageUrl);
  return imageUrl;
}

/**
 * Retorna as cores de estilo visual baseado no tipo/categoria da carta
 */
export function getCardTypeColors(category, cardName = '') {
  const nameLower = (cardName || '').toLowerCase();
  const catLower = (category || '').toLowerCase();
  
  if (catLower.includes('treinador') || catLower.includes('trainer')) {
    return {
      bg: 'from-cyan-950/80 to-slate-900',
      border: 'border-cyan-500/40',
      text: 'text-cyan-400',
      badge: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/30'
    };
  }

  if (catLower.includes('energia') || catLower.includes('energy')) {
    return {
      bg: 'from-amber-950/80 to-slate-900',
      border: 'border-amber-500/40',
      text: 'text-amber-400',
      badge: 'bg-amber-500/20 text-amber-300 border-amber-500/30'
    };
  }

  // Pokémon por Tipo Elementar
  if (nameLower.includes('{r}') || nameLower.includes('fire') || nameLower.includes('charizard') || nameLower.includes('charmander') || nameLower.includes('fogo')) {
    return { bg: 'from-red-950/80 to-slate-900', border: 'border-red-500/40', text: 'text-red-400', badge: 'bg-red-500/20 text-red-300 border-red-500/30' };
  }
  if (nameLower.includes('{w}') || nameLower.includes('water') || nameLower.includes('greninja') || nameLower.includes('água')) {
    return { bg: 'from-blue-950/80 to-slate-900', border: 'border-blue-500/40', text: 'text-blue-400', badge: 'bg-blue-500/20 text-blue-300 border-blue-500/30' };
  }
  if (nameLower.includes('{g}') || nameLower.includes('grass') || nameLower.includes('planta')) {
    return { bg: 'from-emerald-950/80 to-slate-900', border: 'border-emerald-500/40', text: 'text-emerald-400', badge: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30' };
  }
  if (nameLower.includes('{l}') || nameLower.includes('lightning') || nameLower.includes('pika') || nameLower.includes('raio')) {
    return { bg: 'from-yellow-950/80 to-slate-900', border: 'border-yellow-500/40', text: 'text-yellow-400', badge: 'bg-yellow-500/20 text-yellow-300 border-yellow-500/30' };
  }
  if (nameLower.includes('{p}') || nameLower.includes('psychic') || nameLower.includes('gardevoir') || nameLower.includes('psíquico')) {
    return { bg: 'from-purple-950/80 to-slate-900', border: 'border-purple-500/40', text: 'text-purple-400', badge: 'bg-purple-500/20 text-purple-300 border-purple-500/30' };
  }

  // Padrão de Pokémon Geral
  return {
    bg: 'from-indigo-950/80 to-slate-900',
    border: 'border-indigo-500/40',
    text: 'text-indigo-300',
    badge: 'bg-indigo-500/20 text-indigo-300 border-indigo-500/30'
  };
}
