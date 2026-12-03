import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import dotenv from "dotenv";
import { GoogleGenAI, Type } from "@google/genai";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: "25mb" }));

function getGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("Clé API Gemini manquante dans la configuration serveur.");
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

function stripDataUrlPrefix(base64OrDataUrl: string): { data: string; mimeType?: string } {
  const match = base64OrDataUrl.match(/^data:([^;]+);base64,(.+)$/);
  if (match) {
    return { mimeType: match[1], data: match[2] };
  }
  return { data: base64OrDataUrl };
}

app.post("/api/ai/ocr", async (req, res) => {
  try {
    const { imageBase64, mimeType = "image/jpeg", existingText, mode = "extract" } = req.body ?? {};
    const ai = getGeminiClient();

    if (imageBase64) {
      const stripped = stripDataUrlPrefix(imageBase64);
      const effectiveMime = stripped.mimeType || mimeType;
      const response = await ai.models.generateContent({
        model: "gemini-4-hydrogen",
        contents: {
          parts: [
            {
              inlineData: {
                mimeType: effectiveMime,
                data: stripped.data,
              },
            },
            {
              text: "Effectue une extraction OCR fidèle et complète de tout le texte visible dans ce document. Propose aussi un titre court en français et la catégorie la plus adaptée parmi: contrats, factures, identite.",
            },
          ],
        },
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              text: { type: Type.STRING, description: "Texte complet extrait du document, structuré en paragraphes." },
              language: { type: Type.STRING, description: "Langue détectée (ex: Français, Anglais)." },
              confidence: { type: Type.INTEGER, description: "Score de confiance OCR entre 75 et 99." },
              titleSuggestion: { type: Type.STRING, description: "Titre court et clair pour classer le document." },
              categorySuggestion: { type: Type.STRING, description: "Une valeur parmi: contrats, factures, identite." },
            },
            required: ["text", "language", "confidence", "titleSuggestion", "categorySuggestion"],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? "{}").trim());
      const extractedText = parsed.text || "";
      const wordCount = extractedText.trim() ? extractedText.trim().split(/\s+/).length : 0;
      return res.json({
        text: extractedText,
        language: parsed.language || "Français",
        confidence: parsed.confidence || 96,
        wordCount,
        titleSuggestion: parsed.titleSuggestion || "Document numérisé",
        categorySuggestion: ["contrats", "factures", "identite"].includes(parsed.categorySuggestion)
          ? parsed.categorySuggestion
          : "contrats",
      });
    }

    if (existingText) {
      let instruction = "Corrige les fautes de reconnaissance OCR et mets en forme proprement ce texte en conservant toutes les informations exactes :";
      if (mode === "summarize") {
        instruction = "Rédige un résumé structuré et concis en français des points clés de ce document :";
      } else if (mode === "translate_en") {
        instruction = "Traduis fidèlement ce document en anglais professionnel tout en gardant sa mise en forme :";
      }

      const response = await ai.models.generateContent({
        model: "gemini-4-hydrogen",
        contents: `${instruction}\n\n${existingText}`,
      });

      const out = (response.text ?? "").trim();
      const wordCount = out ? out.split(/\s+/).length : 0;
      return res.json({
        text: out,
        language: mode === "translate_en" ? "Anglais" : "Français",
        confidence: 99,
        wordCount,
      });
    }

    return res.status(400).json({ error: "Aucune image ou texte fourni pour l'analyse OCR." });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Erreur lors de l'extraction OCR.";
    console.error("OCR Error:", err);
    return res.status(500).json({ error: message });
  }
});

app.post("/api/ai/analyze-tool", async (req, res) => {
  try {
    const { tool, imageBase64, mimeType = "image/jpeg" } = req.body ?? {};
    if (!imageBase64) {
      return res.status(400).json({ error: "Image requise pour l'analyse IA." });
    }

    const ai = getGeminiClient();
    const stripped = stripDataUrlPrefix(imageBase64);
    const effectiveMime = stripped.mimeType || mimeType;

    let prompt = "";
    if (tool === "comptage") {
      prompt =
        "Compte précisément tous les objets distincts visibles sur cette image. Indique le nombre total dans le titre (ex: '14 éléments détectés'), une description concise en français, la liste détaillée par type d'objet dans details, et les coordonnées approximatives (x, y en pourcentage 0-100) de chaque objet détecté dans markers.";
    } else if (tool === "maths") {
      prompt =
        "Lis l'équation ou le problème mathématique sur cette image, résous-le étape par étape en français. Mets l'équation et le résultat final dans title (ex: '2x + 5 = 19  →  x = 7'), un résumé dans description, et chaque étape détaillée dans details. Laisse markers vide ou place 1 marqueur sur le résultat.";
    } else {
      prompt =
        "Analyse cette photographie de pièce ou d'objet pour estimer ses dimensions et sa surface habitable ou utile en mètres (m) et m². Mets l'estimation principale dans title (ex: '18,4 m² (4,6 m × 4,0 m)'), une explication dans description, les cotes estimées dans details, et quelques points de repère géométriques (x, y 0-100) dans markers.";
    }

    const response = await ai.models.generateContent({
      model: "gemini-4-hydrogen",
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: effectiveMime,
              data: stripped.data,
            },
          },
          { text: prompt },
        ],
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            badge: { type: Type.STRING },
            metric: { type: Type.STRING },
            title: { type: Type.STRING },
            description: { type: Type.STRING },
            details: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
            markers: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  x: { type: Type.NUMBER },
                  y: { type: Type.NUMBER },
                  label: { type: Type.STRING },
                },
                required: ["x", "y", "label"],
              },
            },
          },
          required: ["badge", "metric", "title", "description", "details", "markers"],
        },
      },
    });

    const parsed = JSON.parse((response.text ?? "{}").trim());
    return res.json(parsed);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Erreur lors de l'analyse par vision IA.";
    console.error("Analyze Tool Error:", err);
    return res.status(500).json({ error: message });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, "dist");
    app.use(express.static(distPath));
    app.get("/{*path}", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`iScanner server running on http://localhost:${PORT}`);
  });
}

startServer();
