import React, { useState, useMemo, useRef } from 'react';
import { getCardTypeColors } from '../utils/cardApi';
import { parsePtcglDeck } from '../utils/ptcglParser';
import { 
  Library, Search, Plus, Minus, Filter, Download, Upload, Trash2, 
  CheckSquare, Square, AlertOctagon, PlusCircle, FileText, Check, X, Layers, Database
} from 'lucide-react';

export default function CollectionView({ 
  collection, 
  decks, 
  onUpdateCardQty, 
  onDeleteSingleCard, 
  onDeleteMultipleCards, 
  onClearCollection,
  onAddBulkCards,
  onExportBackup,
  onImportBackup
}) {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [selectedSet, setSelectedSet] = useState('ALL');

  // File input ref for backup import
  const fileInputRef = useRef(null);

  // Estado para Seleção Múltipla de Exclusão
  const [selectedCardIds, setSelectedCardIds] = useState([]);
  const [confirmClearAll, setConfirmClearAll] = useState(false);
  const [confirmDeleteSelected, setConfirmDeleteSelected] = useState(false);

  // Estado para Modal de Cadastrar Bulk (Cartas Avulsas)
  const [showBulkModal, setShowBulkModal] = useState(false);
  const [bulkMode, setBulkMode] = useState('text'); // 'text' | 'form'

  // Form de Bulk Rápido
  const [formName, setFormName] = useState('');
  const [formSet, setFormSet] = useState('SVI');
  const [formNumber, setFormNumber] = useState('001');
  const [formCategory, setFormCategory] = useState('Pokémon');
  const [formQty, setFormQty] = useState(1);

  // Texto de Bulk em Lote
  const [bulkText, setBulkText] = useState('');

  // Mapear em quais decks cada carta é usada
  const deckUsageMap = useMemo(() => {
    const map = new Map();

    decks.forEach(deck => {
      (deck.cards || []).forEach(card => {
        const key = card.nameKey || (card.name || '').toLowerCase().replace(/[^a-z0-9]/g, '');
        if (!map.has(key)) map.set(key, []);
        const list = map.get(key);
        if (!list.includes(deck.name)) {
          list.push(deck.name);
        }
      });
    });

    return map;
  }, [decks]);

  // Lista de expansões únicas na coleção
  const setList = useMemo(() => {
    const sets = new Set(collection.map(c => c.set).filter(Boolean));
    return Array.from(sets).sort();
  }, [collection]);

  // Filtragem
  const filteredCollection = useMemo(() => {
    return collection.filter(card => {
      const nameMatch = (card.name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
                        (card.id || '').toLowerCase().includes(searchTerm.toLowerCase());
      
      const catMatch = selectedCategory === 'ALL' || card.category === selectedCategory;
      const setMatch = selectedSet === 'ALL' || card.set === selectedSet;

      return nameMatch && catMatch && setMatch;
    });
  }, [collection, searchTerm, selectedCategory, selectedSet]);

  const totalPhysicalCards = useMemo(() => {
    return collection.reduce((sum, c) => sum + (c.owned || 0), 0);
  }, [collection]);

  // Handlers de Seleção Múltipla
  const toggleSelectCard = (id) => {
    if (selectedCardIds.includes(id)) {
      setSelectedCardIds(selectedCardIds.filter(cardId => cardId !== id));
    } else {
      setSelectedCardIds([...selectedCardIds, id]);
    }
  };

  const toggleSelectAll = () => {
    if (selectedCardIds.length === filteredCollection.length) {
      setSelectedCardIds([]);
    } else {
      setSelectedCardIds(filteredCollection.map(c => c.id));
    }
  };

  const handleExecuteDeleteSelected = () => {
    onDeleteMultipleCards(selectedCardIds);
    setSelectedCardIds([]);
    setConfirmDeleteSelected(false);
  };

  // Handler para Salvar Bulk
  const handleSaveBulk = () => {
    if (bulkMode === 'form') {
      if (!formName.trim()) return alert('Por favor, informe o nome da carta.');
      const cardKey = `${formSet.toUpperCase().trim()}-${formNumber.trim().padStart(3, '0')}`;
      
      onAddBulkCards([{
        cardKey,
        name: formName.trim(),
        set: formSet.toUpperCase().trim(),
        number: formNumber.trim(),
        category: formCategory,
        count: parseInt(formQty, 10) || 1
      }]);

      setFormName('');
      setShowBulkModal(false);
    } else {
      if (!bulkText.trim()) return alert('Por favor, cole a lista de cartas.');
      const parsed = parsePtcglDeck(bulkText);
      if (parsed.cards.length === 0) return alert('Nenhuma carta válida identificada no texto.');
      
      onAddBulkCards(parsed.cards);
      setBulkText('');
      setShowBulkModal(false);
    }
  };

  // Handler para importar backup JSON do disco
  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const json = JSON.parse(event.target.result);
        onImportBackup(json);
      } catch (err) {
        alert('Erro ao ler o arquivo JSON de backup.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 space-y-6 animate-fadeIn">
      
      {/* Input de Arquivo Oculto para Restaurar Backup */}
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileChange}
        accept=".json"
        className="hidden"
      />

      {/* Cabeçalho */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-100 flex items-center gap-2">
            <Library className="w-6 h-6 text-amber-400" />
            Minha Coleção de Cartas Físicas
          </h2>
          <p className="text-slate-400 text-sm mt-1">
            Estoque total de cartas físicas em sua posse (em decks ou avulsas na pasta/caixa).
          </p>
        </div>

        {/* Estatísticas & Botões de Ação de Bulk e Backup */}
        <div className="flex items-center gap-3 flex-wrap">
          <button
            onClick={() => setShowBulkModal(true)}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-amber-600 to-emerald-600 hover:from-amber-500 hover:to-emerald-500 text-white font-semibold text-xs shadow-lg shadow-amber-600/30 transition-all cursor-pointer"
          >
            <PlusCircle className="w-4 h-4" />
            Cadastrar Cartas Avulsas (Bulk)
          </button>

          <div className="bg-slate-900 border border-slate-800 px-4 py-2 rounded-xl text-right">
            <span className="text-[10px] text-slate-400 uppercase font-semibold block">Total de Cartas</span>
            <span className="text-lg font-extrabold text-amber-400 font-mono">{totalPhysicalCards} cartas</span>
          </div>

          {/* Grupo de Backup Completo (Exportar / Importar) */}
          <div className="flex items-center space-x-1 bg-slate-900 border border-slate-800 p-1 rounded-xl">
            <button
              onClick={onExportBackup}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 transition-colors text-xs font-semibold cursor-pointer"
              title="Salva um backup completo contendo TODOS os seus Decks, Coleção de Cartas e Empréstimos em um arquivo JSON"
            >
              <Download className="w-4 h-4 text-emerald-400" />
              <span>Exportar Tudo</span>
            </button>

            <div className="h-4 w-px bg-slate-800" />

            <button
              onClick={() => fileInputRef.current?.click()}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 transition-colors text-xs font-semibold cursor-pointer"
              title="Carrega um arquivo JSON de backup e restaura Decks, Coleção e Empréstimos"
            >
              <Upload className="w-4 h-4 text-indigo-400" />
              <span>Restaurar Backup</span>
            </button>
          </div>
        </div>
      </div>

      {/* Barra de Busca, Filtros e Ações em Lote */}
      <div className="glass-panel p-4 rounded-2xl space-y-3">
        <div className="flex flex-col md:flex-row items-center gap-4">
          {/* Campo de Busca */}
          <div className="relative flex-1 w-full">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Buscar por nome ou código (ex: Ultra Ball, OBF-026)..."
              className="w-full pl-10 pr-4 py-2 rounded-xl bg-slate-900/90 border border-slate-800 text-white placeholder-slate-500 focus:outline-none focus:border-amber-500 text-sm"
            />
          </div>

          {/* Filtro por Categoria */}
          <div className="flex items-center space-x-2 w-full md:w-auto">
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-200 text-xs focus:outline-none focus:border-amber-500 cursor-pointer"
            >
              <option value="ALL">Todas as Categorias</option>
              <option value="Pokémon">Pokémon</option>
              <option value="Treinador">Treinador</option>
              <option value="Energia">Energia</option>
            </select>

            {/* Filtro por Expansão */}
            <select
              value={selectedSet}
              onChange={(e) => setSelectedSet(e.target.value)}
              className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-200 text-xs focus:outline-none focus:border-amber-500 cursor-pointer"
            >
              <option value="ALL">Todas as Expansões</option>
              {setList.map(s => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Barra de Seleção Múltipla e Limpeza */}
        <div className="flex items-center justify-between pt-2 border-t border-slate-800 text-xs">
          <div className="flex items-center space-x-3">
            <button
              onClick={toggleSelectAll}
              className="flex items-center gap-1.5 text-slate-300 hover:text-white transition-colors cursor-pointer"
            >
              {selectedCardIds.length > 0 && selectedCardIds.length === filteredCollection.length ? (
                <CheckSquare className="w-4 h-4 text-indigo-400" />
              ) : (
                <Square className="w-4 h-4 text-slate-500" />
              )}
              <span>Selecionar Todos ({selectedCardIds.length})</span>
            </button>

            {selectedCardIds.length > 0 && (
              <div className="flex items-center gap-2">
                {confirmDeleteSelected ? (
                  <div className="flex items-center gap-1 bg-red-950 border border-red-800 px-2 py-1 rounded-lg animate-fadeIn">
                    <span className="text-red-300 font-semibold">Excluir {selectedCardIds.length} cartas?</span>
                    <button
                      onClick={handleExecuteDeleteSelected}
                      className="px-2 py-0.5 bg-red-600 text-white font-bold rounded cursor-pointer hover:bg-red-500"
                    >
                      Sim, Excluir
                    </button>
                    <button
                      onClick={() => setConfirmDeleteSelected(false)}
                      className="px-2 py-0.5 bg-slate-800 text-slate-300 font-bold rounded cursor-pointer hover:bg-slate-700"
                    >
                      Cancelar
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => setConfirmDeleteSelected(true)}
                    className="flex items-center gap-1.5 px-3 py-1 rounded-lg bg-red-950/80 border border-red-800 text-red-300 hover:bg-red-900 font-semibold transition-all cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Excluir Selecionadas ({selectedCardIds.length})
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Limpar Toda a Coleção */}
          {confirmClearAll ? (
            <div className="flex items-center gap-1 bg-red-950 border border-red-800 px-2 py-1 rounded-lg animate-fadeIn">
              <span className="text-red-300 font-semibold">Zerar TODA a coleção?</span>
              <button
                onClick={() => { onClearCollection(); setConfirmClearAll(false); }}
                className="px-2 py-0.5 bg-red-600 text-white font-bold rounded cursor-pointer hover:bg-red-500"
              >
                Sim, Limpar Tudo
              </button>
              <button
                onClick={() => setConfirmClearAll(false)}
                className="px-2 py-0.5 bg-slate-800 text-slate-300 font-bold rounded cursor-pointer hover:bg-slate-700"
              >
                Cancelar
              </button>
            </div>
          ) : (
            <button
              onClick={() => setConfirmClearAll(true)}
              className="text-slate-500 hover:text-red-400 transition-colors text-xs flex items-center gap-1 cursor-pointer"
              title="Apagar todas as cartas físicas salvas da coleção"
            >
              <AlertOctagon className="w-3.5 h-3.5" />
              Limpar Toda a Coleção
            </button>
          )}
        </div>
      </div>

      {/* Lista / Grade da Coleção */}
      {filteredCollection.length === 0 ? (
        <div className="glass-panel p-12 rounded-2xl text-center space-y-3">
          <p className="text-slate-400 text-sm">
            Nenhuma carta física encontrada na sua coleção.
          </p>
          <button
            onClick={() => setShowBulkModal(true)}
            className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs cursor-pointer inline-flex items-center gap-2"
          >
            <PlusCircle className="w-4 h-4" />
            Cadastrar Minhas Primeiras Cartas
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredCollection.map(card => {
            const typeStyle = getCardTypeColors(card.category, card.name);
            const usedDecks = deckUsageMap.get(card.nameKey) || [];
            const isSelected = selectedCardIds.includes(card.id);

            return (
              <div
                key={card.id}
                className={`glass-card p-4 rounded-xl border flex items-center justify-between space-x-3 transition-all relative ${
                  isSelected ? 'border-indigo-500 bg-indigo-950/20' : 'border-slate-800/80'
                }`}
              >
                {/* Checkbox de Seleção Múltipla */}
                <button
                  onClick={() => toggleSelectCard(card.id)}
                  className="p-1 text-slate-500 hover:text-indigo-400 transition-colors cursor-pointer shrink-0"
                >
                  {isSelected ? (
                    <CheckSquare className="w-5 h-5 text-indigo-400" />
                  ) : (
                    <Square className="w-5 h-5 text-slate-600" />
                  )}
                </button>

                {/* Detalhes da Carta */}
                <div className="space-y-1.5 flex-1 min-w-0">
                  <div className="flex items-center space-x-2">
                    <span className={`px-2 py-0.5 text-[10px] font-bold rounded border ${typeStyle.badge}`}>
                      {card.set} {card.number}
                    </span>
                    <span className="text-[10px] text-slate-400">
                      {card.category}
                    </span>
                  </div>

                  <h4 className="font-semibold text-sm text-white truncate" title={card.name}>
                    {card.name}
                  </h4>

                  {/* Decks em uso */}
                  {usedDecks.length > 0 ? (
                    <div className="flex items-center gap-1 flex-wrap pt-0.5">
                      <span className="text-[10px] text-indigo-400 font-medium">Decks:</span>
                      {usedDecks.map((dName, i) => (
                        <span key={i} className="px-1.5 py-0.5 rounded bg-indigo-950/60 border border-indigo-800/40 text-[10px] text-indigo-300 truncate max-w-[120px]">
                          {dName}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <span className="text-[10px] text-slate-500 italic block">Carta avulsa (Sem deck)</span>
                  )}
                </div>

                {/* Seletor de Quantidade + Botão Excluir Individual */}
                <div className="flex items-center space-x-2 shrink-0">
                  <div className="flex flex-col items-center space-y-1 bg-slate-950 p-2 rounded-xl border border-slate-800">
                    <span className="text-[10px] text-slate-400 uppercase font-semibold">Possuídas</span>
                    <div className="flex items-center space-x-1">
                      <button
                        onClick={() => onUpdateCardQty(card, Math.max(0, (card.owned || 0) - 1))}
                        className="w-6 h-6 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 flex items-center justify-center transition-colors cursor-pointer"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="font-mono text-sm font-bold text-amber-400 px-1">
                        {card.owned || 0}
                      </span>
                      <button
                        onClick={() => onUpdateCardQty(card, (card.owned || 0) + 1)}
                        className="w-6 h-6 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 flex items-center justify-center transition-colors cursor-pointer"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>
                  </div>

                  {/* Lixeira Individual */}
                  <button
                    onClick={() => onDeleteSingleCard(card.id)}
                    className="p-2 rounded-lg text-slate-500 hover:text-red-400 hover:bg-red-950/40 transition-colors cursor-pointer border border-transparent hover:border-red-900/50"
                    title="Excluir esta carta da coleção"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

              </div>
            );
          })}
        </div>
      )}

      {/* Modal de Cadastrar Cartas Avulsas (Bulk) */}
      {showBulkModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 animate-fadeIn">
          <div className="glass-panel max-w-xl w-full p-6 rounded-2xl space-y-5 border border-slate-800 relative">
            
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center space-x-2">
                <PlusCircle className="w-5 h-5 text-amber-400" />
                <h3 className="text-lg font-bold text-white">Cadastrar Cartas Avulsas (Bulk)</h3>
              </div>
              <button
                onClick={() => setShowBulkModal(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Alternar modo Form Manual vs Lote Texto */}
            <div className="flex items-center space-x-2 bg-slate-900 p-1 rounded-xl text-xs font-semibold">
              <button
                onClick={() => setBulkMode('text')}
                className={`flex-1 py-2 rounded-lg flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                  bulkMode === 'text' ? 'bg-indigo-600 text-white shadow' : 'text-slate-400 hover:text-white'
                }`}
              >
                <FileText className="w-4 h-4" />
                Colar Lista em Lote (Bulk Text)
              </button>
              <button
                onClick={() => setBulkMode('form')}
                className={`flex-1 py-2 rounded-lg flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                  bulkMode === 'form' ? 'bg-indigo-600 text-white shadow' : 'text-slate-400 hover:text-white'
                }`}
              >
                <Plus className="w-4 h-4" />
                Formulário Rápido (1 Carta)
              </button>
            </div>

            {bulkMode === 'text' ? (
              <div className="space-y-3">
                <p className="text-xs text-slate-400">
                  Cole uma lista de cartas soltas que você tem nas suas pastas ou caixas. O formato aceita o padrão PTCGL (ex: <i>4 Ultra Ball SVI 196</i> ou <i>10 Basic {`{R}`} Energy SVE 2</i>).
                </p>
                <textarea
                  value={bulkText}
                  onChange={(e) => setBulkText(e.target.value)}
                  placeholder={`Exemplo de Bulk:\n4 Ultra Ball SVI 196\n2 Boss's Orders PAL 172\n10 Basic {R} Energy SVE 2`}
                  rows={8}
                  className="w-full px-4 py-3 rounded-xl bg-slate-900/90 border border-slate-800 text-white font-mono text-xs placeholder-slate-600 focus:outline-none focus:border-amber-500 leading-relaxed resize-y"
                />
              </div>
            ) : (
              <div className="space-y-4">
                <div>
                  <label className="block text-xs text-slate-300 font-semibold mb-1">Nome da Carta</label>
                  <input
                    type="text"
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    placeholder="Ex: Pikachu, Ultra Ball, Boss's Orders"
                    className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-white text-sm focus:outline-none focus:border-amber-500"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-slate-300 font-semibold mb-1">Expansão / Set</label>
                    <input
                      type="text"
                      value={formSet}
                      onChange={(e) => setFormSet(e.target.value)}
                      placeholder="Ex: OBF, SVI, TEF"
                      className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-white text-sm focus:outline-none focus:border-amber-500 uppercase font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-300 font-semibold mb-1">Número</label>
                    <input
                      type="text"
                      value={formNumber}
                      onChange={(e) => setFormNumber(e.target.value)}
                      placeholder="Ex: 026, 196"
                      className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-white text-sm focus:outline-none focus:border-amber-500 font-mono"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-slate-300 font-semibold mb-1">Categoria</label>
                    <select
                      value={formCategory}
                      onChange={(e) => setFormCategory(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-white text-sm focus:outline-none focus:border-amber-500"
                    >
                      <option value="Pokémon">Pokémon</option>
                      <option value="Treinador">Treinador</option>
                      <option value="Energia">Energia</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs text-slate-300 font-semibold mb-1">Quantidade Possuída</label>
                    <input
                      type="number"
                      min="1"
                      value={formQty}
                      onChange={(e) => setFormQty(parseInt(e.target.value, 10) || 1)}
                      className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-white text-sm focus:outline-none focus:border-amber-500 font-mono"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Ações do Modal */}
            <div className="flex items-center justify-end space-x-3 pt-3 border-t border-slate-800">
              <button
                onClick={() => setShowBulkModal(false)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold transition-colors cursor-pointer"
              >
                Cancelar
              </button>
              <button
                onClick={handleSaveBulk}
                className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold shadow-md transition-colors cursor-pointer flex items-center gap-1.5"
              >
                <Check className="w-4 h-4" />
                Adicionar à Coleção
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
