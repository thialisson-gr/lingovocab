import React, { useState } from "react";
import { Sliders, CheckCircle2, Loader2, Sparkles, Smartphone, Eye, Share2, Clipboard, Globe } from "lucide-react";

interface NativeCaptureSimulatorProps {
  onCaptureTriggered: (text: string) => void;
}

export default function NativeCaptureSimulator({ onCaptureTriggered }: NativeCaptureSimulatorProps) {
  const [selectedPresetText, setSelectedPresetText] = useState("");
  const [customInputText, setCustomInputText] = useState("");
  const [showNativeMenu, setShowNativeMenu] = useState(false);
  const [isPhoneVisible, setIsPhoneVisible] = useState(true);

  // High-quality bilingual presets for fast selection and capture tests
  const PRESET_TEXTS = [
    {
      lang: "ja",
      name: "Japonês (Clima & Viagem)",
      text: "京都の秋はとても美しく、紅葉が有名です。"
    },
    {
      lang: "fr",
      name: "Francês (Gastronomia)",
      text: "Il faut que nous choisissions un bon vin rouge."
    },
    {
      lang: "en",
      name: "Inglês (Trabalho & Foco)",
      text: "I am looking forward to collaborating with your creative team."
    }
  ];

  const handlePresetSelect = (text: string) => {
    setSelectedPresetText(text);
    setCustomInputText(text);
    setShowNativeMenu(true);
  };

  const handleCaptureTrigger = () => {
    const textToCapture = customInputText || selectedPresetText;
    if (!textToCapture.trim()) return;
    
    // Trigger callback
    onCaptureTriggered(textToCapture);
    
    // Reset state
    setShowNativeMenu(false);
    setCustomInputText("");
    setSelectedPresetText("");
  };

  return (
    <div id="capture_simulator_container" className="bg-yellow-50 dark:bg-zinc-900 border-4 border-black p-6 rounded-3xl shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] relative transition-all duration-300">
      {/* Neo-Bento Accent Tag */}
      <span className="absolute -top-3 left-6 bg-purple-500 text-white font-mono text-xs font-bold border-2 border-black px-3 py-1 rounded-full shadow-[2px_2px_0px_rgba(0,0,0,1)]">
        BACKGROUND CAPTURE SIMULATOR
      </span>

      <div className="flex flex-col lg:flex-row gap-6 mt-2">
        {/* Left Side: Explanation Bento & Selection */}
        <div className="flex-1 flex flex-col justify-between">
          <div>
            <h3 className="font-sans font-black text-2xl text-zinc-900 dark:text-zinc-100 flex items-center gap-2 tracking-tight">
              <Globe className="text-purple-600 dark:text-purple-400 w-6 h-6" />
              Simulador Headless OS
            </h3>
            <p className="text-zinc-600 dark:text-zinc-400 text-sm mt-3 leading-relaxed">
              Como o navegador roda em sandbox (iframe), não podemos interceptar o clique fora dele. 
              Este simulador <strong>demonstra de forma idêntica</strong> o fluxo planejado de segundo plano (headless task).
            </p>
            
            <div className="bg-zinc-100 dark:bg-zinc-800 border-2 border-black p-4 rounded-xl mt-4">
              <h4 className="font-bold text-xs text-zinc-700 dark:text-zinc-300 uppercase tracking-wider mb-2">Instruções para teste:</h4>
              <ul className="text-xs text-zinc-600 dark:text-zinc-400 space-y-1 list-disc list-inside">
                <li>Selecione um texto de exemplo abaixo ou digite seu texto próprio.</li>
                <li>Clique em <strong className="text-purple-600">"Capturar em Seg. Plano"</strong> no menu suspenso.</li>
                <li>Uma notificação instantânea (Toast) aparecerá enquanto a IA analisa o texto de forma invisível.</li>
                <li>Sua nova lição entrará em tempo real no <strong>Cofre de Vocabulário</strong>!</li>
              </ul>
            </div>
          </div>

          <div className="mt-5 space-y-3">
            <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 uppercase">Textos de teste rápido:</label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {PRESET_TEXTS.map((preset, index) => (
                <button
                  key={index}
                  onClick={() => handlePresetSelect(preset.text)}
                  className="bg-white dark:bg-zinc-800 hover:bg-purple-100 dark:hover:bg-purple-950/30 border-2 border-black p-3.5 rounded-xl text-left font-sans text-xs flex flex-col justify-between h-24 shadow-[2px_2px_0px_rgba(0,0,0,1)] active:translate-y-0.5 active:shadow-none transition-all cursor-pointer"
                >
                  <span className="font-bold text-[10px] uppercase text-purple-600 dark:text-purple-400 block tracking-wide">
                    {preset.name}
                  </span>
                  <span className="text-zinc-800 dark:text-zinc-200 line-clamp-2 mt-1 italic font-medium">
                    "{preset.text}"
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right Side: Smartphone Simulation frame */}
        {isPhoneVisible && (
          <div className="w-full md:w-80 mx-auto bg-zinc-800 dark:bg-zinc-950 border-4 border-black rounded-[2.5rem] p-3 shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] flex flex-col items-center relative overflow-hidden">
            {/* Speaker & camera notch */}
            <div className="w-24 h-4 bg-black rounded-full mb-3 flex items-center justify-center relative">
              <span className="w-2 h-2 bg-zinc-800 rounded-full absolute right-6"></span>
              <span className="w-10 h-1 bg-zinc-900 rounded-full"></span>
            </div>

            {/* Inner Phone Screen */}
            <div className="w-full aspect-[9/16] bg-zinc-50 dark:bg-zinc-900 border-2 border-black rounded-[1.8rem] flex flex-col justify-between overflow-hidden relative">
              {/* Header bar */}
              <div className="bg-zinc-200 dark:bg-zinc-800 border-b border-black p-2 flex items-center justify-between font-mono text-[9px] font-bold text-zinc-600 dark:text-zinc-400">
                <span>09:41 AM</span>
                <span className="text-[10px]">📶 🔋 100%</span>
              </div>

              {/* Mock App Page Content */}
              <div className="flex-1 p-3 flex flex-col justify-between overflow-y-auto">
                <div className="space-y-2">
                  <div className="flex items-center gap-1.5 text-xs text-purple-600 dark:text-purple-400 font-bold font-mono">
                    <Smartphone className="w-3.5 h-3.5" />
                    <span>Língua Estrangeira App</span>
                  </div>
                  
                  {/* Fake input text content screen */}
                  <div className="bg-white dark:bg-zinc-800 border border-black p-2.5 rounded-lg text-[11px] leading-relaxed text-zinc-800 dark:text-zinc-200 shadow-[1px_1px_0px_rgba(0,0,0,1)]">
                    <textarea
                      placeholder="Selecione um texto de exemplo à esquerda ou digite alguma palavra/frase aqui para testar..."
                      value={customInputText}
                      onChange={(e) => {
                        setCustomInputText(e.target.value);
                        if (e.target.value.length > 0) setShowNativeMenu(true);
                        else setShowNativeMenu(false);
                      }}
                      className="w-full h-16 bg-transparent border-0 ring-0 focus:outline-none resize-none text-zinc-900 dark:text-zinc-100 font-sans"
                    />
                  </div>
                </div>

                {/* Simulated Context Selection Menu */}
                {showNativeMenu && (
                  <div className="bg-black text-white rounded-lg p-1.5 border border-white text-[10px] absolute top-[45%] left-1/2 -translate-x-1/2 -translate-y-1/2 w-[85%] shadow-xl z-20 animate-bounce">
                    <div className="flex justify-between border-b border-zinc-700 pb-1 mb-1 font-mono font-bold text-[8px] text-zinc-400 px-1">
                      <span>TEXTO SELECIONADO</span>
                      <span className="text-purple-400">CONTEXT MENU</span>
                    </div>
                    
                    <button
                      onClick={handleCaptureTrigger}
                      className="w-full text-left font-black bg-purple-600 hover:bg-purple-700 text-white rounded px-2 py-1.5 flex items-center justify-between cursor-pointer transition-all active:scale-95"
                    >
                      <span className="flex items-center gap-1">
                        🚀 Enviar para Vocabular
                      </span>
                      <span className="bg-white/20 font-bold text-[8px] px-1 py-0.2 rounded uppercase">
                        Silencioso
                      </span>
                    </button>
                    
                    <div className="grid grid-cols-3 gap-0.5 text-center mt-1 text-[8px] text-zinc-400 text-xxs font-medium">
                      <div className="hover:bg-zinc-800 p-0.5 rounded cursor-not-allowed">Copiar</div>
                      <div className="hover:bg-zinc-800 p-0.5 rounded cursor-not-allowed">Pesquisar</div>
                      <div className="hover:bg-zinc-800 p-0.5 rounded cursor-not-allowed">Traduzir</div>
                    </div>
                  </div>
                )}

                {/* Bottom interactive guide */}
                <div className="text-center font-mono text-[9px] text-zinc-400 select-none pb-1 font-bold">
                  {!showNativeMenu 
                    ? "Sublinhe ou digite para simular" 
                    : "Toque em Enviar para Vocabular"
                  }
                </div>
              </div>

              {/* Phone home bottom line */}
              <div className="w-full flex justify-center py-1.5 border-t border-zinc-200 dark:border-zinc-800 bg-zinc-100 dark:bg-zinc-950">
                <span className="w-20 h-1 bg-zinc-400 rounded-full"></span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
