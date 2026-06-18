import express from "express";
import path from "path";
import fs from "fs";
import dotenv from "dotenv";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";

dotenv.config();

const DB_FILE = path.join(process.cwd(), "sentences-db.json");
const PORT = 3000;

// Initialize express app
const app = express();
app.use(express.json());

// Lazy-loaded Gemini client
let aiClient: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI | null {
  if (!aiClient) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === "MY_GEMINI_API_KEY" || apiKey.trim() === "") {
      console.log("No valid GEMINI_API_KEY environment variable found. Falling back to local linguistic compiler simulator.");
      return null;
    }
    aiClient = new GoogleGenAI({
      apiKey: apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });
  }
  return aiClient;
}

// Prefilled high-quality baseline linguistic starter sentences
const STARTER_SENTENCES = [
  {
    id: "starter_ja_01",
    texto_original: "日本語の勉強はとても面白いです。",
    idioma_detectado: "Japonês",
    texto_com_furigana: "<ruby>日本語<rt>にほんご</rt></ruby>の<ruby>勉強<rt>べんきょう</rt></ruby>はとても<ruby>面白<rt>おもしろ</rt></ruby>いです。",
    nivel_complexidade: "Iniciante",
    traducao_contextual: "Estudar japonês é muito interessante.",
    blocos_traducao: [
      { bloco: "<ruby>日本語<rt>にほんご</rt></ruby>の", traducao: "de japonês / língua japonesa" },
      { bloco: "<ruby>勉強<rt>べんきょう</rt></ruby>は", traducao: "o estudo / estudar" },
      { bloco: "とても", traducao: "muito" },
      { bloco: "<ruby>面白<rt>おもしろ</rt></ruby>いです", traducao: "é interessante / divertido" }
    ],
    explicacao_gramatical: "Uso da partícula 'の' (no) indicando pertencimento/associação e a partícula 'は' (wa) como marcador de tópico focado do qual se fala. Predicativo do sujeito é formulado com o adjetivo do tipo-i '面白い' (omoshiroi) acrescido do verbo de ligação formal 'です' (desu).",
    exemplos_reforco: [
      { frase: "<ruby>英語<rt>えいご</rt></ruby>の<ruby>勉強<rt>べんきょう</rt></ruby>はとても<ruby>面白<rt>おもしろ</rt></ruby>いです。", traducao: "Estudar inglês é muito interessante." },
      { frase: "<ruby>今日<rt>きょう</rt></ruby>はとても<ruby>暑<rt>あつ</rt></ruby>いです。", traducao: "Hoje está muito quente." },
      { frase: "<ruby>日本語<rt>にほんご</rt></ruby>はとても<ruby>難<rt>むずか</rt></ruby>しいです。", traducao: "Japonês é muito difícil." },
      { frase: "この<ruby>本<rt>ほん</rt></ruby>はとても<ruby>面白<rt>おもしろ</rt></ruby>いです。", traducao: "Este livro é muito interessante." },
      { frase: "<ruby>日本<rt>にほん</rt></ruby>の<ruby>食べ物<rt>たべもの</rt></ruby>はとても<ruby>美味<rt>おい</rt></ruby>しいです。", traducao: "A comida japonesa é muito gostosa." },
      { frase: "<ruby>宿題<rt>しゅくだい</rt></ruby>はとても<ruby>簡単<rt>かんたん</rt></ruby>です。", traducao: "A lição de casa é muito simples." }
    ],
    criado_em: new Date("2026-06-18T05:00:00Z").toISOString()
  },
  {
    id: "starter_en_01",
    texto_original: "I am looking forward to hearing from you soon.",
    idioma_detectado: "Inglês",
    texto_com_furigana: "I am looking forward to hearing from you soon.",
    nivel_complexidade: "Intermediário",
    traducao_contextual: "Estou ansioso para receber notícias suas em breve.",
    blocos_traducao: [
      { bloco: "I am looking forward to", traducao: "Estou ansioso para / Aguardo ansiosamente" },
      { bloco: "hearing from you", traducao: "ouvir de você / receber notícias suas" },
      { bloco: "soon", traducao: "em breve / logo" }
    ],
    explicacao_gramatical: "Nesta locução verbal idiomática 'look forward to', a palavra 'to' atua estritamente como preposição (e não como parte de um infinitivo comum). Consequentemente, qualquer verbo substantivado subsequente deve obrigatoriamente estar estruturado nominalmente no gerúndio (-ing), resultando em 'hearing' em vez de 'hear'.",
    exemplos_reforco: [
      { frase: "I'm looking forward to meeting you tomorrow.", traducao: "Estou ansioso para encontrar você amanhã." },
      { frase: "She is looking forward to the summer vacation.", traducao: "Ela está ansiosa pelas férias de verão." },
      { frase: "We look forward to working with your company.", traducao: "Aguardamos ansiosamente trabalhar com a sua empresa." },
      { frase: "Are you looking forward to the concert?", traducao: "Você está ansioso para o show?" },
      { frase: "I look forward to visits from my grandchildren.", traducao: "Estou ansioso pelas visitas dos meus netos." },
      { frase: "They are looking forward to starting the new project.", traducao: "Eles estão ansiosos para iniciar o novo projeto." }
    ],
    criado_em: new Date("2026-06-18T05:10:00Z").toISOString()
  },
  {
    id: "starter_fr_01",
    texto_original: "Il faut que nous fassions attention aux détails.",
    idioma_detectado: "Francês",
    texto_com_furigana: "Il faut que nous fassions attention aux détails.",
    nivel_complexidade: "Avançado",
    traducao_contextual: "É necessário que prestemos atenção aos detalhes.",
    blocos_traducao: [
      { bloco: "Il faut que", traducao: "É preciso que / É necessário que" },
      { bloco: "nous fassions", traducao: "nós façamos (verbo faire)" },
      { bloco: "attention aux détails", traducao: "atenção aos detalhes" }
    ],
    explicacao_gramatical: "A estrutura de obrigatoriedade impessoal francesa 'Il faut que' exige obrigatoriamente o emprego do modo verbal Subjuntivo presente na oração dependente. O verbo irregular 'faire' (fazer/prestar) conjuga-se no subjuntivo com o radical singular fass-, vindo a assumir a forma 'fassions' para a primeira pessoa do plural.",
    exemplos_reforco: [
      { frase: "Il faut que tu fasses tes devoirs ce soir.", traducao: "É preciso que você faça suas tarefas esta noite." },
      { frase: "Il faut que nous soyons prêts pour la réunion.", traducao: "É necessário que estejamos prontos para a reunião." },
      { frase: "Il faut qu'elle sache la vérité.", traducao: "É preciso que ela saiba a verdade." },
      { frase: "Il faut que vous preniez ce médicament.", traducao: "É necessário que você tome este remédio." },
      { frase: "Il faut que je parte immédiatement.", traducao: "É preciso que eu parta imediatamente." },
      { frase: "Il faut que nous fassions du sport.", traducao: "É preciso que façamos exercícios físico." }
    ],
    criado_em: new Date("2026-06-18T05:20:00Z").toISOString()
  }
];

