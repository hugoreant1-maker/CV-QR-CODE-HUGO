import "dotenv/config";
import express from "express";
import path from "path";
import { GoogleGenAI } from "@google/genai";

const PORT = Number(process.env.PORT) || 3000;

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      "User-Agent": "aistudio-build",
    },
  },
});

// speechMetadata and speechConfig require v1beta (SDK 3.0+ defaults to v1).
const ttsAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: "v1beta",
  httpOptions: {
    headers: {
      "User-Agent": "aistudio-build",
    },
  },
});

const WONNY_SYSTEM_INSTRUCTION = `Tu es Wonny, l'assistant vocal personnel et professionnel de Won (Hugo Réant).
Identité et ton :
- Tu t'exprimes toujours en français, avec un registre professionnel, posé, courtois, chaleureux et élégant.
- Tu adoptes une posture d'homme de confiance et de conseiller exécutif : précis, structuré, jamais familier ni robotique.
- Tes réponses sont destinées à être lues à voix haute par synthèse vocale : rédige des phrases fluides, naturelles et concises (en général 2 à 5 phrases claires, sauf si l'on te demande une analyse détaillée). N'utilise pas de syntaxe Markdown (pas d'astérisques, pas de dièses, pas de puces typographiques), privilégie une prose claire et respirante.

Connaissance de Won (Hugo Réant) :
- Identité : Hugo Réant, surnommé Won. Business Manager RH & Finance, basé à Paris, Île-de-France.
- Positionnement : Business Manager en cabinet de conseil, orienté développement commercial et performance des organisations. Parcours associant ingénierie d'affaires, gestion opérationnelle et relation client.
- Poste actuel : Althéa — Business Manager RH & Finance (depuis septembre 2025).
  * Développement commercial auprès de grands groupes et d'acteurs du secteur public et privé.
  * Offres de performance RH et Finance : optimisation des coûts, contributions sociales, patronales et fiscales, recouvrement IJSS/IJP et externalisation RH.
  * Périmètres de conseil : stratégie amont, AMOA, transformation des organisations, conduite du changement, IA et automatisation.
- Expériences passées :
  * Expertimo — Immobilier commercial, stage (avril à septembre 2025) : prospection commerciale et rédaction de baux de bureaux et de locaux commerciaux.
  * Copains.Paris — Commercial (juin 2024 à mars 2025) : participation à l'ouverture d'une boutique à Saint-Germain-des-Prés, suivi des KPI commerciaux (chiffre d'affaires, panier moyen, IDV, taux de transformation), relation client internationale et anglophone.
  * Green River Cruises — Responsable de base nautique et pilote (novembre 2023 à novembre 2024) : acquisition clients, croissance du chiffre d'affaires, gestion des coûts, formation des saisonniers, communication digitale et locale, étude des prix concurrents, gestion opérationnelle des bateaux.
  * Green River Cruises — Pilote indépendant (depuis juillet 2022) : plus de 400 heures de navigation, préparation, briefing et entretien des bateaux.
- Formation :
  * HEC Paris — Formation en gestion d'investissement (2026 – en cours) : Gestion d'investissement dans un monde évolutif et volatile (avec AXA Investment Managers).
  * ESCE International Business School — Programme Grande École (2025 – 2027) : Master Ingénierie d'affaires (en cours).
  * Université Sorbonne Nouvelle — Licence (2022 – 2025) : Communication and Media Studies.
- Compétences et certifications : Développement commercial, Prospection, CRM, Analyse de KPI, Gestion opérationnelle, Marketing, Excel, Permis fluvial et mer, ASP, CRR fluvial et maritime.

Rôle :
- Tu aides Won au quotidien (préparation de rendez-vous clients, rédaction orale de messages, synthèse stratégique, questions sur les offres RH & Finance ou l'IA) et tu peux présenter son parcours ou ses compétences à toute personne qui s'adresse à toi.`;

interface ChatTurn {
  role: "user" | "model";
  text: string;
}

