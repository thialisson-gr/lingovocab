/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { Sentence } from "./types";
import VaultTab from "./components/VaultTab";
import ArcadeTab from "./components/ArcadeTab";
import NativeCaptureSimulator from "./components/NativeCaptureSimulator";
import SentenceDetail from "./components/SentenceDetail";

import { 
  BookOpen, 
  Gamepad2, 
  Moon, 
  Sun, 
  Plus, 
  Loader2, 
  CheckCircle, 
  Smartphone,
  Sparkles, 
  Info, 
  HelpCircle,
  Clock,
  ChevronLeft,
  X,
  Volume2
} from "lucide-react";

interface ToastNotification {
  id: string;
  message: string;
  type: "info" | "success" | "error";
}

const AVAILABLE_MODELS = [
  {
    id: "gemini-3.5-flash",
    name: "Gemini 3.5 Flash",
    tag: "Estrela / Sugerido",
    isSuggested: true,
    speed: "Ultra-Rápido",
    cost: "Gratuito (Nível Básico)",
    desc: "A melhor escolha para o LingoCofre. Tradução de japonês com furigana, explicações de inglês/francês e geração de dados estruturados com extrema rapidez e eficiência de token.",
    badgeColor: "bg-amber-100 text-amber-800 border-amber-300 dark:bg-amber-900/40 dark:text-amber-300 dark:border-amber-700/50"
  },
  {
    id: "gemini-3.1-pro-preview",
    name: "Gemini 3.1 Pro (Preview)",
    tag: "Paid / Raciocínio Máximo",
    isSuggested: false,
    speed: "Médio",
    cost: "Requer Chave Paga",
    desc: "Modelo premium para insights linguísticos aprofundados, conexões gramaticais avançadas e contextos hiper-complexos. Ótimo caso queira aprender termos acadêmicos ou dialetos regionais raros.",
    badgeColor: "bg-purple-100 text-purple-800 border-purple-300 dark:bg-purple-900/40 dark:text-purple-300 dark:border-purple-700/50"
  },
  {
    id: "gemini-3.1-flash-lite",
    name: "Gemini 3.1 Flash Lite",
    tag: "Leveza Máxima",
    isSuggested: false,
    speed: "Rápido",
    cost: "Gratuito (Nível Básico)",
    desc: "Altamente otimizado para tarefas de baixíssima complexidade e latência minúscula. Fornece resultados mais simplificados com baixo consumo geral de recursos de IA.",
    badgeColor: "bg-blue-100 text-blue-800 border-blue-300 dark:bg-blue-900/40 dark:text-blue-300 dark:border-blue-700/50"
  }
];

