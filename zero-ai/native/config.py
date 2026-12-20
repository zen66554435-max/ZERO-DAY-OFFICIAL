"""Small, explicit configuration for the from-scratch ZERO AI prototype."""
from dataclasses import asdict, dataclass
import json
from pathlib import Path


@dataclass
class ModelConfig:
    vocab_size: int = 258
    block_size: int = 128
    n_embd: int = 128
    n_head: int = 4
    n_layer: int = 4
    dropout: float = 0.1

    def validate(self) -> None:
        if self.vocab_size != 258:
            raise ValueError("The native byte tokenizer requires vocab_size=258")
        if self.block_size < 8 or self.n_embd < 8:
            raise ValueError("block_size and n_embd must be at least 8")
        if self.n_head < 1 or self.n_embd % self.n_head:
            raise ValueError("n_embd must be divisible by n_head")
        if self.n_layer < 1:
            raise ValueError("n_layer must be positive")
        if not 0 <= self.dropout < 1:
            raise ValueError("dropout must be in [0, 1)")

    def save(self, path: str | Path) -> None:
        Path(path).write_text(json.dumps(asdict(self), indent=2), encoding="utf-8")

    @classmethod
    def load(cls, path: str | Path) -> "ModelConfig":
        config = cls(**json.loads(Path(path).read_text(encoding="utf-8")))
        config.validate()
        return config