// Helper to read database
function readDB() {
  try {
    if (!fs.existsSync(DB_FILE)) {
      fs.writeFileSync(DB_FILE, JSON.stringify(STARTER_SENTENCES, null, 2), "utf8");
      return STARTER_SENTENCES;
    }
    const data = fs.readFileSync(DB_FILE, "utf8");
    return JSON.parse(data);
  } catch (err) {
    console.error("Error reading database file, returning starters:", err);
    return STARTER_SENTENCES;
  }
}

// Helper to write database
function writeDB(data: any) {
  try {
    fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), "utf8");
  } catch (err) {
    console.error("Error writing to database:", err);
  }
}

// Simulated background tasks queue to mimic OS context menu capture
// Stores: { taskId: string, texto_original: string, status: 'processing' | 'completed' | 'failed', resultId?: string, error?: string }
interface HeadlessTask {
  id: string;
  texto_original: string;
  status: 'processing' | 'completed' | 'failed';
  resultId?: string;
  error?: string;
}
let headlessTasksQueue: HeadlessTask[] = [];
let activeModel = "gemini-3.5-flash";

// API: Get current active model settings
app.get("/api/settings/model", (req, res) => {
  res.json({ activeModel });
});

// API: Set active model
app.post("/api/settings/model", (req, res) => {
  // Always restrict or fallback to standard recommended model
  activeModel = "gemini-3.5-flash";
  res.json({ success: true, activeModel });
});

// API: Get sentences
app.get("/api/sentences", (req, res) => {
  const data = readDB();
  res.json(data);
});

// API: Delete sentence
app.delete("/api/sentences/:id", (req, res) => {
  const { id } = req.params;
  let data = readDB();
  data = data.filter((s: any) => s.id !== id);
  writeDB(data);
  res.json({ success: true, message: "Sentence removed from vault successfully." });
});

// API: Check status of background headlesstasks
app.get("/api/headless-tasks", (req, res) => {
  res.json(headlessTasksQueue);
});

