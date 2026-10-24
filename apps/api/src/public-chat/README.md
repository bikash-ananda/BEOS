# Public website assistant

The public assistant uses a local Ollama server by default. It can optionally use DeepSeek for answer generation while continuing to retrieve published company information through the BEOS MCP tool.

Install the small multilingual vision model and the embedding model on the machine running the API:

```sh
ollama pull gemma3:4b
ollama pull embeddinggemma
```

The API defaults to `http://127.0.0.1:11434`, `gemma3:4b`, and `embeddinggemma`. Set `OLLAMA_BASE_URL`, `OLLAMA_CHAT_MODEL`, and `OLLAMA_EMBED_MODEL` in the API runtime environment when using different model names or a separate inference host. Embeddings and public knowledge search continue to use Ollama.

To use DeepSeek for answers, set `PUBLIC_CHAT_PROVIDER=deepseek`, provide `DEEPSEEK_API_KEY` in the API's private runtime environment, and optionally set `DEEPSEEK_CHAT_MODEL` (default `deepseek-flash`). Keep the key out of source control and browser code. When this provider is active, visitor text and any attached image are sent to DeepSeek for processing; tell visitors in the site's privacy notice. The default provider remains local Ollama.

The assistant's MCP tool can search only published public team/project profiles and public company knowledge documents. Private documents, BEOS tasks, user accounts, and internal project records are not part of its search. Chat turns stay in API memory for up to 30 minutes; image attachments are processed for the answer and not saved. Public thumbs feedback is stored without raw IP addresses and influences later source ranking.

Image questions accept PNG, JPEG, and WebP up to 4 MB. Voice input and read-aloud use the visitor's browser speech features.
