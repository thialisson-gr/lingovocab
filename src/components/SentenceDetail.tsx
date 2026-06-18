import React, { useState } from "react";
import { Sentence, ReinforcementExample } from "../types";
import { Volume2, BookOpen, AlertCircle, Sparkles, Check, ChevronDown, ChevronUp, Eye } from "lucide-react";

interface SentenceDetailProps {
  sentence: Sentence;
}

export default function SentenceDetail({ sentence }: SentenceDetailProps) {
  const [expandedExampleIndex, setExpandedExampleIndex] = useState<number | null>(null);
  const [unblurredTranslations, setUnblurredTranslations] = useState<{ [key: number]: boolean }>({});
  const [isPlaying, setIsPlaying] = useState(false);

  // Strip furigana rt tags and extract raw clean text for speech synthesis
  const getSpeakableText = (html: string) => {
    // 1. Remove rt sections so furigana syllables are omitted
    const withoutRt = html.replace(/<rt>([\s\S]*?)<\/rt>/gi, "");
    // 2. Strip remaining HTML tags (ruby, etc.)
    const doc = new DOMParser().parseFromString(withoutRt, "text/html");
    return doc.body.textContent || doc.body.innerText || sentence.texto_original;
  };

  const speak = () => {
    if (!window.speechSynthesis) {
      alert("TTS não suportado neste navegador.");
      return;
    }
    window.speechSynthesis.cancel();
    
    const textToSpeak = getSpeakableText(sentence.texto_com_furigana);
    const utterance = new SpeechSynthesisUtterance(textToSpeak);
    
    // Choose voice language prefix
    const lang = sentence.idioma_detectado.toLowerCase();
    if (lang.includes("jap") || lang === "ja") {
      utterance.lang = "ja-JP";
    } else if (lang.includes("fra") || lang === "fr") {
      utterance.lang = "fr-FR";
    } else {
      utterance.lang = "en-US";
    }

    utterance.rate = 0.85; // Slightly slower for language learners
    
    utterance.onstart = () => setIsPlaying(true);
    utterance.onend = () => setIsPlaying(false);
    utterance.onerror = () => setIsPlaying(false);

    window.speechSynthesis.speak(utterance);
  };

  const toggleExample = (index: number) => {
    if (expandedExampleIndex === index) {
      setExpandedExampleIndex(null);
    } else {
      setExpandedExampleIndex(index);
    }
  };

  const toggleBlurReveal = (index: number, e: React.MouseEvent) => {
    e.stopPropagation(); // Avoid closing the accordion
    setUnblurredTranslations(prev => ({
      ...prev,
      [index]: !prev[index]
    }));
  };

  // Neo-bento color coordinates based on language
  const getLanguageTheme = () => {
    const lang = sentence.idioma_detectado.toLowerCase();
    if (lang.includes("jap")) {
      return {
        bg: "bg-blue-50 dark:bg-zinc-900",
        border: "border-blue-300 dark:border-blue-900",
        badge: "bg-blue-500 text-white",
        accent: "text-blue-600 dark:text-blue-400"
      };
    } else if (lang.includes("fra") || lang === "fr") {
      return {
        bg: "bg-red-50 dark:bg-zinc-900",
        border: "border-red-300 dark:border-red-900",
        badge: "bg-red-600 text-white",
        accent: "text-red-600 dark:text-red-400"
      };
    } else {
      return {
        bg: "bg-green-50 dark:bg-zinc-900",
        border: "border-green-300 dark:border-green-900",
        badge: "bg-green-600 text-white",
        accent: "text-green-600 dark:text-green-400"
      };
    }
  };

  const theme = getLanguageTheme();

  return (
    <div className="space-y-6 animate-fade-in">
      
      {/* 1. Sentence Display (Title Bento Box) */}
      <div className={`p-6 rounded-2xl border-4 border-black ${theme.bg} shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] relative overflow-hidden`}>
        {/* Floating Language Tag */}
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div className="flex gap-2">
            <span className={`px-3 py-1 text-xs font-black uppercase tracking-wider rounded-lg border-2 border-black ${theme.badge} shadow-[1px_1px_0px_rgba(0,0,0,1)]`}>
              {sentence.idioma_detectado}
            </span>
            <span className="px-3 py-1 text-xs font-black uppercase tracking-wider rounded-lg border-2 border-black bg-yellow-400 text-black shadow-[1px_1px_0px_rgba(0,0,0,1)]">
              {sentence.nivel_complexidade}
            </span>
          </div>

          <button
            onClick={speak}
            disabled={isPlaying}
            className={`cursor-pointer px-4 py-2 border-2 border-black rounded-lg text-xs font-bold shadow-[2px_2px_0px_rgba(0,0,0,1)] active:translate-y-0.5 active:shadow-none transition-all flex items-center gap-1.5 ${
              isPlaying ? "bg-zinc-300 text-zinc-600" : "bg-white dark:bg-zinc-800 text-black dark:text-zinc-100 hover:bg-neutral-100 dark:hover:bg-zinc-700"
            }`}
          >
            <Volume2 className={`w-4 h-4 ${isPlaying ? "animate-bounce text-purple-600" : ""}`} />
            {isPlaying ? "Pronunciando..." : "Ouvir Áudio (TTS)"}
          </button>
        </div>

        {/* The Text with custom rendered HTML <ruby> and <rt> support */}
        <div className="py-4 select-all text-center">
          <div 
            className="text-4xl leading-relaxed font-black tracking-normal text-zinc-900 dark:text-zinc-50 inline-block font-sans vocabulary-ruby-render"
            dangerouslySetInnerHTML={{ __html: sentence.texto_com_furigana }}
          />
        </div>

        {/* Translation Banner */}
        <div className="mt-4 pt-4 border-t-2 border-dashed border-black/20 dark:border-white/20">
          <h4 className="text-xxs uppercase tracking-widest font-bold text-zinc-500 dark:text-zinc-400">Tradução Contextual</h4>
          <p className="text-xl font-bold font-sans text-purple-700 dark:text-purple-400 mt-1 pl-1">
            "{sentence.traducao_contextual}"
          </p>
        </div>
      </div>

      {/* 2. Logical Block Breakdown (Bento Grid) */}
      <div>
        <h4 className="font-mono text-xs font-bold text-zinc-800 dark:text-zinc-200 uppercase tracking-widest flex items-center gap-2 mb-3">
          <BookOpen className="w-4 h-4 text-purple-600" />
          Desconstrução em Blocos Lógicos
        </h4>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-3">
          {sentence.blocos_traducao.map((block, idx) => (
            <div 
              key={idx}
              className="bg-white dark:bg-zinc-800 p-4 border-2 border-black rounded-xl shadow-[3px_3px_0px_rgba(0,0,0,1)] hover:bg-slate-50 dark:hover:bg-zinc-750 transition-all flex flex-col justify-between"
            >
              <div 
                className="text-lg font-black text-zinc-900 dark:text-zinc-100 transition-colors py-1 pointer-events-auto"
                dangerouslySetInnerHTML={{ __html: block.bloco }}
              />
              <div className="pt-2 border-t border-zinc-100 dark:border-zinc-700 mt-2 text-xs font-bold text-zinc-650 dark:text-zinc-400">
                {block.traducao}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 3. Grammar explanation banner */}
      <div className="p-5 border-2 border-black rounded-2xl bg-teal-50 dark:bg-zinc-900 shadow-[3px_3px_0px_rgba(0,0,0,1)] relative overflow-hidden">
        <div className="absolute top-0 right-0 w-16 h-16 bg-teal-100 dark:bg-teal-950/20 rounded-bl-full flex items-center justify-center">
          <Sparkles className="w-5 h-5 text-teal-600 dark:text-teal-400" />
        </div>
        
        <h4 className="font-mono text-xs font-bold text-teal-800 dark:text-teal-300 uppercase tracking-wider flex items-center gap-1.5 mb-2">
          💡 FOCO GRAMATICAL PRINCIPAL
        </h4>
        <p className="text-zinc-800 dark:text-zinc-300 text-sm leading-relaxed pr-8">
          {sentence.explicacao_gramatical}
        </p>
      </div>

      {/* 4. The 6 Reinforcement Examples (Accordions with Blur) */}
      <div>
        <h4 className="font-mono text-xs font-bold text-zinc-800 dark:text-zinc-200 uppercase tracking-widest flex items-center gap-2 mb-3">
          <Sparkles className="w-4 h-4 text-purple-600" />
          Exemplos de Reforço com Revelamento por Blur (6 Frases)
        </h4>

        <div className="space-y-2 pointer-events-auto">
          {sentence.exemplos_reforco.map((ex, index) => {
            const isExpanded = expandedExampleIndex === index;
            const isUnblurred = unblurredTranslations[index] || false;
            
            return (
              <div 
                key={index}
                className="border-2 border-black rounded-xl bg-white dark:bg-zinc-805 shadow-[2px_2px_0px_rgba(0,0,0,1)] overflow-hidden transition-all duration-250 cursor-pointer hover:-translate-y-0.5 hover:shadow-[3px_3px_0px_rgba(0,0,0,1)]"
                onClick={() => toggleExample(index)}
              >
                {/* Accordion Header */}
                <div className="p-4 flex items-center justify-between select-none bg-stone-50 dark:bg-zinc-800/50">
                  <div className="flex-1">
                    <span className="font-mono text-[10px] font-bold text-purple-600 dark:text-purple-400 uppercase tracking-wide mr-2.5 bg-purple-100 dark:bg-purple-950/50 px-1.5 py-0.5 rounded">
                      Exemplo {index + 1}
                    </span>
                    <div 
                      className="text-base font-black text-zinc-900 dark:text-zinc-100 inline"
                      dangerouslySetInnerHTML={{ __html: ex.frase }}
                    />
                  </div>
                  <div className="text-zinc-500">
                    {isExpanded ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
                  </div>
                </div>

                {/* Accordion Content */}
                {isExpanded && (
                  <div className="p-4 border-t-2 border-dashed border-black/10 dark:border-white/10 bg-white dark:bg-zinc-900 animate-slide-down">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="space-y-1 flex-1">
                        <span className="text-[10px] font-mono font-bold text-zinc-400 uppercase tracking-wider block">
                          TRADUÇÃO (TOQUE NO TEXTO ABAIXO PARA REVELAR)
                        </span>

                        {/* Interactive Blur container */}
                        <div 
                          onClick={(e) => toggleBlurReveal(index, e)}
                          title="Clique para revelar/borrar a resposta"
                          className={`inline-block py-1 px-3 rounded-lg border border-black/10 dark:border-white/10 transition-all duration-300 font-sans text-sm font-bold select-none ${
                            isUnblurred 
                              ? "bg-purple-50 dark:bg-purple-950/20 text-purple-800 dark:text-purple-300 blur-none scale-100" 
                              : "bg-slate-100 dark:bg-zinc-800 text-zinc-800 dark:text-zinc-300 blur-md hover:blur-sm scale-95 cursor-pointer shadow-inner"
                          }`}
                        >
                          {ex.traducao}
                        </div>
                      </div>

                      <button
                        onClick={(e) => toggleBlurReveal(index, e)}
                        className={`text-xxs font-mono font-black border-2 border-black uppercase tracking-wider px-3 py-1.5 rounded-lg shadow-[1px_1px_0px_rgba(0,0,0,1)] active:scale-95 active:shadow-none transition-all cursor-pointer ${
                          isUnblurred ? "bg-zinc-100 dark:bg-zinc-800 text-black dark:text-zinc-100" : "bg-purple-500 text-white"
                        }`}
                      >
                        {isUnblurred ? "👁️ Ocultar" : "💡 Revelar"}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