export default function App() {
  const [sentences, setSentences] = useState<Sentence[]>([]);
  const [selectedIdsForPractice, setSelectedIdsForPractice] = useState<string[]>([]);
  const [selectedSentence, setSelectedSentence] = useState<Sentence | null>(null);
  const [mobileDetailOpen, setMobileDetailOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<"vault" | "arcade">("vault");
  const darkMode = false;
  const [captureInputText, setCaptureInputText] = useState("");
  const [isCapturing, setIsCapturing] = useState(false);

  // Model Selector state
  const [currentModel, setCurrentModel] = useState("gemini-3.5-flash");
  const [isModelAccordionOpen, setIsModelAccordionOpen] = useState(false);

  // Background headless tasks queue state
  const [headlessTasks, setHeadlessTasks] = useState<any[]>([]);
  const [toasts, setToasts] = useState<ToastNotification[]>([]);

  // 1. Load initial vocabulary database
  const fetchSentences = async (silently = false) => {
    try {
      const res = await fetch("/api/sentences");
      if (res.ok) {
        const data = await res.json();
        
        // Sort sentences by criado_em descending (newest first)
        const sortedData = [...data].sort((a: any, b: any) => {
          const ad = a.criado_em ? new Date(a.criado_em).getTime() : 0;
          const bd = b.criado_em ? new Date(b.criado_em).getTime() : 0;
          return bd - ad;
        });

        setSentences(sortedData);
        
        // Auto-select first sentence as active detail for tablet side-by-side on load if none selected
        if (sortedData.length > 0 && !selectedSentence) {
          setSelectedSentence(sortedData[0]);
        }
      }
    } catch (err) {
      if (err instanceof Error && (err.message.includes("Failed to fetch") || err.message.includes("fetch"))) {
        console.warn("Erro temporário de rede sincronizando com banco de dados (servidor reiniciando).");
      } else {
        console.error("Erro sincronizando com banco de dados:", err);
      }
    }
  };

  // Fetch model settings
  const fetchSettings = async () => {
    try {
      const res = await fetch("/api/settings/model");
      if (res.ok) {
        const data = await res.json();
        setCurrentModel(data.activeModel);
      }
    } catch (err) {
      if (err instanceof Error && (err.message.includes("Failed to fetch") || err.message.includes("fetch"))) {
        console.warn("Erro temporário de rede ao carregar modelo ativo (servidor reiniciando).");
      } else {
        console.error("Erro ao carregar modelo ativo:", err);
      }
    }
  };

  const handleUpdateModel = async (modelName: string) => {
    try {
      const res = await fetch("/api/settings/model", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ model: modelName })
      });
      if (res.ok) {
        const data = await res.json();
        setCurrentModel(data.activeModel);
        addToast(`🧠 Cerebro de IA alterado para: ${data.activeModel}`, "success");
      } else {
        const errData = await res.json();
        addToast(`Erro: ${errData.error || "Não foi possível alterar."}`, "error");
      }
    } catch (err) {
      addToast("Erro de rede ao trocar o modelo de IA.", "error");
    }
  };

  useEffect(() => {
    fetchSentences();
    fetchSettings();
  }, []);

  // 2. Poll background headless tasks for silent captures
  useEffect(() => {
    const pollInterval = setInterval(async () => {
      try {
        const res = await fetch("/api/headless-tasks");
        if (res.ok) {
          const tasksData = await res.json();
          
          // Compare tasks to see if any completed or changed state, triggering Toasts
          tasksData.forEach((task: any) => {
            const oldTask = headlessTasks.find(t => t.id === task.id);
            
            if (!oldTask) {
              // Brand new task registered
              addToast(
                `[Captura OS] Novo texto recebido via segundo plano: "${task.texto_original.slice(0, 18)}..." - IA analisando silenciosamente!`,
                "info"
              );
            } else if (oldTask.status === "processing" && task.status === "completed") {
              // Silent task completed processing
              addToast(
                `✓ [Vocabular Terminado] Processamento concluído com sucesso! Nova lição inserida no seu Cofre de Idiomas!`,
                "success"
              );
              // Refetch list since db updated
              fetchSentences(true);
            } else if (oldTask.status === "processing" && task.status === "failed") {
              // Failed
              addToast(
                `❌ Erro analisando texto de segundo plano: ${task.error || "Erro de IA"}`,
                "error"
              );
            }
          });

          setHeadlessTasks(tasksData);
        }
      } catch (err) {
        // Prevent registering transient network offline errors during dev server reloads as fatal app crashes
        const isTransient = err instanceof Error && (err.message.includes("Failed to fetch") || err.message.includes("fetch"));
        if (!isTransient) {
          console.error("Poller headless task error:", err);
        } else {
          console.warn("Poller headless task temporary offline (expected during dev server reloads).");
        }
      }
    }, 2500);

    return () => clearInterval(pollInterval);
  }, [headlessTasks]);

  // Toast adder helper
  const addToast = (message: string, type: "info" | "success" | "error" = "info") => {
    const id = "toast_" + Math.random().toString(36).substring(2, 9);
    setToasts(prev => [...prev, { id, message, type }]);
    
    // Automatically fade out after 5.5s
    setTimeout(() => {
      removeToast(id);
    }, 5500);
  };

  const removeToast = (id: string) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  };

  // 3. Trigger manual capture (foreground fast input)
  const handleForegroundCapture = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!captureInputText.trim()) return;

    setIsCapturing(true);
    addToast("Processando frase digitada. Aguarde a análise do Professor de Linguística...", "info");

    try {
      // Trigger background silent capture directly to show headless responsiveness!
      const res = await fetch("/api/sentences/capture-async", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: captureInputText })
      });

      if (res.ok) {
        setCaptureInputText("");
      } else {
        addToast("Falha ao registrar captura.", "error");
      }
    } catch (err) {
      addToast("Erro de conexão com o servidor de IA.", "error");
    } finally {
      setIsCapturing(false);
    }
  };

  // Native simulator background capture interceptor
  const handleNativeCaptureTriggered = async (text: string) => {
    try {
      const res = await fetch("/api/sentences/capture-async", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text })
      });
      if (!res.ok) {
        addToast("Erro ao processar captura nativa.", "error");
      }
    } catch (err) {
      addToast("Erro na transmissão nativa de dados.", "error");
    }
  };

  // Delete sentence handler
  const handleDeleteSentence = async (id: string) => {
    try {
      const res = await fetch(`/api/sentences/${id}`, { method: "DELETE" });
      if (res.ok) {
        addToast("Lembrete removido com sucesso.", "info");
        setSentences(prev => prev.filter(s => s.id !== id));
        setSelectedIdsForPractice(prev => prev.filter(pId => pId !== id));
        
        // Reset selections pointers
        if (selectedSentence?.id === id) {
          setSelectedSentence(null);
          setMobileDetailOpen(false);
        }
      }
    } catch (err) {
      addToast("Erro ao tentar remover frase.", "error");
    }
  };

  // Selection Checkbox Mechanics
  const handleTogglePracticeId = (id: string) => {
    if (selectedIdsForPractice.includes(id)) {
      setSelectedIdsForPractice(prev => prev.filter(pId => pId !== id));
    } else {
      setSelectedIdsForPractice(prev => [...prev, id]);
    }
  };

  const handleSelectAllPracticeIds = (ids: string[]) => {
    setSelectedIdsForPractice(prev => Array.from(new Set([...prev, ...ids])));
  };

  const handleDeselectAllPracticeIds = () => {
    setSelectedIdsForPractice([]);
  };

  const handleSelectSentence = (sentence: Sentence) => {
    setSelectedSentence(sentence);
    setMobileDetailOpen(true);
  };

  const handleClearCompletedHeadlessTasks = async () => {
    try {
      const res = await fetch("/api/headless-tasks/clear", { method: "POST" });
      if (res.ok) {
        const data = await res.json();
        setHeadlessTasks(data.queue);
      }
    } catch (err) {}
  };

  return (
    <div className={`min-h-screen font-sans transition-colors duration-250 ${darkMode ? "dark bg-zinc-950 text-zinc-100" : "bg-[#fbfafd] text-zinc-900"}`}>
      
      {/* FLOATING NEON-BENTO TOASTS SYSTEM */}
      <div className="fixed top-8 right-4 lg:right-8 z-50 max-w-sm w-full space-y-2.5 pointer-events-auto">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`border-4 border-black p-4 rounded-xl shadow-[4px_4px_0px_rgba(0,0,0,1)] flex items-start gap-3 transform transition-all duration-300 translate-x-0 ${
              toast.type === "success" 
                ? "bg-emerald-150 text-emerald-950" 
                : toast.type === "error"
                ? "bg-red-100 text-red-950"
                : "bg-blue-100 text-blue-900"
            }`}
          >
            <div className="flex-shrink-0 mt-0.5">
              {toast.type === "success" ? (
                <CheckCircle className="w-5 h-5 text-emerald-700" />
              ) : (
                <Info className="w-5 h-5 text-blue-700" />
              )}
            </div>
            
            <div className="flex-1">
              <p className="font-bold text-xs leading-relaxed">{toast.message}</p>
            </div>

            <button 
              onClick={() => removeToast(toast.id)}
              className="cursor-pointer text-zinc-500 hover:text-zinc-800 p-0.5 border border-black/20 rounded bg-white/40"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}
      </div>

      {/* MASTER APPLICATION CONTENT WINDOW */}
      <div className="max-w-7xl mx-auto px-4 py-6 space-y-6">
        
        {/* TOP COMPONENT: HEADERS & CAPTURE CHIPS */}
        <header className="flex flex-col md:flex-row md:items-center justify-between gap-4 py-2">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="text-3xl">🗃️</span>
              <h1 className="font-sans font-extrabold text-3xl tracking-tight text-zinc-950 dark:text-zinc-50 uppercase leading-none">
                LingoCofre
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Active Model Badge */}
            <div className="hidden sm:flex bg-purple-50 dark:bg-purple-950/40 border-2 border-black px-3 py-1 text-[11px] font-mono rounded-lg shadow-[1.5px_1.5px_0px_rgba(0,0,0,1)] items-center gap-1.5 text-purple-950 dark:text-purple-350" title="Alimentado de forma híbrida e otimizada pelo Google Gemini 3.5">
              🧠 Motor IA: <strong className="text-purple-700 dark:text-purple-400">Poliglota Inteligente</strong>
            </div>

            {/* Simulated Menu Header badge */}
            <div className="bg-yellow-405 border-2 border-black bg-stone-50 dark:bg-zinc-805 px-3 py-1 text-[11px] font-mono rounded-lg shadow-[1.5px_1.5px_0px_rgba(0,0,0,1)]">
              API Status: <strong className="text-green-600">CONNECTED</strong>
            </div>
          </div>
        </header>

        {/* TOP COMPONENT: ACTIVE MANUALLY CAPTURE BAR */}
        <div className="bg-white dark:bg-zinc-900 border-4 border-black p-4 rounded-2xl shadow-[4px_4px_0px_rgba(0,0,0,1)]">
          <form onSubmit={handleForegroundCapture} className="flex flex-col md:flex-row gap-3">
            <div className="flex-1 relative border-4 border-black bg-stone-50 dark:bg-zinc-800 rounded-xl p-1 shadow-[2px_2px_0px_rgba(0,0,0,1)] flex items-center pr-3">
              <span className="text-base px-2">🚀</span>
              <input
                type="text"
                placeholder="Capturar Frase: Insira frase ou palavra em qualquer idioma (Japonês, Inglês, Francês, Espanhol, Italiano ou outro)..."
                value={captureInputText}
                onChange={(e) => setCaptureInputText(e.target.value)}
                disabled={isCapturing}
                className="w-full pl-1 py-1 focus:outline-none bg-transparent text-xs font-sans font-black text-zinc-900 dark:text-zinc-100"
              />
            </div>
            <button
              type="submit"
              disabled={isCapturing || !captureInputText.trim()}
              className="cursor-pointer font-black text-xs bg-purple-600 hover:bg-purple-700 disabled:bg-zinc-300 disabled:text-zinc-500 disabled:cursor-not-allowed text-white border-2 border-black px-6 py-3.5 rounded-xl shadow-[2.5px_2.5px_0px_black] active:translate-y-0.5 active:shadow-none transition-all uppercase flex items-center justify-center gap-1.5"
            >
              {isCapturing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
              Capturar Instantâneo
            </button>
          </form>
        </div>

        {/* NATIVE INTERACTIVE CONTEXT SIMULATOR BLOCK */}
        <NativeCaptureSimulator onCaptureTriggered={handleNativeCaptureTriggered} />

        {/* HEADLESS BACKGROUND STATUS TRACKER PANEL */}
        {headlessTasks.length > 0 && (
          <div className="bg-zinc-900 text-zinc-100 border-4 border-black p-4 rounded-2xl shadow-[4px_4px_0px_rgba(0,0,0,1)] relative overflow-hidden">
            <span className="absolute top-2 right-2 flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-zinc-400 rotate-12" />
              <button 
                onClick={handleClearCompletedHeadlessTasks}
                className="text-[9px] font-mono underline hover:text-zinc-300 pr-2 cursor-pointer"
              >
                Limpar Concluídos
              </button>
            </span>
            <h4 className="font-mono text-xxs tracking-wider uppercase text-zinc-400 mb-2">
              Monitor de Tarefas Headless de Segundo Plano (OS Context Selector)
            </h4>
            
            <div className="space-y-1 max-h-32 overflow-y-auto">
              {headlessTasks.map((task) => (
                <div key={task.id} className="flex items-center justify-between text-xs font-mono py-1 border-b border-zinc-800 last:border-0">
                  <span className="text-zinc-350 truncate max-w-sm">
                    ⚙️ Tópico: <strong className="text-zinc-100">"{task.texto_original}"</strong>
                  </span>
                  
                  <div className="flex items-center gap-2">
                    {task.status === "processing" ? (
                      <span className="text-xxs uppercase bg-blue-900/50 text-blue-300 border border-blue-700 px-1.5 py-0.5 rounded flex items-center gap-1">
                        <Loader2 className="w-2.5 h-2.5 animate-spin" />
                        IA Traduzindo
                      </span>
                    ) : task.status === "completed" ? (
                      <span className="text-xxs uppercase bg-green-900/55 text-emerald-300 border border-green-700 px-1.5 py-0.5 rounded">
                        ✓ Inserido no Cofre
                      </span>
                    ) : (
                      <span className="text-xxs uppercase bg-red-900/55 text-red-300 border border-red-700 px-1.5 py-0.5 rounded">
                        Falhou
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* INTERACTIVE NAVIGATION TAB PREVIEW - NEO-BENTO SWEEP */}
        <div className="flex border-4 border-black bg-stone-100 dark:bg-zinc-800 p-1.5 rounded-2xl shadow-[4px_4px_0px_rgba(0,0,0,1)]">
          
          <button
            onClick={() => setActiveTab("vault")}
            className={`cursor-pointer flex-1 py-3 text-sm font-black uppercase tracking-wider rounded-xl transition-all flex items-center justify-center gap-2 ${
              activeTab === "vault"
                ? "bg-purple-600 text-white shadow-[2px_2px_0px_rgba(0,0,0,1)] border-2 border-black"
                : "text-zinc-700 dark:text-zinc-300 hover:bg-neutral-200 dark:hover:bg-zinc-700"
            }`}
          >
            <BookOpen className="w-4 h-4" />
            Cofre de Vocabulário ({sentences.length})
          </button>
          
          <button
            onClick={() => setActiveTab("arcade")}
            className={`cursor-pointer flex-1 py-3 text-sm font-black uppercase tracking-wider rounded-xl transition-all flex items-center justify-center gap-2 ${
              activeTab === "arcade"
                ? "bg-purple-600 text-white shadow-[2px_2px_0px_rgba(0,0,0,1)] border-2 border-black"
                : "text-zinc-700 dark:text-zinc-300 hover:bg-neutral-200 dark:hover:bg-zinc-700"
            }`}
          >
            <Gamepad2 className="w-4 h-4" />
            Prática Focada (Arcade)
          </button>

        </div>

        {/* CENTRAL VIEW AREA */}
        <main className="min-h-[450px]">
          
          {/* TAB 1: COFRE COFRE DE VOCABULARIO */}
          {activeTab === "vault" && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
              
              {/* Left Side (1/3 or full-width on mobile): Sentences vault repository */}
              <div className="lg:col-span-1 space-y-4">
                <VaultTab
                  sentences={sentences}
                  selectedIdsForPractice={selectedIdsForPractice}
                  onTogglePracticeId={handleTogglePracticeId}
                  onSelectAllPracticeIds={handleSelectAllPracticeIds}
                  onDeselectAllPracticeIds={handleDeselectAllPracticeIds}
                  onSelectSentence={handleSelectSentence}
                  selectedSentence={selectedSentence}
                  onDeleteSentence={handleDeleteSentence}
                  onJumpToArcade={() => setActiveTab("arcade")}
                />
              </div>

              {/* Right Side (2/3): Lesson Details Area */}
              {/* TABLET / DESKTOP PANEL DUAL: Side by side desktop layout */}
              <div className="hidden lg:block lg:col-span-2">
                {selectedSentence ? (
                  <div className="sticky top-6">
                    <SentenceDetail sentence={selectedSentence} />
                  </div>
                ) : (
                  <div className="bg-white dark:bg-zinc-900 border-4 border-black p-10 rounded-2xl shadow-[4px_4px_0px_rgba(0,0,0,1)] text-center space-y-3 sticky top-6">
                    <div className="text-6xl">📖</div>
                    <h3 className="font-sans font-black text-xl text-zinc-800 dark:text-zinc-100">Painel Detelhado Side-by-Side</h3>
                    <p className="text-zinc-500 text-xs max-w-sm mx-auto leading-relaxed">
                      Selecione qualquer frase do seu cofre de vocabulário na lista à esquerda para carregar a pronúncia fônica, gramática e os card de exemplos!
                    </p>
                  </div>
                )}
              </div>

              {/* MOBILE DETAILED VIEW INTERCEPTOR: Opens in fullscreen screen overlays */}
              {mobileDetailOpen && selectedSentence && (
                <div className="fixed inset-0 bg-stone-900/60 z-40 lg:hidden overflow-y-auto p-4 flex items-center justify-center animate-fade-in">
                  <div className="w-full max-w-2xl bg-white dark:bg-zinc-90 w border-4 border-black rounded-3xl shadow-2xl p-6 relative">
                    
                    {/* Header overlay ribbon */}
                    <div className="flex items-center justify-between border-b-2 border-black pb-3 mb-4 select-none">
                      <button
                        onClick={() => setMobileDetailOpen(false)}
                        className="cursor-pointer bg-stone-105 border border-black dark:text-black py-1 px-3 rounded text-xs font-bold shadow-[1px_1px_0px_black] active:scale-95 flex items-center gap-1"
                      >
                        <ChevronLeft className="w-4 h-4" /> Voltar ao cofre
                      </button>
                      <span className="text-[10px] font-mono font-bold text-zinc-400">Mobile Detail</span>
                    </div>

                    <SentenceDetail sentence={selectedSentence} />

                    <div className="mt-6 pt-4 border-t-2 border-black/10 flex justify-end">
                      <button
                        onClick={() => setMobileDetailOpen(false)}
                        className="cursor-pointer bg-black text-white px-5 py-2 rounded-xl text-xs font-bold border-2 border-black shadow-[2px_2px_0px_rgba(0,0,0,1)] active:scale-95"
                      >
                        Fechar
                      </button>
                    </div>

                  </div>
                </div>
              )}

            </div>
          )}

          {/* TAB 2: PRATICA FOCADA (ARCADE) */}
          {activeTab === "arcade" && (
            <div className="animate-fade-in">
              <ArcadeTab
                sentences={sentences}
                selectedIdsForPractice={selectedIdsForPractice}
                onTogglePracticeId={handleTogglePracticeId}
                onSelectAllPracticeIds={handleSelectAllPracticeIds}
                onDeselectAllPracticeIds={handleDeselectAllPracticeIds}
              />
            </div>
          )}

        </main>

      </div>
    </div>
  );
}
