import React, { useState, useEffect } from "react";
import { Sentence, MemoryCard, ClozeItem, ReinforcementExample } from "../types";
import { Gamepad2, Layers, CheckCircle, RefreshCw, Star, XCircle, Play, AlertTriangle, ArrowRight, ArrowLeft, RotateCcw, Sparkles, Filter, Volume2 } from "lucide-react";

interface ArcadeTabProps {
  sentences: Sentence[];
  selectedIdsForPractice: string[];
  onTogglePracticeId: (id: string) => void;
  onSelectAllPracticeIds: (ids: string[]) => void;
  onDeselectAllPracticeIds: () => void;
}

export default function ArcadeTab({
  sentences,
  selectedIdsForPractice,
  onTogglePracticeId,
  onSelectAllPracticeIds,
  onDeselectAllPracticeIds
}: ArcadeTabProps) {
  const [activeGame, setActiveGame] = useState<string | null>(null); // 'syntax' | 'memory' | 'cloze' | 'flashcard' | null
  const [gameStarted, setGameStarted] = useState(false);
  const [sessionXP, setSessionXP] = useState(0);
  const [arcadeLanguageFilter, setArcadeLanguageFilter] = useState("Todos");

  const getSpeakableText = (html: string, fallbackText: string) => {
    if (!html) return fallbackText;
    const withoutRt = html.replace(/<rt>([\s\S]*?)<\/rt>/gi, "");
    const doc = new DOMParser().parseFromString(withoutRt, "text/html");
    return doc.body.textContent || doc.body.innerText || fallbackText;
  };

  const handleSpeak = (e: React.MouseEvent, textcomFurigana: string, originalText: string, idioma: string) => {
    e.stopPropagation(); // Avoid triggering selection click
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
    
    utterance.rate = 0.85; 
    window.speechSynthesis.speak(utterance);
  };

  // Filter sentences chosen for the current game session
  const practiceSentences = sentences.filter(s => selectedIdsForPractice.includes(s.id));

  // Game states
  const [currentSentenceIndex, setCurrentSentenceIndex] = useState(0);
  
  // Game 1: Syntax Build state
  const [shuffledBlocks, setShuffledBlocks] = useState<{ id: string; bloco: string; matchedIdx: number }[]>([]);
  const [syntaxSelectedBlocks, setSyntaxSelectedBlocks] = useState<{ id: string; bloco: string }[]>([]);
  const [syntaxFeedback, setSyntaxFeedback] = useState<'correct' | 'wrong' | null>(null);

  // Game 2: Memory Match state
  const [memoryCards, setMemoryCards] = useState<MemoryCard[]>([]);
  const [selectedCardIds, setSelectedCardIds] = useState<string[]>([]);
  const [memoryMoves, setMemoryMoves] = useState(0);
  const [memoryFeedback, setMemoryFeedback] = useState<string | null>(null);

  // Game 3: Cloze state
  const [clozeItem, setClozeItem] = useState<ClozeItem | null>(null);
  const [clozeSelectedAnswer, setClozeSelectedAnswer] = useState<string | null>(null);
  const [clozeFeedback, setClozeFeedback] = useState<'correct' | 'wrong' | null>(null);

  // Game 4: Flashcard Active state
  const [flashcardQueue, setFlashcardQueue] = useState<Sentence[]>([]);
  const [flashcardIndex, setFlashcardIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [roundCompleted, setRoundCompleted] = useState(false);

  // Reset states when starting games
  const selectGame = (gameId: string) => {
    setActiveGame(gameId);
    setGameStarted(true);
    setCurrentSentenceIndex(0);
    resetGameState(gameId, 0, practiceSentences);
  };

  const quitGame = () => {
    setActiveGame(null);
    setGameStarted(false);
    setSyntaxFeedback(null);
    setClozeFeedback(null);
    setIsFlipped(false);
    setRoundCompleted(false);
  };

  // Central Game Reset engine
  const resetGameState = (gameId: string, sentenceIdx: number, availableSentences: Sentence[]) => {
    if (availableSentences.length === 0) return;
    const currentSent = availableSentences[sentenceIdx] || availableSentences[0];

    if (gameId === "syntax") {
      setSyntaxSelectedBlocks([]);
      setSyntaxFeedback(null);
      // Shuffle syntax blocks
      const blocksWithId = currentSent.blocos_traducao.map((b, i) => ({
        id: `block_${i}_${Math.random()}`,
        bloco: b.bloco,
        matchedIdx: i
      }));
      // Shuffling
      const shuffled = [...blocksWithId].sort(() => Math.random() - 0.5);
      setShuffledBlocks(shuffled);
    } 
    else if (gameId === "memory") {
      setMemoryMoves(0);
      setSelectedCardIds([]);
      setMemoryFeedback(null);

      // We extract all blocks from selected sentences, but limit cards to max 12 if set is large (to prevent crowd)
      let poolOfSentences = [...availableSentences];
      let cardsPool: { original: string; translation: string }[] = [];
      
      poolOfSentences.forEach(s => {
        s.blocos_traducao.forEach(b => {
          cardsPool.push({ original: b.bloco, translation: b.traducao });
        });
      });

      // Limit to 6 pairs = 12 cards for beautiful layout
      const pairsCount = Math.min(cardsPool.length, 6);
      const selectedPairs = cardsPool.sort(() => Math.random() - 0.5).slice(0, pairsCount);

      const cards: MemoryCard[] = [];
      selectedPairs.forEach((pair, idx) => {
        const matchValue = `pair_${idx}`;
        cards.push({
          id: `card_orig_${idx}`,
          content: pair.original,
          type: "original",
          matchValue,
          isFlipped: false,
          isMatched: false
        });
        cards.push({
          id: `card_trans_${idx}`,
          content: pair.translation,
          type: "translation",
          matchValue,
          isFlipped: false,
          isMatched: false
        });
      });

      setMemoryCards(cards.sort(() => Math.random() - 0.5));
    } 
    else if (gameId === "cloze") {
      setClozeSelectedAnswer(null);
      setClozeFeedback(null);
      generateClozeItem(currentSent, availableSentences);
    } 
    else if (gameId === "flashcard") {
      setIsFlipped(false);
      setRoundCompleted(false);
      setFlashcardQueue([...availableSentences]);
      setFlashcardIndex(0);
    }
  };

  // Helper helper to strip HTML tags cleanly
  const stripHTML = (html: string) => {
    // 1. Remove rt sections (Furigana annotations)
    const withoutRt = html.replace(/<rt>([\s\S]*?)<\/rt>/gi, "");
    // 2. Strip tags
    const doc = new DOMParser().parseFromString(withoutRt, "text/html");
    return (doc.body.textContent || doc.body.innerText || "").trim();
  };

  // Game 3: Generate Cloze Test Item
  const generateClozeItem = (currentSent: Sentence, allSents: Sentence[]) => {
    if (!currentSent || currentSent.exemplos_reforco.length === 0) return;
    
    // Pick a random example sentence from examples list
    const randomExampleIdx = Math.floor(Math.random() * currentSent.exemplos_reforco.length);
    const example: ReinforcementExample = currentSent.exemplos_reforco[randomExampleIdx];
    
    // Extract a keyword (any clean word length > 3 characters)
    const cleanFrase = stripHTML(example.frase);
    // Split into tentative words, discarding punctuation
    const words = cleanFrase.replace(/[.,\/#!$%\^&\*;:{}=\-_`~()?¿¡]/g, "").split(/\s+/);
    
    // Find candidate words with length > 3
    let candidates = words.filter(w => w.trim().length > 3);
    
    // Fallback if no words found or if language is Japanese (which doesn't have spaces)
    if (candidates.length === 0) {
      if (currentSent.idioma_detectado === "Japonês") {
        // Japanese fallback: let's extract a Kanji chunk from a ruby block or just pick a chunk
        const match = example.frase.match(/<ruby>([\s\S]*?)<rt>/);
        if (match && match[1]) {
          candidates = [match[1]];
        } else {
          candidates = ["日本語", "勉強", "面白い", "今日"];
        }
      } else {
        candidates = [cleanFrase.slice(0, 5)];
      }
    }

    const keyword = candidates[Math.floor(Math.random() * candidates.length)];
    
    // Replace in display text
    const re = new RegExp(keyword, "g");
    const promptWithBlank = example.frase.replace(re, `<span class="bg-yellow-300 border-2 border-black px-2 py-0.5 font-black text-black"> [ _________ ] </span>`);

    // Get distractor words from OTHER sentence blocks
    let distractors: string[] = [];
    allSents.forEach(s => {
      if (s.id !== currentSent.id) {
        s.blocos_traducao.forEach(b => {
          const cleanB = stripHTML(b.bloco);
          const wordsB = cleanB.split(/\s+/).map(w => w.replace(/[.,]/g, "").trim());
          distractors.push(...wordsB.filter(w => w.length > 2));
        });
      }
    });

    // Fallbacks if distractors are insufficient
    if (distractors.length < 3) {
      distractors = ["manger", "speak", "table", "rouge", "focus", "learn", "bonjour", "apple"];
    }

    // Shuffle and pick exactly 3 distractors
    const chosenDistractors = [...new Set(distractors)]
      .filter(w => w !== keyword)
      .sort(() => Math.random() - 0.5)
      .slice(0, 3);
    
    // Combine with correct and shuffle choices
    const choices = [keyword, ...chosenDistractors].sort(() => Math.random() - 0.5);

    setClozeItem({
      promptWithBlank,
      correctOption: keyword,
      options: choices,
      sourceSentence: currentSent,
      sourceExample: example
    });
  };

  // GAME 1: Syntax Logic Tapping Block
  const handleSyntaxBlockTap = (block: { id: string; bloco: string }) => {
    if (syntaxSelectedBlocks.some(b => b.id === block.id)) {
      // Remove it from selected, return to available
      setSyntaxSelectedBlocks(prev => prev.filter(b => b.id !== block.id));
    } else {
      // Add it
      setSyntaxSelectedBlocks(prev => [...prev, block]);
    }
  };

  const checkSyntaxOrder = () => {
    const currentSent = practiceSentences[currentSentenceIndex];
    if (syntaxSelectedBlocks.length !== currentSent.blocos_traducao.length) {
      setSyntaxFeedback("wrong");
      return;
    }

    // Compare text blocks or sequence
    const exactMatch = syntaxSelectedBlocks.every((block, idx) => {
      return block.bloco === currentSent.blocos_traducao[idx].bloco;
    });

    if (exactMatch) {
      setSyntaxFeedback("correct");
      setSessionXP(prev => prev + 15);
    } else {
      setSyntaxFeedback("wrong");
    }
  };

  // GAME 2: Memory card tap logic
  const handleCardTap = (cardId: string) => {
    const card = memoryCards.find(c => c.id === cardId);
    if (!card || card.isFlipped || card.isMatched || selectedCardIds.length >= 2) return;

    // Flip selected card
    setMemoryCards(prev => prev.map(c => c.id === cardId ? { ...c, isFlipped: true } : c));
    const nextSelected = [...selectedCardIds, cardId];
    setSelectedCardIds(nextSelected);

    if (nextSelected.length === 2) {
      setMemoryMoves(prev => prev + 1);
      const cardA = memoryCards.find(c => c.id === nextSelected[0])!;
      const cardB = card.id === nextSelected[1] ? card : memoryCards.find(c => c.id === nextSelected[1])!;

      if (cardA.matchValue === cardB.matchValue) {
        // MATCH FOUND
        setTimeout(() => {
          setMemoryCards(prev => prev.map(c => {
            if (c.id === cardA.id || c.id === cardB.id) {
              return { ...c, isMatched: true };
            }
            return c;
          }));
          setSelectedCardIds([]);
          setSessionXP(prev => prev + 10);
          
          // Verify if all elements are matched
          setMemoryCards(current => {
            const allMatched = current.every(c => c.isMatched || c.id === cardA.id || c.id === cardB.id);
            if (allMatched) {
              setMemoryFeedback("Concluído! Parabéns!");
            }
            return current;
          });
        }, 300);
      } else {
        // MISS
        setTimeout(() => {
          setMemoryCards(prev => prev.map(c => {
            if (c.id === cardA.id || c.id === cardB.id) {
              return { ...c, isFlipped: false };
            }
            return c;
          }));
          setSelectedCardIds([]);
        }, 1000);
      }
    }
  };

  // GAME 3: Cloze verification
  const handleClozeAnswer = (answer: string) => {
    if (clozeFeedback) return; // Locked on submit
    setClozeSelectedAnswer(answer);
  };

  const submitClozeAnswer = () => {
    if (!clozeItem || !clozeSelectedAnswer) return;
    if (clozeSelectedAnswer === clozeItem.correctOption) {
      setClozeFeedback("correct");
      setSessionXP(prev => prev + 20);
    } else {
      setClozeFeedback("wrong");
    }
  };

  // GAME 4: Active flashcard responses
  const handleFlashcardAnswer = (isCorrect: boolean) => {
    const queue = [...flashcardQueue];
    const currentSent = queue[flashcardIndex];

    if (!isCorrect) {
      // QUEUE RULE: If we fail, strip and append to the back of the queue
      const updatedQueue = [...queue];
      // Insert duplicate at the back so learner must pass it again!
      updatedQueue.push(currentSent);
      setFlashcardQueue(updatedQueue);
      
      // Move to next index, flip back to front sides
      setIsFlipped(false);
      setTimeout(() => {
        setFlashcardIndex(prev => prev + 1);
      }, 300);
    } else {
      // ACERTOU: Increment XP and proceed
      setSessionXP(prev => prev + 10);
      setIsFlipped(false);
      
      if (flashcardIndex >= queue.length - 1) {
        // Complete
        setRoundCompleted(true);
      } else {
        setTimeout(() => {
          setFlashcardIndex(prev => prev + 1);
        }, 300);
      }
    }
  };

  // Advance to next sentence index for linear games (syntax, cloze)
  const advanceSentence = () => {
    const nextIdx = currentSentenceIndex + 1;
    if (nextIdx < practiceSentences.length) {
      setCurrentSentenceIndex(nextIdx);
      resetGameState(activeGame!, nextIdx, practiceSentences);
    } else {
      // End game
      alert(`Parabéns! Você alcançou o final do set de exercícios e acumulou +${sessionXP} XP! 🔥`);
      quitGame();
    }
  };

  // Helper check
  const hasHistory = sentences.length > 0;

  return (
    <div className="space-y-6">
      
      {/* RETRO TOP XP BAR / SCOREBOARD CARD */}
      <div className="bg-purple-950 text-white border-4 border-black p-4 rounded-2xl shadow-[4px_4px_0px_rgba(0,0,0,1)] flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Gamepad2 className="w-8 h-8 text-yellow-400 rotate-12 animate-pulse" />
          <div>
            <h2 className="font-sans font-black text-xl tracking-tight uppercase">MÓDULO ARCADE LINGUÍSTICO</h2>
            <p className="text-xxs font-mono text-purple-300 uppercase tracking-wider">Estudo Ativo Localmente em Memória</p>
          </div>
        </div>
        <div className="bg-yellow-400 text-black font-black font-mono text-sm px-4 py-2 border-2 border-black rounded-xl shadow-[3px_3px_0px_white]">
          ✨ {sessionXP} XP ACUMULADO
        </div>
      </div>

      {/* CONDITIONAL BRANCH: RUNNING GAME OR PORTFOLIO SELECTION HEADER */}
      {!gameStarted ? (
        <div className="space-y-6">
          
          {/* FLOW SELECTION HISTORY SECTOR */}
          <div className="bg-amber-50 dark:bg-zinc-900 border-4 border-black p-6 rounded-3xl shadow-[6px_6px_0px_rgba(0,0,0,1)] relative transition-all duration-300">
            <span className="absolute -top-3 left-6 bg-amber-500 text-white font-mono text-xs font-bold border-2 border-black px-3 py-1 rounded-full shadow-[2px_2px_0px_rgba(0,0,0,1)]">
              PASSO 1: SELECIONE FRASES DO SEU COFRE COMPLETO
            </span>

            <div className="pt-2">
              <h3 className="font-sans font-black text-xl text-zinc-900 dark:text-zinc-100 mb-2">
                Quais frases quer praticar hoje?
              </h3>
              <p className="text-zinc-650 dark:text-zinc-400 text-xs mb-4">
                Assinale as caixas de verificação do seu histórico de capturas abaixo. Os exercícios serão gerados dinamicamente em cima dessas palavras para otimizar sua retenção. 
              </p>

              {/* Language Filters for Selector */}
              <div className="mb-4 flex flex-wrap items-center gap-1.5 border-b-2 border-black/10 pb-3">
                <div className="flex items-center gap-1.5 text-[11px] font-black uppercase text-zinc-700 dark:text-zinc-300 mr-2">
                  <Filter className="w-3.5 h-3.5 text-amber-500" />
                  <span>Idioma:</span>
                </div>
                {(() => {
                  const savedLanguages = Array.from(new Set(sentences.map(s => s.idioma_detectado)))
                    .filter(Boolean)
                    .sort();
                  const baseline = ["Japonês", "Inglês", "Francês"];
                  const uniqueCombinedList = Array.from(new Set([...baseline, ...savedLanguages]));
                  const filterList = ["Todos", ...uniqueCombinedList];

                  return filterList.map((lang) => {
                    const isActive = arcadeLanguageFilter === lang;
                    
                    // count sentences matching current language
                    let count = 0;
                    if (lang === "Todos") {
                      count = sentences.length;
                    } else {
                      count = sentences.filter(s => s.idioma_detectado.toLowerCase() === lang.toLowerCase()).length;
                    }

                    return (
                      <button
                        key={lang}
                        type="button"
                        onClick={() => setArcadeLanguageFilter(lang)}
                        className={`cursor-pointer px-3 py-1.5 border-2 border-black rounded-full font-black text-[10px] uppercase tracking-wider shadow-[1.5px_1.5px_0px_rgba(0,0,0,1)] active:translate-y-0.5 active:shadow-none transition-all flex items-center gap-1 whitespace-nowrap ${
                          isActive 
                            ? "bg-amber-500 text-white animate-pulse" 
                            : "bg-white text-black hover:bg-neutral-100"
                        }`}
                      >
                        <span>{lang === "Todos" ? "🌍 Todos" : lang}</span>
                        <span className={`px-1.5 py-0.5 rounded-full text-[8px] font-mono ${
                          isActive ? "bg-white text-amber-700 font-bold" : "bg-neutral-200 text-neutral-800"
                        }`}>
                          {count}
                        </span>
                      </button>
                    );
                  });
                })()}
              </div>

              {/* History checklist */}
              {!hasHistory ? (
                <div className="text-center p-6 border-2 border-dashed border-black/20 dark:border-white/20 rounded-xl">
                  <p className="text-zinc-500 text-xs">Seu cofre está vazio. Faça uma captura rápida no simulador antes de praticar!</p>
                </div>
              ) : (
                <div className="max-h-56 overflow-y-auto space-y-2 border-2 border-black bg-white dark:bg-zinc-800 p-3 rounded-xl shadow-inner scrollbar-thin">
                  {sentences.filter(s => {
                    if (arcadeLanguageFilter === "Todos") return true;
                    return s.idioma_detectado.toLowerCase() === arcadeLanguageFilter.toLowerCase();
                  }).map((s) => {
                    const isChecked = selectedIdsForPractice.includes(s.id);
                    return (
                      <div 
                        key={s.id} 
                        onClick={() => onTogglePracticeId(s.id)}
                        className={`cursor-pointer border-2 border-black rounded-lg p-2.5 flex items-center gap-3 transition-colors text-xs font-bold ${
                          isChecked ? "bg-amber-100/50 dark:bg-amber-950/20" : "bg-stone-50 dark:bg-zinc-900/50"
                        }`}
                      >
                        <div className="flex-shrink-0">
                          {isChecked ? (
                            <span className="w-5 h-5 bg-amber-500 rounded border-2 border-black text-white flex items-center justify-center font-black">✓</span>
                          ) : (
                            <span className="w-5 h-5 bg-white dark:bg-zinc-700 rounded border-2 border-black block"></span>
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="font-sans font-black truncate vocabulary-ruby-render" dangerouslySetInnerHTML={{ __html: s.texto_com_furigana }} />
                          <p className="text-xxs text-zinc-500 truncate mt-0.5">"{s.traducao_contextual}"</p>
                        </div>
                        <div className="flex items-center gap-1.5 flex-shrink-0">
                          <button
                            type="button"
                            onClick={(e) => handleSpeak(e, s.texto_com_furigana, s.texto_original, s.idioma_detectado)}
                            className="cursor-pointer p-1.5 border border-black bg-purple-100 hover:bg-purple-200 text-purple-700 rounded-md transition-all shadow-[1px_1px_0px_rgba(0,0,0,1)] active:translate-y-0.5 active:shadow-none"
                            title="Ouvir Pronúncia"
                          >
                            <Volume2 className="w-3.5 h-3.5" />
                          </button>
                          <span className="text-[9px] font-black uppercase bg-stone-200 dark:bg-zinc-700 text-zinc-700 dark:text-zinc-300 px-1.5 py-0.5 rounded border border-black/40">
                            {s.idioma_detectado}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Practice Stats Summary */}
              <div className="mt-4 flex items-center justify-between flex-wrap gap-2">
                <span className="text-xs font-black text-amber-950 dark:text-amber-200">
                  {selectedIdsForPractice.length === 0 
                    ? "🟡 Nenhuma frase selecionada ainda" 
                    : `🟢 ${selectedIdsForPractice.length} frase(s) carregadas na memória`
                  }
                </span>

                <div className="flex gap-2">
                  <button 
                    onClick={() => onSelectAllPracticeIds(sentences.map(s => s.id))}
                    className="cursor-pointer text-xxs font-black border border-black px-2.5 py-1.5 rounded-lg bg-white dark:bg-zinc-800"
                  >
                    Marcar Todas
                  </button>
                  <button 
                    onClick={onDeselectAllPracticeIds}
                    className="cursor-pointer text-xxs font-black border border-black px-2.5 py-1.5 rounded-lg bg-stone-100 dark:bg-zinc-800"
                  >
                    Desmarcar
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* PASSO 2: GAME MODES CARTIDGE LIST */}
          <div className="space-y-4">
            <h3 className="font-sans font-black text-xl text-zinc-900 dark:text-zinc-50 tracking-tight flex items-center gap-2">
              <Layers className="text-purple-600" />
              PASSO 2: COLOQUE O CARTUCHO E CLIQUE EM INICIAR
            </h3>

            {practiceSentences.length === 0 ? (
              <div className="p-8 text-center border-4 border-dashed border-black rounded-2xl bg-zinc-50 dark:bg-zinc-900/40">
                <AlertTriangle className="w-10 h-10 text-amber-500 mx-auto mb-2 animate-bounce" />
                <p className="text-sm font-black text-zinc-800 dark:text-zinc-200">Atenção!</p>
                <p className="text-xs text-zinc-500 max-w-sm mx-auto mt-1">
                  Selecione pelo menos <strong>1 frase</strong> do seu histórico acima para desbloquear e liberar os módulos de jogos de fixação gamificada.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 pb-12">
                
                {/* CARTRIDGE 1: Syntax syntax */}
                <div className="cursor-pointer bg-blue-100 hover:bg-blue-200 border-4 border-black p-4 rounded-2xl shadow-[4px_4px_0px_rgba(0,0,0,1)] transition-all flex flex-col justify-between hover:-translate-y-1 group" onClick={() => selectGame("syntax")}>
                  <div className="space-y-2">
                    <span className="text-3xl">🧩</span>
                    <h4 className="font-sans font-black text-base text-zinc-900 uppercase tracking-tight">Construtor de Sintaxe</h4>
                    <p className="text-xs text-zinc-650 leading-relaxed">
                      Reordene os blocos originais da frase de forma cronológica para corresponder à tradução.
                    </p>
                  </div>
                  <button className="cursor-pointer font-black text-xs bg-blue-600 group-hover:bg-blue-700 text-white border-2 border-black w-full py-2 rounded-xl mt-4 shadow-[2px_2px_0px_rgba(0,0,0,1)] uppercase">
                    Jogar
                  </button>
                </div>

                {/* CARTRIDGE 2: Memory card game */}
                <div className="cursor-pointer bg-emerald-100 hover:bg-emerald-200 border-4 border-black p-4 rounded-2xl shadow-[4px_4px_0px_rgba(0,0,0,1)] transition-all flex flex-col justify-between hover:-translate-y-1 group" onClick={() => selectGame("memory")}>
                  <div className="space-y-2">
                    <span className="text-3xl">🎴</span>
                    <h4 className="font-sans font-black text-base text-zinc-900 uppercase tracking-tight">Memória Restrita</h4>
                    <p className="text-xs text-zinc-650 leading-relaxed">
                      Encontre as correspondências exatas de termo estrangeiro com sua tradução portuguesa neste clássico grid.
                    </p>
                  </div>
                  <button className="cursor-pointer font-black text-xs bg-emerald-600 group-hover:bg-emerald-700 text-white border-2 border-black w-full py-2 rounded-xl mt-4 shadow-[2px_2px_0px_rgba(0,0,0,1)] uppercase">
                    Jogar
                  </button>
                </div>

                {/* CARTRIDGE 3: Cloze test */}
                <div className="cursor-pointer bg-yellow-105 hover:bg-amber-100 border-4 border-black p-4 rounded-2xl shadow-[4px_4px_0px_rgba(0,0,0,1)] transition-all flex flex-col justify-between hover:-translate-y-1 group" onClick={() => selectGame("cloze")}>
                  <div className="space-y-2">
                    <span className="text-3xl">🕳️</span>
                    <h4 className="font-sans font-black text-base text-zinc-900 uppercase tracking-tight">Cloze Test (Lacuna)</h4>
                    <p className="text-xs text-zinc-650 leading-relaxed">
                      Preencha lacunas em exemplos de reforço usando opções inteligentes de distratores gerados locais de suas outras frases.
                    </p>
                  </div>
                  <button className="cursor-pointer font-black text-xs bg-yellow-500 group-hover:bg-yellow-600 text-black border-2 border-black w-full py-2 rounded-xl mt-4 shadow-[2px_2px_0px_rgba(0,0,0,1)] uppercase">
                    Jogar
                  </button>
                </div>

                {/* CARTRIDGE 4: Spaced repetition flashcards */}
                <div className="cursor-pointer bg-red-100 hover:bg-red-200 border-4 border-black p-4 rounded-2xl shadow-[4px_4px_0px_rgba(0,0,0,1)] transition-all flex flex-col justify-between hover:-translate-y-1 group" onClick={() => selectGame("flashcard")}>
                  <div className="space-y-2">
                    <span className="text-3xl">🔄</span>
                    <h4 className="font-sans font-black text-base text-zinc-900 uppercase tracking-tight">Flashcard Ativo</h4>
                    <p className="text-xs text-zinc-650 leading-relaxed">
                      Repetição espaçada inteligente com regra de fim de fila: cartões errados retornam à fila no mesmo instante!
                    </p>
                  </div>
                  <button className="cursor-pointer font-black text-xs bg-red-600 group-hover:bg-red-700 text-white border-2 border-black w-full py-2 rounded-xl mt-4 shadow-[2px_2px_0px_rgba(0,0,0,1)] uppercase">
                    Jogar
                  </button>
                </div>

              </div>
            )}
          </div>

        </div>
      ) : (
        /* GAME BOARD CANVAS (A chunky retro LCD game frame) */
        <div className="bg-white dark:bg-zinc-850 border-4 border-black rounded-3xl p-6 shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] space-y-6">
          
          {/* Active game header screen */}
          <div className="flex items-center justify-between border-b-4 border-black pb-4 flex-wrap gap-2">
            <div>
              <span className="text-xxs font-mono font-black uppercase text-purple-600 bg-purple-100 dark:bg-purple-950 px-2.5 py-1 border border-black rounded-full shadow-[1px_1px_0px_rgba(0,0,0,1)]">
                CARTUCHO ATIVO: {activeGame?.toUpperCase()}
              </span>
              <h3 className="font-sans font-black text-2xl tracking-tight text-zinc-900 dark:text-zinc-100 mt-2">
                {activeGame === "syntax" && "🧩 Reconstruir Sintaxe"}
                {activeGame === "memory" && "🎴 Jogo da Memória"}
                {activeGame === "cloze" && "🕳️ Preencha a Lacuna"}
                {activeGame === "flashcard" && "🔄 Leituras Flashcard"}
              </h3>
            </div>
            
            <button
              onClick={quitGame}
              className="cursor-pointer px-4 py-2 border-2 border-black rounded-xl text-xs font-bold bg-stone-100 hover:bg-stone-200 text-zinc-800 shadow-[2px_2px_0px_rgba(0,0,0,1)] active:translate-y-0.5 active:shadow-none transition-all flex items-center gap-1.2"
            >
              <ArrowLeft className="w-4 h-4" />
              Sair do Arcade
            </button>
          </div>

          {/* ACTIVE SCREEN: JOGO 1 - SYNTAX ENGINE */}
          {activeGame === "syntax" && (
            <div className="space-y-6">
              <div className="space-y-1 text-center py-2">
                <span className="text-xxs font-mono font-black text-zinc-400 uppercase tracking-widest block">Tradução Contextual Guia</span>
                <p className="text-xl font-bold text-indigo-700 dark:text-indigo-400 font-sans italic">
                  "{practiceSentences[currentSentenceIndex].traducao_contextual}"
                </p>
              </div>

              {/* Tapping Construction Yard Grid */}
              <div className="border-4 border-black bg-stone-50 dark:bg-zinc-900 rounded-2xl p-5 min-h-[90px] shadow-inner space-y-3 relative">
                <span className="absolute -top-3 left-4 bg-black text-white font-mono text-[9px] font-bold px-2 py-0.5 rounded">
                  ESTALEIRO DE CONSTRUÇÃO DE SINTAXE
                </span>

                <div className="flex flex-wrap items-center justify-center gap-2 mt-2">
                  {syntaxSelectedBlocks.length === 0 ? (
                    <span className="text-xs text-zinc-400 select-none py-4">Toque nos blocos abaixo e monte a ordem correta para ganhar...</span>
                  ) : (
                    syntaxSelectedBlocks.map((bl, bIdx) => (
                      <button
                        key={`sel_${bl.id}`}
                        onClick={() => handleSyntaxBlockTap(bl)}
                        className="bg-purple-600 text-white font-black border-2 border-black px-3.5 py-2 rounded-xl text-sm shadow-[1.5px_1.5px_0px_rgba(0,0,0,1)] hover:bg-purple-750 transition-colors cursor-pointer"
                        dangerouslySetInnerHTML={{ __html: bl.bloco }}
                      />
                    ))
                  )}
                </div>
              </div>

              {/* Bottom raw block list cartridges */}
              <div className="space-y-3 pt-2">
                <span className="text-xxs font-mono font-black text-zinc-650 dark:text-zinc-450 uppercase tracking-widest block text-center">Blocos lógicos disponíveis (Embaralhados):</span>
                <div className="flex flex-wrap justify-center gap-2">
                  {shuffledBlocks.map((bl) => {
                    const isSelected = syntaxSelectedBlocks.some(b => b.id === bl.id);
                    return (
                      <button
                        key={bl.id}
                        disabled={isSelected}
                        onClick={() => handleSyntaxBlockTap(bl)}
                        className={`text-sm font-black border-2 border-black px-4 py-2.5 rounded-xl transition-all shadow-[2px_2px_0px_rgba(0,0,0,1)] ${
                          isSelected 
                            ? "bg-zinc-200 text-zinc-400 border-zinc-300 scale-95 opacity-50 cursor-not-allowed shadow-none" 
                            : "bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 hover:bg-neutral-100 dark:hover:bg-zinc-700 cursor-pointer active:translate-y-0.5 active:shadow-none"
                        }`}
                        dangerouslySetInnerHTML={{ __html: bl.bloco }}
                      />
                    );
                  })}
                </div>
              </div>

              {/* System trigger and validations */}
              <div className="flex flex-col items-center gap-4 pt-4 border-t-2 border-dashed border-zinc-100 dark:border-zinc-800">
                
                {/* Feedback state message */}
                {syntaxFeedback === "correct" && (
                  <div className="bg-green-100 border-2 border-green-500 text-green-800 font-extrabold px-6 py-2.5 rounded-xl text-sm flex items-center gap-2 animate-bounce">
                    <CheckCircle className="w-5 h-5 text-green-600" />
                    Sintaxe Sensacional! +15 XP Recebido!
                  </div>
                )}
                {syntaxFeedback === "wrong" && (
                  <div className="bg-red-100 border-2 border-red-500 text-red-800 font-extrabold px-6 py-2.5 rounded-xl text-sm flex items-center gap-2">
                    <XCircle className="w-5 h-5 text-red-600" />
                    Seqüência incorreta. Tente reordenar ou redefinir!
                  </div>
                )}

                <div className="flex gap-2 w-full max-w-sm">
                  <button
                    onClick={() => {
                      setSyntaxSelectedBlocks([]);
                      setSyntaxFeedback(null);
                    }}
                    className="flex-1 cursor-pointer font-black text-xs bg-zinc-200 hover:bg-zinc-350 dark:bg-zinc-800 text-black dark:text-zinc-100 border-2 border-black py-3 rounded-xl shadow-[2px_2px_0px_rgba(0,0,0,1)] flex items-center justify-center gap-1.5 active:translate-y-0.5 active:shadow-none transition-all uppercase"
                  >
                    <RotateCcw className="w-4 h-4" />
                    Limpar Estaleiro
                  </button>

                  {syntaxFeedback === "correct" ? (
                    <button
                      onClick={advanceSentence}
                      className="flex-1 cursor-pointer font-black text-xs bg-green-500 hover:bg-green-600 text-white border-2 border-black py-3 rounded-xl shadow-[2px_2px_0px_rgba(0,0,0,1)] flex items-center justify-center gap-1.5 active:translate-y-0.5 active:shadow-none transition-all uppercase"
                    >
                      Avançar
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  ) : (
                    <button
                      onClick={checkSyntaxOrder}
                      disabled={syntaxSelectedBlocks.length === 0}
                      className="flex-1 cursor-pointer font-black text-xs bg-purple-600 hover:bg-purple-700 text-white border-2 border-black py-3 rounded-xl shadow-[2px_2px_0px_rgba(0,0,0,1)] flex items-center justify-center gap-1.5 active:translate-y-0.5 active:shadow-none transition-all disabled:opacity-40 disabled:cursor-not-allowed uppercase"
                    >
                      Validar Ordem
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ACTIVE SCREEN: JOGO 2 - MEMORY TABLE MATCH */}
          {activeGame === "memory" && (
            <div className="space-y-6">
              
              <div className="flex items-center justify-between text-xs font-mono font-bold text-zinc-500 border-b border-black/10 pb-2">
                <span>Movimentos efetuados: <strong className="text-zinc-900 border-2 border-black px-1.5 rounded">{memoryMoves}</strong></span>
                <span>Alvo: Virar pares correspondentes</span>
              </div>

              {/* Grid matching sheet */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {memoryCards.map((card) => {
                  const isChosen = selectedCardIds.includes(card.id);
                  const isMatched = card.isMatched;
                  const isFlipped = card.isFlipped || isMatched || isChosen;

                  return (
                    <div
                      key={card.id}
                      onClick={() => handleCardTap(card.id)}
                      className={`aspect-video cursor-pointer border-3 border-black rounded-lg p-2.5 flex items-center justify-center text-center transition-all duration-300 transform select-none relative ${
                        isMatched
                          ? "bg-emerald-50 text-emerald-800 border-emerald-500 scale-95 opacity-80 shadow-none"
                          : isFlipped
                          ? "bg-white text-zinc-900 scale-100 shadow-[1.5px_1.5px_0px_black]"
                          : "bg-purple-705 text-white bg-slate-900 font-mono text-2xl shadow-[3px_3px_0px_black] hover:-translate-y-0.5 hover:shadow-[4.5px_4.5px_0px_black] justify-center"
                      }`}
                    >
                      {/* CARD SIDES RENDER */}
                      {isFlipped ? (
                        <div 
                          className="text-xs font-extrabold font-sans leading-tight overflow-hidden text-ellipsis line-clamp-3 vocabulary-ruby-render"
                          dangerouslySetInnerHTML={{ __html: card.content }}
                        />
                      ) : (
                        <span className="font-sans font-black text-xl text-yellow-300">?</span>
                      )}

                      {/* Small badge side labels */}
                      {isFlipped && (
                        <span className="absolute bottom-1 right-1 px-1 rounded text-[7px] font-bold uppercase tracking-wide bg-neutral-100 border border-black/20">
                          {card.type === "original" ? "Original" : "Trad"}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Matching footer feedback */}
              {memoryFeedback && (
                <div className="bg-emerald-50 border-3 border-emerald-500 p-5 rounded-2xl flex flex-col sm:flex-row items-center justify-between gap-4 animate-bounce">
                  <div className="flex items-center gap-3">
                    <CheckCircle className="w-8 h-8 text-emerald-600" />
                    <div>
                      <h4 className="font-extrabold text-emerald-900 text-lg">Parabéns! Grid Concluído!</h4>
                      <p className="text-xs text-emerald-700">Você concluiu o pareamento de memória restrito do cofre em <strong>{memoryMoves} jogadas</strong>!</p>
                    </div>
                  </div>
                  <button
                    onClick={() => resetGameState("memory", 0, practiceSentences)}
                    className="cursor-pointer bg-white text-black border-2 border-black font-black text-xs px-4 py-2 rounded-xl h-fit shadow-[2px_2px_0px_rgba(0,0,0,1)] uppercase"
                  >
                    Embaralhar Novo Grid
                  </button>
                </div>
              )}
            </div>
          )}

          {/* ACTIVE SCREEN: JOGO 3 - CLOZE TEST */}
          {activeGame === "cloze" && clozeItem && (
            <div className="space-y-6 animate-fade-in pointer-events-auto">
              
              <div className="space-y-1 text-center py-2">
                <span className="text-xxs font-mono font-black text-zinc-400 uppercase tracking-widest block">Reconstitua o Exemplo de Reforço</span>
                <p className="text-sm font-bold text-zinc-600 dark:text-zinc-400 font-sans italic">
                  Dica de Tradução: "{clozeItem.sourceExample.traducao}"
                </p>
              </div>

              {/* Large display blank box */}
              <div className="border-4 border-black bg-stone-50 dark:bg-zinc-900 rounded-2xl p-6 shadow-inner text-center">
                <div 
                  className="text-2xl leading-loose font-black tracking-normal text-zinc-900 dark:text-zinc-50 inline-block font-sans vocabulary-ruby-render"
                  dangerouslySetInnerHTML={{ __html: clozeItem.promptWithBlank }}
                />
              </div>

              {/* Choices picker lists */}
              <div className="space-y-3">
                <span className="text-xxs font-mono font-black text-zinc-650 dark:text-zinc-400 uppercase tracking-widest block text-center">QUAL OPÇÃO PREENCHE A LACUNA CORRETAMENTE?</span>
                
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {clozeItem.options.map((opt, idx) => {
                    const isSelected = clozeSelectedAnswer === opt;
                    return (
                      <button
                        key={idx}
                        disabled={clozeFeedback !== null}
                        onClick={() => handleClozeAnswer(opt)}
                        className={`text-sm font-black border-3 border-black p-4 rounded-xl shadow-[3px_3px_0px_rgba(0,0,0,1)] transition-all cursor-pointer active:translate-y-0.5 active:shadow-none text-left flex items-center justify-between ${
                          isSelected
                            ? "bg-purple-600 text-white"
                            : "bg-white hover:bg-neutral-100 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-150"
                        } disabled:opacity-85`}
                      >
                        <span>{idx + 1}. {opt}</span>
                        {isSelected && <span className="bg-white/20 px-2 py-0.5 rounded text-[9px] uppercase">Selecionado</span>}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Validations feedback status */}
              <div className="flex flex-col items-center gap-4 pt-4 border-t-2 border-dashed border-zinc-100 dark:border-zinc-805">
                
                {clozeFeedback === "correct" && (
                  <div className="bg-green-150 border-2 border-green-500 text-green-900 font-black px-6 py-2.5 rounded-xl text-sm flex items-center gap-2 animate-bounce">
                    <CheckCircle className="w-5 h-5 text-green-600" />
                    Preenchimento Correto! +20 XP !
                  </div>
                )}
                {clozeFeedback === "wrong" && (
                  <div className="bg-red-100 border-2 border-red-500 text-red-900 font-black px-6 py-2.5 rounded-xl text-sm flex items-center gap-2">
                    <XCircle className="w-5 h-5 text-red-500" />
                    Resposta incorreta. A correta era: "{clozeItem.correctOption}"
                  </div>
                )}

                <div className="flex gap-2 w-full max-w-sm">
                  {clozeFeedback ? (
                    <button
                      onClick={advanceSentence}
                      className="flex-1 cursor-pointer font-black text-xs bg-green-500 hover:bg-green-600 text-white border-2 border-black py-3 rounded-xl shadow-[2px_2px_0px_rgba(0,0,0,1)] flex items-center justify-center gap-1.5 active:translate-y-0.5 active:shadow-none transition-all uppercase"
                    >
                      Proxima Frase
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  ) : (
                    <button
                      onClick={submitClozeAnswer}
                      disabled={!clozeSelectedAnswer}
                      className="flex-1 cursor-pointer font-black text-xs bg-purple-600 hover:bg-purple-700 text-white border-2 border-black py-3 rounded-xl shadow-[2px_2px_0px_rgba(0,0,0,1)] flex items-center justify-center gap-1.5 active:translate-y-0.5 active:shadow-none transition-all disabled:opacity-40 disabled:cursor-not-allowed uppercase"
                    >
                      Confirmar Resposta
                    </button>
                  )}
                </div>
              </div>

            </div>
          )}

          {/* ACTIVE SCREEN: JOGO 4 - SPACED REPETITION FLASHCARDS */}
          {activeGame === "flashcard" && flashcardQueue.length > 0 && (
            <div className="space-y-6">
              
              <div className="flex items-center justify-between text-xs font-mono font-bold text-zinc-400">
                <span>Pilha da Rodada: {flashcardIndex + 1} de {flashcardQueue.length} restantes</span>
                <span>Estilo: Repetição Espaçada Real-Time</span>
              </div>

              {/* THE 3D FLIPPABLE CONTAINER CARD */}
              <div className="flex justify-center py-4">
                <div 
                  onClick={() => setIsFlipped(prev => !prev)}
                  className="w-full max-w-md aspect-[16/10] relative transition-transform duration-500 select-none cursor-pointer transform hover:scale-[1.01]"
                  style={{ perspective: "1000px" }}
                >
                  {/* Card Front Side (Original Kanji / Foreing phrase) */}
                  <div 
                    className={`absolute inset-0 bg-[#eff6ff] dark:bg-zinc-900 border-4 border-black rounded-2xl p-6 flex flex-col justify-between items-center text-center shadow-[4px_4px_0px_black] backface-hidden transition-transform duration-500 ${
                      isFlipped ? "rotate-y-180" : "rotate-y-0"
                    }`}
                  >
                    <span className="text-[9px] bg-sky-500 text-white font-mono font-bold px-2 py-0.5 rounded border border-black/30">
                       {flashcardQueue[flashcardIndex].idioma_detectado.toUpperCase()} - FRENTE
                    </span>

                    <div 
                      className="text-2xl font-black text-zinc-900 dark:text-zinc-100 vocabulary-ruby-render leading-relaxed"
                      dangerouslySetInnerHTML={{ __html: flashcardQueue[flashcardIndex].texto_com_furigana }}
                    />

                    <span className="text-[10px] text-zinc-400 font-mono animate-pulse">
                      Toque na carta para revelar a tradução 🔄
                    </span>
                  </div>

                  {/* Card Back Side (Translation & Grammar) */}
                  <div 
                    className={`absolute inset-0 bg-[#fefce8] dark:bg-zinc-905 border-4 border-black rounded-2xl p-6 flex flex-col justify-between items-center text-center shadow-[4px_4px_0px_black] backface-hidden transition-transform duration-500 ${
                      isFlipped ? "rotate-y-0" : "-rotate-y-180"
                    }`}
                  >
                    <span className="text-[9px] bg-yellow-400 text-black font-mono font-bold px-2 py-0.5 rounded border border-black/30">
                      REVELADO - VERSO
                    </span>

                    <div className="space-y-2">
                      <p className="text-xl font-black text-purple-750 font-sans pl-1">
                        "{flashcardQueue[flashcardIndex].traducao_contextual}"
                      </p>
                      <p className="text-[11px] text-zinc-600 dark:text-zinc-300 max-w-xs mt-1 border-t border-black/10 pt-2 line-clamp-3 leading-relaxed">
                        💡 {flashcardQueue[flashcardIndex].explicacao_gramatical}
                      </p>
                    </div>

                    <span className="text-[9px] text-zinc-400 font-mono">
                      Toque na carta para ver a frente de novo
                    </span>
                  </div>
                </div>
              </div>

              {/* System queues feedback trigger controls */}
              <div className="flex flex-col items-center gap-4">
                {roundCompleted ? (
                  <div className="bg-emerald-50 border-3 border-emerald-500 p-5 rounded-2xl flex flex-col items-center gap-3 text-center w-full max-w-md animate-bounce">
                    <CheckCircle className="w-8 h-8 text-emerald-600" />
                    <div>
                      <h4 className="font-extrabold text-emerald-950 text-lg">Excelente, rodada perfeita!</h4>
                      <p className="text-xs text-emerald-700">Você dominou todos os flashcards e concluiu a rodada de repetição espaçada!</p>
                    </div>
                    <button
                      onClick={() => resetGameState("flashcard", 0, practiceSentences)}
                      className="cursor-pointer bg-white text-black border-2 border-black font-black text-xs px-4 py-2 rounded-xl mt-1 shadow-[2px_2px_0px_rgba(0,0,0,1)] uppercase"
                    >
                      Recomeçar Pilha
                    </button>
                  </div>
                ) : (
                  <div className="space-y-2 text-center w-full max-w-sm">
                    <span className="text-xxs font-mono font-black text-zinc-500 uppercase tracking-widest block">Seja sincero com seu aprendizado:</span>
                    
                    <div className="flex gap-3">
                      <button
                        onClick={() => handleFlashcardAnswer(false)}
                        className="flex-1 cursor-pointer font-black text-xs bg-red-100 hover:bg-red-200 text-red-800 border-2 border-black py-3 rounded-xl shadow-[2.5px_2.5px_0px_black] active:translate-y-0.5 active:shadow-none transition-all flex items-center justify-center gap-1.5 uppercase"
                      >
                        Errei ❌
                      </button>

                      <button
                        onClick={() => handleFlashcardAnswer(true)}
                        className="flex-1 cursor-pointer font-black text-xs bg-green-100 hover:bg-green-200 text-green-800 border-2 border-black py-3 rounded-xl shadow-[2.5px_2.5px_0px_black] active:translate-y-0.5 active:shadow-none transition-all flex items-center justify-center gap-1.5 uppercase"
                      >
                        Acertei ✅
                      </button>
                    </div>

                    <p className="text-[10px] text-zinc-400 font-mono mt-1">
                      (Cards que você "Errar" irão para o final da fila local, repetindo até você acertar!)
                    </p>
                  </div>
                )}
              </div>

            </div>
          )}

        </div>
      )}

    </div>
  );
}
