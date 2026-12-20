"""CPU smoke tests for the native modern Transformer."""
import torch
import pytest
from modern_model import ZeroAIModernLM, apply_rope


def test_rope_preserves_shape_and_values_are_finite():
    x = torch.randn(2, 4, 8, 16)
    y = apply_rope(x, torch.arange(8))
    assert y.shape == x.shape
    assert torch.isfinite(y).all()


def test_gqa_forward_and_backward():
    model = ZeroAIModernLM(vocab_size=128, block_size=32, dim=64,
                           layers=2, heads=4, kv_heads=2)
    tokens = torch.randint(0, 128, (2, 16))
    logits, loss = model(tokens, tokens)
    assert logits.shape == (2, 16, 128)
    assert loss is not None and torch.isfinite(loss)
    loss.backward()
    assert model.embedding.weight.grad is not None


def test_context_limit_is_enforced():
    model = ZeroAIModernLM(vocab_size=128, block_size=8, dim=32,
                           layers=1, heads=4, kv_heads=2)
    with pytest.raises(ValueError):
        model(torch.randint(0, 128, (1, 9)))
