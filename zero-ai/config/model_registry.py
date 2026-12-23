"""Load and validate the self-hosted ZERO AI Qwen model registry."""
from __future__ import annotations

import tomllib
from pathlib import Path
from typing import Any

REGISTRY_PATH = Path(__file__).with_name("qwen-models.toml")


class RegistryError(ValueError):
    """Raised when the model registry violates ZERO AI deployment policy."""


def load_registry(path: Path = REGISTRY_PATH) -> dict[str, Any]:
    with path.open("rb") as handle:
        registry = tomllib.load(handle)
    validate_registry(registry)
    return registry


def validate_registry(registry: dict[str, Any]) -> None:
    if registry.get("schema_version") != 1:
        raise RegistryError("Unsupported ZERO AI model registry schema.")
    if registry.get("deployment_mode") != "self_hosted_only":
        raise RegistryError("ZERO AI must use self-hosted inference.")
    if registry.get("external_inference_apis") is not False:
        raise RegistryError("External inference APIs must remain disabled.")

    required = ("brain", "vision", "image_generation", "speech_recognition", "speech_generation")
    for section in required:
        model = registry.get(section)
        if not isinstance(model, dict) or not model.get("model_id"):
            raise RegistryError(f"Missing model configuration: {section}")

    experimental_image = registry["image_generation"].get("experimental", {})
    if experimental_image.get("commercial_use_allowed") is not True and experimental_image.get("status") != "disabled":
        raise RegistryError("Research-only image models must remain disabled for commercial use.")

    tts = registry["speech_generation"]
    if "ar" not in tts.get("official_languages", []) and tts.get("arabic_status") != "not_officially_supported":
        raise RegistryError("Arabic TTS support must not be overstated.")
    if tts.get("arabic_status") == "not_officially_supported" and tts.get("arabic_finetune") != "planned_not_verified":
        raise RegistryError("Arabic TTS fine-tuning must remain marked unverified until evaluated.")
