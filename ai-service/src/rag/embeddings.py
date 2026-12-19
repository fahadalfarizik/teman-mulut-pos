"""Multilingual E5: embedding lokal, tanpa API key Gemini."""
MODEL_NAME = "intfloat/multilingual-e5-small"


class MenuEmbedder:
    model_name = MODEL_NAME

    def __init__(self, device: str = "cpu"):
        from sentence_transformers import SentenceTransformer
        self.model = SentenceTransformer(self.model_name, device=device)

    def encode_documents(self, texts: list[str]) -> list[list[float]]:
        arr = self.model.encode(
            ["passage: " + text for text in texts],
            normalize_embeddings=True, show_progress_bar=False,
        )
        return arr.tolist()

    def encode_query(self, text: str) -> list[float]:
        arr = self.model.encode(
            ["query: " + text],
            normalize_embeddings=True, show_progress_bar=False,
        )
        return arr[0].tolist()
