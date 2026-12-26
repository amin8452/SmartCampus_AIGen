import unittest
from pathlib import Path
from app.scripts.evaluate_ragas import load_cases, cohort, finite


class EvaluationProtocolTests(unittest.TestCase):
    def test_dataset(self):
        cases = load_cases(Path(__file__).parent/"ragas_cases.json")
        self.assertGreaterEqual(len(cases), 10)

    def test_no_general_or_empty_context_in_ragas_cohort(self):
        row = dict(question="une question", reference="une référence", response="une réponse",
                   retrieved_contexts=["retrieved"], cited_contexts=["cited"], mode="documentary", expected_mode="documentary")
        general = dict(row, expected_mode="general", mode="general")
        abstained = dict(row, mode="abstention", cited_contexts=[])
        empty = dict(row, retrieved_contexts=[], cited_contexts=[], mode="abstention")
        self.assertEqual(len(cohort([row,general,abstained,empty], False)), 2)
        self.assertEqual(len(cohort([row,general,abstained,empty], True)), 1)
        self.assertEqual(cohort([row],True)[0][1]["retrieved_contexts"], ["cited"])

    def test_nan_stays_missing_not_zero(self):
        self.assertIsNone(finite(float("nan")))
        self.assertIsNone(finite(None))
        self.assertEqual(finite(0), 0)

# Optional: exercise the real RAGAS evaluator without any Ollama/network call.
# The judge and embeddings are synthetic test doubles; these scores are not
# quality measurements for SmartCampus.
import importlib.util
import json
from unittest.mock import patch

@unittest.skipUnless(importlib.util.find_spec("ragas"), "Install optional RAGAS evaluator")
class ActualRagasSmokeTest(unittest.TestCase):
    def test_real_ragas_pipeline_with_synthetic_judge(self):
        from langchain_core.outputs import Generation, LLMResult
        from langchain_core.embeddings import Embeddings
        from ragas.embeddings import LangchainEmbeddingsWrapper
        from ragas.llms import BaseRagasLLM
        from app.scripts.evaluate_ragas import score

        class Judge(BaseRagasLLM):
            def is_finished(self, response):
                return True
            def generate_text(self, prompt, n=1, **kwargs):
                question = "What color is the sample?"
                text = prompt.to_string()
                if "Given question, answer and context" in text:
                    obj = {"reason":"Matches synthetic reference","verdict":1}
                elif "analyze each sentence" in text:
                    obj = {"classifications":[{"statement":"The sample is blue.","reason":"Matches","attributed":1}]}
                elif "Break down each sentence" in text:
                    obj = {"statements":["The sample is blue."]}
                elif "judge the faithfulness" in text:
                    obj = {"statements":[{"statement":"The sample is blue.","reason":"Matches","verdict":1}]}
                elif "Generate a question for the given answer" in text:
                    obj = {"question":question,"noncommittal":0}
                else:
                    raise ValueError("Unexpected metric prompt")
                return LLMResult(generations=[[Generation(text=json.dumps(obj)) for _ in range(n)]])
            async def agenerate_text(self, prompt, n=1, **kwargs):
                return self.generate_text(prompt, n, **kwargs)

        class Vectors(Embeddings):
            def embed_documents(self, texts):
                return [[1.0, 0.0] for _ in texts]
            def embed_query(self, text):
                return [1.0, 0.0]

        row = dict(question="What color is the sample?", reference="The sample is blue.",
                   response="The sample is blue.", retrieved_contexts=["The sample is blue."],
                   cited_contexts=["The sample is blue."], mode="documentary", expected_mode="documentary")
        with patch("app.scripts.evaluate_ragas.make_evaluator",return_value=(Judge(),LangchainEmbeddingsWrapper(Vectors()))):
            result=score([row],"synthetic","http://127.0.0.1:11434")
        for group in result.values():
            self.assertEqual(group["eligible"],1)
            self.assertTrue(all(v==1 for v in group["valid_counts"].values()), group)