// API: Clear completed/failed headless task simulations from queue
app.post("/api/headless-tasks/clear", (req, res) => {
  headlessTasksQueue = headlessTasksQueue.filter(t => t.status === 'processing');
  res.json({ success: true, queue: headlessTasksQueue });
});

// API: Trigger fast silent background capture (Simulates native Headless context menu action)
app.post("/api/sentences/capture-async", (req, res) => {
  const { text } = req.body;
  if (!text || text.trim() === "") {
    return res.status(400).json({ error: "O texto selecionado não pode estar vazio." });
  }

  const taskId = "task_" + Math.random().toString(36).substring(2, 9);
  const newTask: HeadlessTask = {
    id: taskId,
    texto_original: text,
    status: "processing"
  };

   headlessTasksQueue.push(newTask);

  // Return fast status (does NOT block the user interface, fires immediately)
  res.json({
    success: true,
    message: "Processamento ultra-rápido iniciado silenciosamente em segundo plano.",
    taskId
  });

  // Execute processing asynchronously in background
  processSentenceLinguisticModel(text)
    .then((result) => {
      const dbData = readDB();
      const sentenceId = "sent_" + Math.random().toString(36).substring(2, 11);
      const newSentence = {
        ...result,
        id: sentenceId,
        texto_original: text,
        criado_em: new Date().toISOString()
      };
      dbData.push(newSentence);
      writeDB(dbData);

      // Mark task as complete
      const taskIndex = headlessTasksQueue.findIndex(t => t.id === taskId);
      if (taskIndex !== -1) {
        headlessTasksQueue[taskIndex].status = "completed";
        headlessTasksQueue[taskIndex].resultId = sentenceId;
      }
    })
    .catch((err) => {
      console.error(`Headless task error processing: ${text}`, err);
      const taskIndex = headlessTasksQueue.findIndex(t => t.id === taskId);
      if (taskIndex !== -1) {
        headlessTasksQueue[taskIndex].status = "failed";
        headlessTasksQueue[taskIndex].error = err instanceof Error ? err.message : "Erro desconhecido";
      }
    });
});

// CORE LINGUISTIC MODEL PROCESSOR (Gemini or Simulated fallback)
async function processSentenceLinguisticModel(text: string) {
  const gemini = getGeminiClient();

  if (!gemini) {
    // Highly intelligent simulated fallback to support offline testing
    return simulateLinguisticOutput(text);
  }

  try {
    const prompt = `Analise a seguinte frase no seu idioma original de escrita e decole como um especialista mestre de lingüística poliglota.
Você DEVE detectar e identificar automaticamente qual o idioma da frase (Japonês, Inglês, Francês, Espanhol, Italiano, Alemão, Coreano, Mandarim, Árabe ou qualquer outro idioma do mundo) e retornar o nome real legível deste idioma no campo 'idioma_detectado' (ex: "Espanhol", "Coreano", "Alemão", "Italiano", "Mandarim", etc.).

Frase para análise: "${text}"

Regras de ouro estritas:
1. Se o idioma detectado for Japonês (ou contiver Kanjis relevantes), você deve obrigatoriamente envolver todos os caracteres Kanjis com as tags HTML <ruby> e <rt> para adicionar o Furigana correspondente por cima, permitindo a leitura legível.
2. Se for qualquer outro idioma (Inglês, Francês, Espanhol, Italiano, Alemão, etc.), retorne o texto original limpo (sem tags ruby), fazendo pequenos ajustes de pontuação/grafia se absolutamente necessário.
3. Forneça uma explicação gramatical de alta fidelidade e esclarecedora focada em padrões emblemáticos da frase original no idioma correspondente.
4. O campo 'exemplos_reforco' deve conter exatamente 6 frases curtas alternativas de reforço no mesmo idioma detectado para fixação de vocabulário ou sintaxe, cada uma com sua respectiva tradução para o português brasileiro.

Formate estritamente o seu retorno como um objeto JSON válido correspondente ao schema. Não configure blocos explicativos externos em Markdown. Garanta que o 'nivel_complexidade' seja obrigatoriamente um de: 'Iniciante', 'Intermediário', 'Avançado'.`;

    const response = await gemini.models.generateContent({
      model: activeModel,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            idioma_detectado: {
              type: Type.STRING,
              description: "Nome de exibição do idioma detectado em português (Ex: Japonês, Inglês, Francês, Espanhol, Alemão, Coreano, Italiano, Turco, etc.)"
            },
            texto_com_furigana: {
              type: Type.STRING,
              description: "O texto adaptado para leitura. Se for Japonês, Kanjis circundados com as tags <ruby> e Furigana no <rt>. Para outros idiomas, o texto original correspondente corrigido se necessário."
            },
            nivel_complexidade: {
              type: Type.STRING,
              enum: ["Iniciante", "Intermediário", "Avançado"],
              description: "Nível de dificuldade linguística da frase."
            },
            traducao_contextual: {
              type: Type.STRING,
              description: "Traducação contextualizada de alta fidelidade para o português do Brasil."
            },
            blocos_traducao: {
              type: Type.ARRAY,
              description: "Lista de 2 a 5 blocos linguísticos do idioma original segmentados com suas respectivas traduções.",
              items: {
                type: Type.OBJECT,
                properties: {
                  bloco: {
                    type: Type.STRING,
                    description: "Trecho ou palavra lógica original do idioma estrangeiro analisado"
                  },
                  traducao: {
                    type: Type.STRING,
                    description: "Significado em português deste trecho específico"
                  }
                },
                required: ["bloco", "traducao"]
              }
            },
            explicacao_gramatical: {
              type: Type.STRING,
              description: "Análise pedagógica resumida da sintaxe, tempo verbal ou construções importantes na frase para fixação do estudante."
            },
            exemplos_reforco: {
              type: Type.ARRAY,
              description: "Exatamente 6 frases curtas e diretas de fixação similar no mesmo idioma detectado.",
              items: {
                type: Type.OBJECT,
                properties: {
                  frase: {
                    type: Type.STRING,
                    description: "A frase alternativa de apoio no mesmo idioma estrangeiro."
                  },
                  traducao: {
                    type: Type.STRING,
                    description: "Tradução literal/contextual desta frase complementar para o português."
                  }
                },
                required: ["frase", "traducao"]
              }
            }
          },
          required: [
            "idioma_detectado",
            "texto_com_furigana",
            "nivel_complexidade",
            "traducao_contextual",
            "blocos_traducao",
            "explicacao_gramatical",
            "exemplos_reforco"
          ]
        }
      }
    });

    const bodyText = response.text;
    if (!bodyText) {
      throw new Error("Linguistic AI model returned empty output.");
    }

    return JSON.parse(bodyText.trim());
  } catch (error) {
    console.error("Gemini direct API call failed, deploying smart local sandbox logic...", error);
    return simulateLinguisticOutput(text);
  }
}

