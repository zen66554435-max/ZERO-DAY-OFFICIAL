"""ZERO AI native inference API. No provider adapters or external model calls."""
from __future__ import annotations

import json
import os
import sys
from contextlib import asynccontextmanager
from pathlib import Path
from typing import Literal, Any

import torch
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from native.config import ModelConfig
from native.tokenizer import BOS, ByteTokenizer
from native.transformer import ZeroAITransformer
from native.modern_model import ZeroAIModernLM
from retrieval.lexical import search as lexical_search

CHECKPOINT = Path(os.getenv("ZERO_AI_CHECKPOINT", ROOT / "data/training/checkpoints/zero-ai-small.pt"))
RAG_INDEX = Path(os.getenv("ZERO_AI_RAG_INDEX", ROOT / "data/processed/chunks.jsonl"))
TOKENIZER_PATH = Path(os.getenv("ZERO_AI_TOKENIZER", ROOT / "data/training/tokenizer/zero-ai-bilingual.model"))
MODEL_APPROVED = os.getenv("ZERO_AI_MODEL_APPROVED", "false").lower() == "true"
ALLOWED_ORIGINS = [x.strip() for x in os.getenv("ZERO_AI_ALLOWED_ORIGINS", "").split(",") if x.strip()]
MAX_HISTORY = 12
MAX_CONTEXT_CHARS = 5000

class ChatMessage(BaseModel):
    role: Literal["user", "assistant"]
    content: str = Field(min_length=1, max_length=4000)

class ChatRequest(BaseModel):
    message: str = Field(min_length=1, max_length=4000)
    history: list[ChatMessage] = Field(default_factory=list, max_length=MAX_HISTORY)
    max_new_tokens: int = Field(default=120, ge=1, le=256)
    temperature: float = Field(default=0.8, gt=0.05, le=1.5)
    use_rag: bool = True

class ChatResponse(BaseModel):
    model: str = "zero-ai-native"
    answer: str
    retrieved_sources: list[str]
    model_status: str

class Engine:
    def __init__(self):
        self.model: Any | None = None
        self.tokenizer: Any = ByteTokenizer()
        self.model_kind = "legacy-byte-prototype"
        self.device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
        self.records: list[dict] = []
        self.training: dict = {}

    def load(self) -> None:
        if CHECKPOINT.is_file():
            payload = torch.load(CHECKPOINT, map_location=self.device, weights_only=True)
            if "model_config" in payload:
                if not TOKENIZER_PATH.is_file():
                    raise RuntimeError(f"Modern ZERO AI tokenizer not found: {TOKENIZER_PATH}")
                import sentencepiece as spm
                self.tokenizer = spm.SentencePieceProcessor(model_file=str(TOKENIZER_PATH))
                model = ZeroAIModernLM(**payload["model_config"]).to(self.device)
                self.model_kind = "modern-bilingual-native"
                self.training = {"steps": payload.get("step", 0)}
            else:
                config = ModelConfig(**payload["config"])
                config.validate()
                model = ZeroAITransformer(config).to(self.device)
                self.model_kind = "legacy-byte-prototype"
                self.training = payload.get("training", {})
            model.load_state_dict(payload["model_state"])
            model.eval()
            self.model = model
        if RAG_INDEX.is_file():
            with RAG_INDEX.open(encoding="utf-8") as handle:
                self.records = [json.loads(line) for line in handle if line.strip()]

    @property
    def ready(self) -> bool:
        return self.model is not None and MODEL_APPROVED

    @torch.inference_mode()
    def generate(self, prompt: str, max_new_tokens: int, temperature: float) -> str:
        if not self.ready or self.model is None:
            raise RuntimeError("ZERO AI model is not approved for inference.")
        if self.model_kind == "modern-bilingual-native":
            ids = self.tokenizer.encode(prompt, out_type=int)
            bos = self.tokenizer.bos_id()
            if bos >= 0:
                ids = [bos] + ids
            ids = ids[-self.model.config["block_size"]:]
            input_ids = torch.tensor([ids], dtype=torch.long, device=self.device)
            output = self.model.generate(input_ids, max_new_tokens=max_new_tokens, temperature=temperature)
            generated = output[0, input_ids.shape[1]:].tolist()
            return self.tokenizer.decode(generated).strip()
        ids = self.tokenizer.encode(prompt, add_special_tokens=False)
        ids = ids[-self.model.config.block_size:]
        input_ids = torch.tensor([ids or [BOS]], dtype=torch.long, device=self.device)
        output = self.model.generate(input_ids, max_new_tokens=max_new_tokens, temperature=temperature)
        generated = output[0, input_ids.shape[1]:].tolist()
        return self.tokenizer.decode(generated).strip()

engine = Engine()

@asynccontextmanager
async def lifespan(_: FastAPI):
    engine.load()
    yield

app = FastAPI(title="ZERO AI API", version="0.1.0", lifespan=lifespan)
app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=False,
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type", "Authorization"],
)

@app.get("/health")
def health():
    return {
        "service": "ZERO AI",
        "model_ready": engine.ready,
        "checkpoint_loaded": engine.model is not None,
        "training_steps": engine.training.get("steps", 0),
        "rag_documents": len(engine.records),
        "provider": "native-zero-ai",
        "architecture": engine.model_kind,
        "external_model": False,
    }

@app.post("/api/chat", response_model=ChatResponse)
def chat(request: ChatRequest):
    if not engine.ready:
        raise HTTPException(
            status_code=503,
            detail="ZERO AI is not ready: a trained checkpoint must be evaluated and explicitly approved before inference.",
        )
    retrieved = lexical_search(request.message, engine.records, limit=4) if request.use_rag else []
    context_parts = []
    sources = []
    for item in retrieved:
        source = str(item.get("source", "unknown"))[:240]
        snippet = str(item.get("text", ""))[:1400]
        context_parts.append(f"[Source: {source}]\n{snippet}")
        sources.append(source)
    context = "\n\n".join(context_parts)[:MAX_CONTEXT_CHARS]
    history = "\n".join(f"{m.role}: {m.content}" for m in request.history[-MAX_HISTORY:])
    prompt = (
        "ZERO AI\n"
        "Language: answer in the language of the latest user message.\n"
        "Use retrieved context only as supporting reference; do not invent citations.\n"
        f"Retrieved context:\n{context or '(no matching documents)'}\n\n"
        f"Conversation:\n{history}\nuser: {request.message}\nassistant:"
    )
    answer = engine.generate(prompt, request.max_new_tokens, request.temperature)
    return ChatResponse(answer=answer, retrieved_sources=sources, model_status="native-approved")