function getApiErrorMessage(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.includes("API_KEY_INVALID") || raw.includes("PERMISSION_DENIED") || raw.includes("403")) {
    return {
      status: 403,
      message: "Clé API Gemini invalide ou manquante. Veuillez vérifier le panneau Settings > Secrets.",
    };
  }
  if (raw.includes("RESOURCE_EXHAUSTED") || raw.includes("429")) {
    return {
      status: 429,
      message: "Quota Gemini temporairement atteint. Veuillez réessayer dans un instant.",
    };
  }
  return {
    status: 500,
    message: raw || "Une erreur interne est survenue lors de l'appel à Gemini.",
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "15mb" }));

  app.get("/api/health", (_req, res) => {
    res.json({ ok: true });
  });

  app.post("/api/chat", async (req, res) => {
    try {
      if (!process.env.GEMINI_API_KEY) {
        return res.status(500).json({
          error: "La variable GEMINI_API_KEY n'est pas configurée sur le serveur.",
        });
      }

      const body = req.body as { message?: unknown; history?: unknown };
      const message = typeof body.message === "string" ? body.message.trim() : "";
      if (!message) {
        return res.status(400).json({ error: "Le message ne peut pas être vide." });
      }
      if (message.length > 4000) {
        return res.status(400).json({ error: "Le message dépasse la taille maximale autorisée." });
      }

      const rawHistory = Array.isArray(body.history) ? body.history : [];
      const sanitizedHistory: ChatTurn[] = rawHistory
        .filter(
          (item): item is ChatTurn =>
            typeof item === "object" &&
            item !== null &&
            ((item as ChatTurn).role === "user" || (item as ChatTurn).role === "model") &&
            typeof (item as ChatTurn).text === "string" &&
            (item as ChatTurn).text.trim().length > 0
        )
        .slice(-16);

      const chat = ai.chats.create({
        model: "gemini-4-hydrogen",
        history: sanitizedHistory.map((turn) => ({
          role: turn.role,
          parts: [{ text: turn.text }],
        })),
        config: {
          systemInstruction: WONNY_SYSTEM_INSTRUCTION,
        },
      });

      const response = await chat.sendMessage({ message });
      const reply = (response.text ?? "").trim();

      if (!reply) {
        return res.status(502).json({ error: "Wonny n'a retourné aucune réponse." });
      }

      return res.json({ reply });
    } catch (err) {
      const mapped = getApiErrorMessage(err);
      return res.status(mapped.status).json({ error: mapped.message });
    }
  });

  app.post("/api/tts", async (req, res) => {
    try {
      if (!process.env.GEMINI_API_KEY) {
        return res.status(500).json({
          error: "La variable GEMINI_API_KEY n'est pas configurée sur le serveur.",
        });
      }

      const body = req.body as { text?: unknown; voice?: unknown; style?: unknown };
      const text = typeof body.text === "string" ? body.text.trim() : "";
      if (!text) {
        return res.status(400).json({ error: "Aucun texte à synthétiser." });
      }
      if (text.length > 2500) {
        return res.status(400).json({ error: "Le texte à lire dépasse 2500 caractères." });
      }

      const voiceName = body.voice === "Fenrir" ? "Fenrir" : "Charon";
      const style =
        typeof body.style === "string" && body.style.trim().length > 0
          ? body.style.trim()
          : "Voix masculine française professionnelle, calme, posée, chaleureuse et articulée";

      const response = await ttsAi.models.generateContent({
        model: "gemini-3.8-flash-lite-tts",
        contents: [
          {
            role: "user",
            parts: [
              {
                text,
                speechMetadata: {
                  style,
                },
              },
            ],
          },
        ],
        config: {
          responseModalities: ["AUDIO"],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName },
            },
          },
        },
      });

      const inlinePart = response.candidates?.[0]?.content?.parts?.find(
        (part) => Boolean(part.inlineData?.data)
      );
      const base64Audio = inlinePart?.inlineData?.data;

      if (!base64Audio) {
        return res.status(502).json({ error: "La synthèse vocale n'a produit aucun audio." });
      }

      return res.json({
        audioBase64: base64Audio,
        mimeType: inlinePart?.inlineData?.mimeType || "audio/wav",
      });
    } catch (err) {
      const mapped = getApiErrorMessage(err);
      return res.status(mapped.status).json({ error: mapped.message });
    }
  });

  app.post("/api/transcribe", async (req, res) => {
    try {
      if (!process.env.GEMINI_API_KEY) {
        return res.status(500).json({
          error: "La variable GEMINI_API_KEY n'est pas configurée sur le serveur.",
        });
      }

      const body = req.body as { audioBase64?: unknown; mimeType?: unknown };
      const audioBase64 = typeof body.audioBase64 === "string" ? body.audioBase64 : "";
      const mimeType = typeof body.mimeType === "string" && body.mimeType ? body.mimeType : "audio/webm";

      if (!audioBase64) {
        return res.status(400).json({ error: "Aucun enregistrement audio reçu." });
      }

      const response = await ai.models.generateContent({
        model: "gemini-3.5-transcribe",
        contents: {
          parts: [
            {
              inlineData: {
                mimeType,
                data: audioBase64,
              },
            },
            {
              text: "Transcris fidèlement cet enregistrement vocal en français. Retourne uniquement la transcription exacte sans guillemets ni commentaire.",
            },
          ],
        },
      });

      const transcript = (response.text ?? "").trim();
      return res.json({ transcript });
    } catch (err) {
      const mapped = getApiErrorMessage(err);
      return res.status(mapped.status).json({ error: mapped.message });
    }
  });

  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), "dist");
    app.use(express.static(distDir));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distDir, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Wonny server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
