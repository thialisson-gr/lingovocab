import React, { useState } from "react";
import { Sentence } from "../types";
import { Search, Filter, Trash2, Calendar, Layout, ChevronRight, CheckCircle, Check, Circle, AlertCircle, Volume2 } from "lucide-react";

interface VaultTabProps {
  sentences: Sentence[];
  selectedIdsForPractice: string[];
  onTogglePracticeId: (id: string) => void;
  onSelectAllPracticeIds: (ids: string[]) => void;
  onDeselectAllPracticeIds: () => void;
  onSelectSentence: (sentence: Sentence) => void;
  selectedSentence: Sentence | null;
  onDeleteSentence: (id: string) => void;
  onJumpToArcade: () => void;
}

export default function VaultTab({
  sentences,
  selectedIdsForPractice,
  onTogglePracticeId,
  onSelectAllPracticeIds,
  onDeselectAllPracticeIds,
  onSelectSentence,
  selectedSentence,
  onDeleteSentence,
  onJumpToArcade
}: VaultTabProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [activeLanguageFilter, setActiveLanguageFilter] = useState("Todos");

  // Determine language colors for border/pills
  const getLanguageColor = (lang: string) => {
    const l = lang.toLowerCase();
    if (l.includes("jap")) return "border-blue-500 bg-blue-50 dark:bg-blue-950/20 text-blue-700 dark:text-blue-300";
    if (l.includes("fra") || l === "fr") return "border-red-500 bg-red-50 dark:bg-red-950/20 text-red-750 dark:text-red-300";
    if (l.includes("ing") || l.includes("eng")) return "border-indigo-500 bg-indigo-50 dark:bg-indigo-950/20 text-indigo-750 dark:text-indigo-300";
    if (l.includes("esp") || l.includes("spa")) return "border-amber-500 bg-amber-50 dark:bg-amber-950/20 text-amber-700 dark:text-amber-300";
    if (l.includes("ita")) return "border-emerald-500 bg-emerald-50 dark:bg-emerald-950/20 text-emerald-700 dark:text-emerald-300";
    if (l.includes("ale") || l.includes("deu")) return "border-zinc-500 bg-zinc-50 dark:bg-zinc-950/20 text-zinc-700 dark:text-zinc-300";
    return "border-purple-500 bg-purple-50 dark:bg-purple-950/20 text-purple-750 dark:text-purple-350";
  };

  const getCardBgColor = (lang: string, isCurrentDetail: boolean) => {
    if (isCurrentDetail) {
      return "bg-purple-100/90 dark:bg-purple-950/40 translate-x-1";
    }
    const l = lang.toLowerCase();
    if (l.includes("jap")) {
      return "bg-[#fff2f4] dark:bg-rose-950/20";
    }
    if (l.includes("fra") || l === "fr") {
      return "bg-[#f0f4ff] dark:bg-indigo-950/20";
    }
    if (l.includes("ing") || l.includes("eng")) {
      return "bg-[#f2fcf6] dark:bg-emerald-950/15";
    }
    if (l.includes("esp") || l.includes("spa")) {
      return "bg-[#fffbee] dark:bg-amber-950/20";
    }
    if (l.includes("ita")) {
      return "bg-[#f2fff7] dark:bg-green-950/15";
    }
    return "bg-stone-50 dark:bg-zinc-805";
  };

  const getComplexityColor = (level: string) => {
    if (level === "Iniciante") return "bg-green-500 text-white";
    if (level === "Intermediário") return "bg-yellow-500 text-black";
    return "bg-red-500 text-white";
  };

  // Filter sentences based on search and language filter
  const getSpeakableText = (html: string, fallbackText: string) => {
    if (!html) return fallbackText;
    const withoutRt = html.replace(/<rt>([\s\S]*?)<\/rt>/gi, "");
    const doc = new DOMParser().parseFromString(withoutRt, "text/html");
    return doc.body.textContent || doc.body.innerText || fallbackText;
  };

  const handleSpeak = (e: React.MouseEvent, textcomFurigana: string, originalText: string, idioma: string) => {
    e.stopPropagation(); // Prevent toggling selection
    if (!window.speechSynthesis) {
      alert("Seu navegador não oferece suporte para síntese de voz (TTS).");
      return;
    }
    
    window.speechSynthesis.cancel();
    const cleanText = getSpeakableText(textcomFurigana, originalText);
    const utterance = new SpeechSynthesisUtterance(cleanText);
    
    const lang = idioma.toLowerCase();
    if (lang.includes("jap") || lang === "ja") {
      utterance.lang = "ja-JP";
    } else if (lang.includes("fra") || lang === "fr") {
      utterance.lang = "fr-FR";
    } else {
      utterance.lang = "en-US";
    }
    
    utterance.rate = 0.85; // Slightly slower for speech learners
    window.speechSynthesis.speak(utterance);
  };

  const filteredSentences = sentences.filter(sent => {
    const matchesSearch = 
      sent.texto_original.toLowerCase().includes(searchTerm.toLowerCase()) ||
      sent.traducao_contextual.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (sent.explicacao_gramatical && sent.explicacao_gramatical.toLowerCase().includes(searchTerm.toLowerCase()));
    
    if (activeLanguageFilter === "Todos") return matchesSearch;
    return sent.idioma_detectado.toLowerCase().includes(activeLanguageFilter.toLowerCase()) && matchesSearch;
  });

  const handleSelectAll = () => {
    const visibleIds = filteredSentences.map(s => s.id);
    onSelectAllPracticeIds(visibleIds);
  };

  return (
    <div className="space-y-4">
      {/* 1. Filter, Search & Select-all Header Bento Bar */}
      <div className="bg-white dark:bg-zinc-900 border-4 border-black p-4 rounded-2xl shadow-[4px_4px_0px_rgba(0,0,0,1)] grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Search Input Container */}
        <div className="relative border-4 border-black bg-stone-50 dark:bg-zinc-800 rounded-xl p-1 shadow-[2px_2px_0px_rgba(0,0,0,1)] flex items-center pr-3">
          <Search className="w-5 h-5 text-zinc-500 pl-1" />
          <input
            type="text"
            placeholder="Pesquisar por frase, tradução ou regra..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-2 py-1.5 focus:outline-none bg-transparent text-sm font-sans font-bold text-zinc-950 dark:text-zinc-50"
          />
          {searchTerm && (
            <button 
              onClick={() => setSearchTerm("")}
              className="text-xs bg-zinc-200 dark:bg-zinc-700 hover:bg-zinc-300 dark:hover:bg-zinc-655 px-2 py-0.5 border border-black rounded cursor-pointer"
            >
              Reset
            </button>
          )}
        </div>

        {/* Practice Checklist quick actions */}
        <div className="flex flex-wrap items-center justify-start md:justify-end gap-2">
          <button
            onClick={handleSelectAll}
            className="cursor-pointer font-bold text-xs bg-purple-100 hover:bg-purple-200 text-purple-800 border-2 border-black px-3 py-2 rounded-xl shadow-[2px_2px_0px_rgba(0,0,0,1)] active:translate-y-0.5 active:shadow-none transition-all flex items-center gap-1.5"
          >
            <CheckCircle className="w-4 h-4" />
            Selecionar Todos ({filteredSentences.length})
          </button>
          
          {selectedIdsForPractice.length > 0 && (
            <button
              onClick={onDeselectAllPracticeIds}
              className="cursor-pointer font-bold text-xs bg-zinc-100 hover:bg-zinc-200 text-zinc-800 border-2 border-black px-3 py-2 rounded-xl shadow-[2px_2px_0px_rgba(0,0,0,1)] active:translate-y-0.5 active:shadow-none transition-all"
            >
              Deselecionar Todos
            </button>
          )}
        </div>
      </div>

      {/* 2. Language Quick horizontal filters */}
      <div className="bg-white dark:bg-zinc-900 border-4 border-black p-3.5 rounded-2xl shadow-[4px_4px_0px_rgba(0,0,0,1)] space-y-2">
        <div className="flex items-center gap-1.5 text-xs font-black uppercase text-zinc-700 dark:text-zinc-300">
          <Filter className="w-3.5 h-3.5 text-purple-600" />
          <span>Filtros de Idioma:</span>
        </div>
        
        <div className="flex items-center gap-1.5 pb-1 overflow-x-auto select-none no-scrollbar">
          {(() => {
            // Extrai todos os idiomas únicos que estão salvos no cofre atualmente
            const savedLanguages = Array.from(new Set(sentences.map(s => s.idioma_detectado)))
              .filter(Boolean)
              .sort();
              
            // Base clássica de guias, expandindo com os de fato cadastrados pelo usuário
            const baseline = ["Japonês", "Inglês", "Francês"];
            const uniqueCombinedList = Array.from(new Set([...baseline, ...savedLanguages]));
            const filterList = ["Todos", ...uniqueCombinedList];

            return filterList.map((lang) => {
              const isActive = activeLanguageFilter === lang;
              
              // Calcular quantidade
              let count = 0;
              if (lang === "Todos") {
                count = sentences.length;
              } else {
                count = sentences.filter(s => s.idioma_detectado.toLowerCase() === lang.toLowerCase()).length;
              }

              return (
                <button
                  key={lang}
                  onClick={() => setActiveLanguageFilter(lang)}
                  className={`cursor-pointer px-4 py-2 border-2 border-black rounded-full font-black text-xs uppercase tracking-wider shadow-[2px_2px_0px_rgba(0,0,0,1)] active:translate-y-0.5 active:shadow-none transition-all flex items-center gap-1.5 whitespace-nowrap ${
                    isActive 
                      ? "bg-purple-600 text-white animate-pulse" 
                      : "bg-stone-50 dark:bg-zinc-850 hover:bg-neutral-100 text-black dark:text-zinc-100"
                  }`}
                >
                  <span>{lang === "Todos" ? "🌍 Todos" : lang}</span>
                  <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-mono ${
                    isActive ? "bg-white text-purple-700 font-bold" : "bg-neutral-200 dark:bg-zinc-700 text-neutral-800 dark:text-zinc-300"
                  }`}>
                    {count}
                  </span>
                </button>
              );
            });
          })()}
        </div>
      </div>

      {/* Floating Practising Anchor if items are selected */}
      {selectedIdsForPractice.length > 0 && (
        <div className="bg-gradient-to-r from-purple-600 to-indigo-600 border-4 border-black p-4 rounded-2xl shadow-[4px_4px_0px_rgba(0,0,0,1)] text-white flex flex-col md:flex-row items-center justify-between gap-4 animate-bounce">
          <div className="flex items-center gap-3">
            <span className="text-3xl">🕹️</span>
            <div>
              <h4 className="font-extrabold text-base tracking-tight">Cofre de Prática Ativo</h4>
              <p className="text-xs text-purple-100">
                Você selecionou <strong>{selectedIdsForPractice.length} frase(s)</strong> para praticar regras e jogar agora!
              </p>
            </div>
          </div>
          <button
            onClick={onJumpToArcade}
            className="cursor-pointer bg-yellow-400 hover:bg-yellow-500 text-black border-2 border-black px-5 py-2.5 rounded-xl font-black text-xs uppercase tracking-widest shadow-[3px_3px_0px_rgba(0,0,0,1)] active:translate-y-0.5 active:shadow-none transition-all flex items-center gap-1.5 w-full md:w-auto justify-center"
          >
            Começar Sessão Arcade Módulo!
            <ChevronRight className="w-4 h-4 text-black" />
          </button>
        </div>
      )}

      {/* 3. Empty State or Sentences Listing */}
      {filteredSentences.length === 0 ? (
        <div className="bg-white dark:bg-zinc-900 border-4 border-black p-10 rounded-2xl shadow-[4px_4px_0px_rgba(0,0,0,1)] text-center space-y-4">
          <div className="text-5xl">📦</div>
          <h3 className="font-sans font-black text-lg text-zinc-800 dark:text-zinc-100">
            Nenhuma frase encontrada
          </h3>
          <p className="text-zinc-500 text-xs max-w-sm mx-auto">
            Não há registros correspondentes aos filtros ou pesquisa no momento. Tente usar o simulator acima para capturar uma nova frase em Japonês, Inglês ou Francês!
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {filteredSentences.map((sent, index) => {
            const isSelectedPractising = selectedIdsForPractice.includes(sent.id);
            const isCurrentDetail = selectedSentence?.id === sent.id;
            const langThemeClass = getLanguageColor(sent.idioma_detectado);
            
            return (
              <div
                key={sent.id}
                style={{ animationDelay: `${index * 45}ms` }}
                className={`animate-slide-in border-4 border-black rounded-xl p-4 transition-all duration-150 ${getCardBgColor(sent.idioma_detectado, isCurrentDetail)} shadow-[3px_3px_0px_rgba(0,0,0,1)] hover:shadow-[5px_5px_0px_rgba(0,0,0,1)] relative flex flex-col md:flex-row items-start md:items-center gap-3`}
              >
                {/* PRACTICE SELECTION CHECKBOX */}
                <div 
                  onClick={() => onTogglePracticeId(sent.id)}
                  title="Marcar para praticá-la no Arcade"
                  className="cursor-pointer p-1 flex-shrink-0"
                >
                  {isSelectedPractising ? (
                    <div className="w-6 h-6 border-2 border-black rounded-md bg-purple-600 flex items-center justify-center text-white shadow-[1px_1px_0px_rgba(0,0,0,1)]">
                      <Check className="w-4 h-4 stroke-[3px]" />
                    </div>
                  ) : (
                    <div className="w-6 h-6 border-2 border-black rounded-md bg-stone-100 hover:bg-stone-200 dark:bg-zinc-700 shadow-[1px_1px_0px_rgba(0,0,0,1)]" />
                  )}
                </div>

                {/* MAIN CONTENT CLIP */}
                <div 
                  onClick={() => onSelectSentence(sent)} 
                  className="flex-1 min-w-0 pr-8 cursor-pointer select-all"
                >
                  <div className="flex flex-wrap items-center gap-2 mb-1.5">
                    <span className={`text-[10px] font-black uppercase tracking-wider px-2 py-0.5 border-2 border-black rounded-md ${langThemeClass}`}>
                      {sent.idioma_detectado}
                    </span>
                    <span className={`text-[10px] font-black uppercase tracking-wider px-2 py-0.5 border-2 border-black rounded-md ${getComplexityColor(sent.nivel_complexidade)}`}>
                      {sent.nivel_complexidade}
                    </span>
                    <span className="text-[10px] text-zinc-400 font-mono flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-zinc-400" />
                      {new Date(sent.criado_em).toLocaleDateString("pt-BR")}
                    </span>
                  </div>

                  {/* Render original with ruby style support in summary card */}
                  <div 
                    className="text-lg font-black text-zinc-900 dark:text-zinc-50 tracking-tight leading-relaxed word-break vocabulary-ruby-render"
                    dangerouslySetInnerHTML={{ __html: sent.texto_com_furigana }}
                  />

                  <p className="text-zinc-600 dark:text-zinc-400 text-xs italic mt-1 line-clamp-1">
                    "{sent.traducao_contextual}"
                  </p>
                </div>

                {/* SIDE BUTTONS: DETAIL VIEW TRIGGERS & TRASH */}
                <div className="flex flex-wrap items-center gap-1.5 ml-auto self-end md:self-center">
                  <button
                    onClick={(e) => handleSpeak(e, sent.texto_com_furigana, sent.texto_original, sent.idioma_detectado)}
                    className="cursor-pointer font-bold text-[10px] bg-purple-100 hover:bg-purple-200 text-purple-800 border-2 border-black px-2.5 py-1.5 rounded-lg shadow-[1px_1px_0px_rgba(0,0,0,1)] flex items-center gap-1"
                    title="Ouvir Pronúncia via Síntese de Voz (TTS)"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                    Ouvir Pronúncia
                  </button>

                  <button
                    onClick={() => onSelectSentence(sent)}
                    className="cursor-pointer font-bold text-[10px] bg-sky-100 hover:bg-sky-200 text-sky-800 border-2 border-black px-2.5 py-1.5 rounded-lg shadow-[1px_1px_0px_rgba(0,0,0,1)] flex items-center gap-1"
                  >
                    Estudar
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>

                  <button
                    onClick={() => {
                      if (confirm("Tem certeza que deseja excluir esta frase do seu cofre de estudos?")) {
                        onDeleteSentence(sent.id);
                      }
                    }}
                    title="Excluir frase permanentemente"
                    className="cursor-pointer bg-red-100 dark:bg-zinc-800 hover:bg-red-200 dark:hover:bg-red-950/25 p-1.5 border-2 border-black rounded-lg text-red-650 hover:text-red-750 transition-colors shadow-[1px_1px_0px_rgba(0,0,0,1)]"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
