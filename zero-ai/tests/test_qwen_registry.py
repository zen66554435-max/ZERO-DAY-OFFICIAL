import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

from config.model_registry import RegistryError, load_registry, validate_registry


class QwenRegistryTests(unittest.TestCase):
    def test_registry_loads_and_is_self_hosted(self):
        registry = load_registry()
        self.assertEqual(registry["brain"]["model_id"], "Qwen/Qwen4-35B-A3B")
        self.assertEqual(registry["deployment_mode"], "self_hosted_only")
        self.assertFalse(registry["external_inference_apis"])

    def test_research_only_image_model_stays_disabled(self):
        registry = load_registry()
        experimental = registry["image_generation"]["experimental"]
        self.assertEqual(experimental["status"], "disabled")
        self.assertFalse(experimental["commercial_use_allowed"])

    def test_external_api_mode_is_rejected(self):
        registry = load_registry()
        registry["external_inference_apis"] = True
        with self.assertRaises(RegistryError):
            validate_registry(registry)

    def test_unverified_arabic_tts_cannot_be_misrepresented(self):
        registry = load_registry()
        registry["speech_generation"]["arabic_status"] = "supported"
        with self.assertRaises(RegistryError):
            validate_registry(registry)


if __name__ == "__main__":
    unittest.main()
