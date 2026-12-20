"""UTF-8 byte tokenizer: deterministic, multilingual, and dependency-free."""
from __future__ import annotations

BOS = 256
EOS = 257
VOCAB_SIZE = 258


class ByteTokenizer:
    """Maps UTF-8 bytes to token IDs; invalid decoded sequences are replaced safely."""

    vocab_size = VOCAB_SIZE

    def encode(self, text: str, add_special_tokens: bool = True) -> list[int]:
        tokens = list(text.encode("utf-8"))
        return ([BOS] + tokens + [EOS]) if add_special_tokens else tokens

    def decode(self, token_ids: list[int], skip_special_tokens: bool = True) -> str:
        data = bytearray()
        for token in token_ids:
            token = int(token)
            if token in (BOS, EOS):
                if skip_special_tokens:
                    continue
                continue
            if 0 <= token <= 255:
                data.append(token)
            else:
                raise ValueError(f"Token ID out of range: {token}")
        return data.decode("utf-8", errors="replace")