// HELPER: Dynamic and precise local language detection (Used when API is offline / simulation fallback)
function detectLanguageLocal(text: string): string {
  const clean = text.trim();
  const lower = clean.toLowerCase();

  // 1. Cyrillic (Russian, etc.)
  if (/[\u0400-\u04FF]/.test(clean)) {
    return "Russo";
  }

  // 2. Arabic
  if (/[\u0600-\u06FF]/.test(clean)) {
    return "Árabe";
  }

  // 3. Korean
  if (/[\uAC00-\uD7AF\u1100-\u11FF\u3130-\u318F]/.test(clean)) {
    return "Coreano";
  }

  // 4. Japanese vs Chinese (Mandarim)
  const hasCJK = /[\u4E00-\u9FFF]/.test(clean);
  const hasKana = /[\u3040-\u309F\u30A0-\u30FF]/.test(clean);
  if (hasKana || (hasCJK && (lower.includes("です") || lower.includes("する") || lower.includes("ます")))) {
    return "Japonês";
  } else if (hasCJK) {
    return "Mandarim";
  }

  // 5. Greek
  if (/[\u0370-\u03FF]/.test(clean)) {
    return "Grego";
  }

  // 6. Hebrew
  if (/[\u0590-\u05FF]/.test(clean)) {
    return "Hebraico";
  }

  // 7. Hindi
  if (/[\u0900-\u097F]/.test(clean)) {
    return "Hindi";
  }

  // 8. Thai
  if (/[\u0e00-\u0e7f]/.test(clean)) {
    return "Tailandês";
  }

  // 9. Now we check Latin script languages (English, French, Spanish, Italian, German, Portuguese)
  const words = lower.match(/[a-zà-úâ-ûçëöäüßéèê]+/g) || [];
  
  const portugueseWords = new Set(["o", "a", "os", "as", "com", "para", "em", "fazer", "gosto", "estou", "muito", "obrigado", "seu", "sua", "você", "como", "mais", "está", "um", "uma", "frase", "dia", "tudo"]);
  const englishWords = new Set(["the", "with", "and", "that", "this", "have", "you", "for", "are", "about", "your", "they", "there", "what", "good", "morning", "thank", "is", "study", "look", "forward"]);
  const spanishWords = new Set(["el", "la", "los", "las", "con", "para", "pero", "por", "como", "este", "esta", "todo", "todos", "muy", "quiero", "tengo", "hacer", "gracias", "hola"]);
  const frenchWords = new Set(["le", "la", "les", "un", "une", "avec", "pour", "est", "suis", "avais", "être", "parler", "français", "bonne", "merci", "vous", "nous", "fait", "faut"]);
  const italianWords = new Set(["il", "la", "i", "gli", "le", "con", "per", "ma", "come", "questo", "questa", "tutto", "tutti", "molto", "voglio", "fare", "essere", "ciao", "grazie", "buongiorno", "sono"]);
  const germanWords = new Set(["der", "die", "das", "ein", "eine", "mit", "für", "aber", "wie", "dieser", "diese", "alles", "sehr", "ich", "bin", "habe", "machen", "und", "hallo", "danke", "ist"]);

  let pt = 0, en = 0, es = 0, fr = 0, it = 0, de = 0;
  for (const w of words) {
    if (portugueseWords.has(w)) pt++;
    if (englishWords.has(w)) en++;
    if (spanishWords.has(w)) es++;
    if (frenchWords.has(w)) fr++;
    if (italianWords.has(w)) it++;
    if (germanWords.has(w)) de++;
  }

  const scores = [
    { lang: "Português", score: pt },
    { lang: "Inglês", score: en },
    { lang: "Espanhol", score: es },
    { lang: "Francês", score: fr },
    { lang: "Italiano", score: it },
    { lang: "Alemão", score: de }
  ];

  scores.sort((a, b) => b.score - a.score);
  
  if (scores[0].score > 0) {
    return scores[0].lang;
  }

  // Fallbacks by character patterns
  if (clean.includes("¿") || clean.includes("¡") || lower.includes("ñ")) return "Espanhol";
  if (lower.includes("ç") || lower.includes("ã") || lower.includes("õ")) return "Português";
  if (lower.includes("ß") || lower.includes("ä") || lower.includes("ö") || lower.includes("ü")) return "Alemão";
  if (lower.includes("é") || lower.includes("à") || lower.includes("ù") || lower.includes("ê") || lower.includes("û")) {
    return "Francês";
  }

  return "Inglês"; 
}

