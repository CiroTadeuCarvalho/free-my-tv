# Mastiga

App de estudo, independente do Free My TV: transforma PDF, vídeo, link de rede social, foto, texto ou um assunto em
trilha de lições curtas, com chefão, revisão espaçada, conversa em áudio, tutora e plano de estudo com datas.

Roda como artifact do claude.ai (a IA e os conectores vêm da conta de quem abre). Sem build: publique os arquivos
desta pasta. Capacidades declaradas: `sample` (images, webSearch), `mcp` (Tavily: tavily_extract; vidIQ:
vidiq_video_transcript, vidiq_watch_shortform_content; Scriptivox: transcribe_url, transcribe_status, get_transcript),
`db`, `user`, `tts`, `dictation`, `ui`.

- `read.js`: lê arquivos e links. `ai.js`: tudo o que o Claude escreve. `store.js`: salvamento e repetição espaçada.
- `player.js`: as lições. `app.js`: as telas. `art.js`: desenhos. `demo.js`: a trilha de exemplo.
- `vendor/`: pdf.js 3.11.174 (Apache-2.0), mammoth 1.8.0 (BSD-2-Clause), JSZip 3.10.1 (MIT ou GPLv3).