// SMART LOCAL SIMULATED COGNITIVE BRAIN (Runs when API Key is absent/expires)
function simulateLinguisticOutput(text: string) {
  const clean = text.trim();
  const lang = detectLanguageLocal(clean);

  if (lang === "Japonês") {
    return {
      idioma_detectado: "Japonês",
      texto_com_furigana: `<ruby>日本語<rt>にほんご</rt></ruby> de 「${clean}」`,
      nivel_complexidade: "Intermediário",
      traducao_contextual: `Estou estudando a frase "${clean}" em japonês.`,
      blocos_traducao: [
        { bloco: "<ruby>日本語<rt>にほんご</rt></ruby> de", traducao: "em japonês" },
        { bloco: `「${clean}」o`, traducao: `a frase "${clean}" [objeto]` },
        { bloco: "<ruby>勉強<rt>べんきょう</rt></ruby>します", traducao: "estudo / vou estudar" }
      ],
      explicacao_gramatical: "Simulação de IA: Indica o meio linguístico através do marcador de ação 'de' e o objeto de estudo em japonês.",
      exemplos_reforco: [
        { frase: "<ruby>英語<rt>えいご</rt></ruby>で<ruby>話<rt>はな</rt></ruby>します。", traducao: "Falo em inglês." },
        { frase: "<ruby>日本語<rt>にほんご</rt></ruby> de <ruby>勉強<rt>べんきょう</rt></ruby>します。", traducao: "Estudo com japonês." },
        { frase: "<ruby>フランス語<rt>ふらんすご</rt></ruby>を<ruby>勉強<rt>べんきょう</rt></ruby>します。", traducao: "Estudo francês." },
        { frase: "これを<ruby>使<rt>つか</rt></ruby>います。", traducao: "Uso isto." },
        { frase: "お<ruby>寿司<rt>すし</rt></ruby>を<ruby>食<rt>た</rt></ruby>べます。", traducao: "Como sushi." },
        { frase: "<ruby>明日<rt>あした</rt></ruby><ruby>勉強<rt>べんきょう</rt></ruby>します。", traducao: "Estudarei amanhã." }
      ]
    };
  } else if (lang === "Espanhol") {
    return {
      idioma_detectado: "Espanhol",
      texto_com_furigana: clean,
      nivel_complexidade: clean.length > 25 ? "Intermediário" : "Iniciante",
      traducao_contextual: `Análise: "${clean}".`,
      blocos_traducao: [
        { bloco: clean.split(" ").slice(0, 2).join(" "), traducao: "Expressão verbal e sujeito" },
        { bloco: clean.split(" ").slice(2).join(" ") || "...", traducao: "Complemento e adjetivos de fixação" }
      ],
      explicacao_gramatical: "Simulação de IA: Uso de pronome, sintaxe ativa e correspondência de gênero/plurais comuns na gramática do espanhol.",
      exemplos_reforco: [
        { frase: "Me gusta estudiar idiomas todos los días.", traducao: "Gosto de estudar idiomas todos os dias." },
        { frase: "Este cofre es muy útil para aprender rápido.", traducao: "Este cofre é muito útil para aprender rápido." },
        { frase: "Hablo español con mis amigos de Madrid.", traducao: "Falo espanhol com meus amigos de Madri." },
        { frase: "El aprendizaje activo mejora la memoria.", traducao: "O aprendizado ativo melhora a memória." },
        { frase: "Quiero viajar pronto a Barcelona.", traducao: "Quero viajar em breve para Barcelona." },
        { frase: "Muchas gracias por tu ajuda excelente.", traducao: "Muito obrigado por sua excelente ajuda." }
      ]
    };
  } else if (lang === "Italiano") {
    return {
      idioma_detectado: "Italiano",
      texto_com_furigana: clean,
      nivel_complexidade: clean.length > 25 ? "Intermediário" : "Iniciante",
      traducao_contextual: `Análise: "${clean}".`,
      blocos_traducao: [
        { bloco: clean.split(" ").slice(0, 2).join(" "), traducao: "Início lógico da frase em italiano" },
        { bloco: clean.split(" ").slice(2).join(" ") || "...", traducao: "Predicado e conjunções linguísticas" }
      ],
      explicacao_gramatical: "Simulação de IA: Uso clássico de artigos determinados especiais italianos (il, la, i, gli, le) e pronúncia de consoantes duplas.",
      exemplos_reforco: [
        { frase: "Mi piace molto studiare l'italiano con te.", traducao: "Gosto muito de estudar italiano com você." },
        { frase: "La vita è bella quando impari nuove cose.", traducao: "A vida é bela quando você aprende coisas novas." },
        { frase: "Parliamo italiano insieme stasera?", traducao: "Falamos italiano juntos esta noite?" },
        { frase: "Questo cassetto è pieno di frasi utili.", traducao: "Esta gaveta está cheia de frases úteis." },
        { frase: "Grazie mille per questo fantastico aiuto.", traducao: "Muito obrigado por este fantástico apoio." },
        { frase: "Voglio ordinare una pizza deliziosa.", traducao: "Quero pedir uma pizza deliciosa." }
      ]
    };
  } else if (lang === "Alemão") {
    return {
      idioma_detectado: "Alemão",
      texto_com_furigana: clean,
      nivel_complexidade: clean.length > 25 ? "Avançado" : "Iniciante",
      traducao_contextual: `Análise: "${clean}".`,
      blocos_traducao: [
        { bloco: clean.split(" ").slice(0, 2).join(" "), traducao: "Termo nominal/sujeito em alemão" },
        { bloco: clean.split(" ").slice(2).join(" ") || "...", traducao: "Verbo conjugado e complementos diretos/indiretos" }
      ],
      explicacao_gramatical: "Simulação de IA: O alemão posiciona o verbo conjugado estritamente na segunda posição da oração principal (V2 rule) e declina seus casos (nominativo, acusativo, dativo).",
      exemplos_reforco: [
        { frase: "Ich spreche ein bisschen Deutsch.", traducao: "Eu falo um pouco de alemão." },
        { frase: "Das Lernen macht heute wirklich Spaß.", traducao: "O aprendizado hoje realmente traz diversão." },
        { frase: "Wie geht es dir heute mein Freund?", traducao: "Como vai você hoje meu amigo?" },
        { frase: "Ich lerne Fremdsprachen sehr schnell.", traducao: "Eu aprendo línguas estrangeiras muito rápido." },
        { frase: "Wir üben jeden Tag im LingoVault.", traducao: "Nós praticamos todos os dias no LingoVault." },
        { frase: "Vielen Dank für deine geduldige Hilfe.", traducao: "Muito obrigado por sua ajuda paciente." }
      ]
    };
  } else if (lang === "Francês") {
    return {
      idioma_detectado: "Francês",
      texto_com_furigana: clean,
      nivel_complexidade: clean.length > 25 ? "Intermediário" : "Iniciante",
      traducao_contextual: `Análise: "${clean}".`,
      blocos_traducao: [
        { bloco: clean.split(" ").slice(0, 2).join(" "), traducao: "Primeiros termos em francês" },
        { bloco: clean.split(" ").slice(2).join(" ") || "...", traducao: "Verbos e qualificadores franceses correspondentes" }
      ],
      explicacao_gramatical: "Simulação de IA: Concordância de gênero gramatical e uso de pronomes tónicos/partitivos típicos da língua francesa.",
      exemplos_reforco: [
        { frase: "C'est une excellente journée pour apprendre.", traducao: "É um excelente dia para aprender." },
        { frase: "Je veux parler français couramment.", traducao: "Quero falar francês fluentemente." },
        { frase: "Elle aime cette structure grammaticale.", traducao: "Ela gosta desta estrutura gramatical." },
        { frase: "Nous arrivons bientôt à Paris.", traducao: "Nós chegamos em breve em Paris." },
        { frase: "Tu as compris le sens principal.", traducao: "Você entendeu o significado principal." },
        { frase: "Merci beaucoup pour l'aide précieuse.", traducao: "Muito obrigado pela ajuda preciosa." }
      ]
    };
  } else if (lang === "Português") {
    return {
      idioma_detectado: "Português",
      texto_com_furigana: clean,
      nivel_complexidade: clean.length > 25 ? "Intermediário" : "Iniciante",
      traducao_contextual: `Análise da língua nativa: "${clean}".`,
      blocos_traducao: [
        { bloco: clean.split(" ").slice(0, 2).join(" "), traducao: "Início estrutural" },
        { bloco: clean.split(" ").slice(2).join(" ") || "...", traducao: "Complemento de sintaxe analisada" }
      ],
      explicacao_gramatical: "Simulação de IA: Identificação e regras da gramática normativa padrão do português brasileiro.",
      exemplos_reforco: [
        { frase: "Estudar línguas diferentes é fantástico.", traducao: "Estudar línguas diferentes é fantástico." },
        { frase: "O cofre permite salvar as frases mais marcantes.", traducao: "O cofre permite salvar as frases mais marcantes." },
        { frase: "Nós praticamos ativamente no modo arcade.", traducao: "Nós praticamos ativamente no modo arcade." },
        { frase: "A gramática nos ajuda a nos expressar melhor.", traducao: "A gramática nos ajuda a nos expressar melhor." },
        { frase: "Qual idioma você deseja aprender hoje?", traducao: "Qual idioma você deseja aprender hoje?" },
        { frase: "Muito obrigado por apoiar meu aprendizado.", traducao: "Muito obrigado por apoiar meu aprendizado." }
      ]
    };
  } else if (lang === "Coreano") {
    return {
      idioma_detectado: "Coreano",
      texto_com_furigana: clean,
      nivel_complexidade: "Intermediário",
      traducao_contextual: `Estudo da frase coreana: "${clean}".`,
      blocos_traducao: [
        { bloco: clean.slice(0, Math.floor(clean.length / 2)) || clean, traducao: "Sintagma inicial" },
        { bloco: clean.slice(Math.floor(clean.length / 2)) || "...", traducao: "Predicado verbal e terminação de polidez" }
      ],
      explicacao_gramatical: "Simulação de IA: Emprego e identificação de partículas de caso coreanas (은/는/이/가) e conjugação polida informal.",
      exemplos_reforco: [
        { frase: "한국어를 공부해요.", traducao: "Estudo coreano." },
        { frase: "안녕하세요, 친구!", traducao: "Olá, amigo!" },
        { frase: "이것은 정말 맛있어요.", traducao: "Isto é realmente gostoso." },
        { frase: "감사합니다!", traducao: "Muito obrigado!" },
        { frase: "저는 매일 연습해요.", traducao: "Eu pratico todos os dias." },
        { frase: "언어를 배우는 것은 재미있어요.", traducao: "Aprender idiomas é divertido." }
      ]
    };
  } else if (lang === "Mandarim") {
    return {
      idioma_detectado: "Mandarim",
      texto_com_furigana: clean,
      nivel_complexidade: "Intermediário",
      traducao_contextual: `Estudo de Mandarim: "${clean}".`,
      blocos_traducao: [
        { bloco: clean.slice(0, Math.floor(clean.length / 2)) || clean, traducao: "Sujeito e núcleo verbal" },
        { bloco: clean.slice(Math.floor(clean.length / 2)) || "...", traducao: "Complemento locativo ou pronominal" }
      ],
      explicacao_gramatical: "Simulação de IA: Estrutura sintática geral e padrões gramaticais de tons básicos e termos ideofonográficos em mandarim.",
      exemplos_reforco: [
        { frase: "我学习汉语。", traducao: "Eu estudo chinês." },
        { frase: "你好，我的朋友！", traducao: "Olá, meu amigo!" },
        { frase: "这个非常好用。", traducao: "Isto é muito bom de usar." },
        { frase: "谢谢你的帮助。", traducao: "Obrigado pela sua ajuda." },
        { frase: "每天练习很重要。", traducao: "Praticar todos os dias é muito importante." },
        { frase: "我想去中国旅游。", traducao: "Eu quero viajar para a China." }
      ]
    };
  } else if (lang === "Russo") {
    return {
      idioma_detectado: "Russo",
      texto_com_furigana: clean,
      nivel_complexidade: "Intermediário",
      traducao_contextual: `Estudo de Russo: "${clean}".`,
      blocos_traducao: [
        { bloco: clean.split(" ").slice(0, 2).join(" "), traducao: "Início estrutural em alfabeto cirílico" },
        { bloco: clean.split(" ").slice(2).join(" ") || "...", traducao: "Predicado e desinências de caso" }
      ],
      explicacao_gramatical: "Simulação de IA: Uso de declinações de nomes, pronomes e adjetivos nos casos russos e verbos de movimento.",
      exemplos_reforco: [
        { frase: "Я изучаю русский язык.", traducao: "Eu estudo a língua russa." },
        { frase: "Привет, мой друг!", traducao: "Olá, meu amigo!" },
        { frase: "Это очень интересный проект.", traducao: "Este é um projeto muito interessante." },
        { frase: "Большое спасибо за помощь.", traducao: "Muito obrigado pela ajuda." },
        { frase: "Мы занимаемся каждый день.", traducao: "Nós estudamos/praticamos todos os dias." },
        { frase: "Я хочу говорить свободно.", traducao: "Eu quero falar fluentemente." }
      ]
    };
  } else if (lang === "Árabe") {
    return {
      idioma_detectado: "Árabe",
      texto_com_furigana: clean,
      nivel_complexidade: "Avançado",
      traducao_contextual: `Estudo de Árabe: "${clean}".`,
      blocos_traducao: [
        { bloco: clean.split(" ").slice(0, 2).join(" "), traducao: "Segmento inicial da direita para a esquerda" },
        { bloco: clean.split(" ").slice(2).join(" ") || "...", traducao: "Sufixo pronominal e complemento" }
      ],
      explicacao_gramatical: "Simulação de IA: Morfologia semítica baseada em raízes triconsonantais (raiz r-g-m) e concordância de gênero nos termos.",
      exemplos_reforco: [
        { frase: "أنا أدرس اللغة العربية.", traducao: "Eu estudo a língua árabe." },
        { frase: "مرحباً يا صديقي!", traducao: "Olá, meu amigo!" },
        { frase: "هذا مفيد جداً.", traducao: "Isto é muito útil." },
        { frase: "شكراً جزيلاً لك.", traducao: "Muito obrigado a você." },
        { frase: "نتعلم كل يوم هنا.", traducao: "Nós aprendemos todos os dias aqui." },
        { frase: "أريد السفر قريباً.", traducao: "Quero viajar em breve." }
      ]
    };
  } else {
    return {
      idioma_detectado: lang,
      texto_com_furigana: clean,
      nivel_complexidade: clean.length > 25 ? "Intermediário" : "Iniciante",
      traducao_contextual: `Estudo: "${clean}".`,
      blocos_traducao: [
        { bloco: clean.split(" ").slice(0, 2).join(" "), traducao: "Primeiros termos da frase original" },
        { bloco: clean.split(" ").slice(2).join(" ") || "...", traducao: "Complemento lógico da oração" }
      ],
      explicacao_gramatical: `Simulação de IA: Estrutura gramatical identificada no idioma ${lang}. Padrões de sintaxe correta e vocabulário relevante.`,
      exemplos_reforco: [
        { frase: "Learning vocabulary is the key to speech.", traducao: "Aprender vocabulário é a chave para a fala." },
        { frase: "She captures new phrases every afternoon.", traducao: "Ela captura novas frases toda tarde." },
        { frase: "We practice retention every day here.", traducao: "Nós praticamos retenção todo dia aqui." },
        { frase: "This game is highly gamified and active.", traducao: "Este jogo é altamente gamificado e ativo." },
        { frase: "They found a peaceful way to study.", traducao: "Eles encontraram um jeito pacífico de estudar." },
        { frase: "Can we review the details right now?", traducao: "Podemos revisar os detalhes agora mesmo?" }
      ]
    };
  }
}

// Set up Vite development server middleware
async function startServer() {
  // Serve API Routes FIRST
  // (Mounted before Vite so Express handles these calls directly)

  // Vite middleware setup
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://0.0.0.0:${PORT} in ${process.env.NODE_ENV || "development"} mode.`);
  });
}

startServer();
