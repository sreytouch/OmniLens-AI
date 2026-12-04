<div align="center">

# OmniLens-AI

### Real-Time Multimodal Intelligence & AI Desktop Assistant

**See. Listen. Understand. Respond.**

A local-first AI desktop assistant combining visual intelligence,
real-time speech recognition, contextual reasoning, and multimodal
large language models in a unified desktop workspace.

<p>
  <img src="https://img.shields.io/badge/AI-Multimodal-8B5CF6?style=for-the-badge" alt="Multimodal AI" />
  <img src="https://img.shields.io/badge/Ollama-Local%20AI-000000?style=for-the-badge" alt="Ollama" />
  <img src="https://img.shields.io/badge/Electron-Desktop-47848F?style=for-the-badge&logo=electron" alt="Electron" />
  <img src="https://img.shields.io/badge/Whisper-Speech%20Recognition-412991?style=for-the-badge" alt="Whisper" />
  <img src="https://img.shields.io/badge/License-MIT-22C55E?style=for-the-badge" alt="MIT License" />
</p>

<p>
  <img src="https://img.shields.io/badge/Platforms-macOS%20%7C%20Windows%20%7C%20Linux-111827?style=for-the-badge" alt="Platforms" />
  <img src="https://img.shields.io/github/stars/sreytouch/OmniLens-AI?style=for-the-badge&color=F59E0B" alt="GitHub Stars" />
  <img src="https://img.shields.io/github/last-commit/sreytouch/OmniLens-AI?style=for-the-badge&color=06B6D4" alt="Last Commit" />
</p>

<a href="#overview">Overview</a> &nbsp;|&nbsp;
<a href="#core-features">Features</a> &nbsp;|&nbsp;
<a href="#architecture">Architecture</a> &nbsp;|&nbsp;
<a href="#quick-start">Quick Start</a> &nbsp;|&nbsp;
<a href="#configuration">Configuration</a>

</div>

---

## Overview

OmniLens-AI is a multimodal AI desktop assistant designed to
combine visual understanding, speech recognition, and contextual
reasoning in a single desktop application.

The platform brings together local and cloud-based large language
models, allowing users to interact with AI through screenshots,
images, voice, and text.

Its local-first architecture supports on-device inference through
Ollama and local speech recognition through Whisper, reducing
external API dependencies while providing flexibility across
different AI providers.

OmniLens-AI is designed for software development, technical
learning, research, productivity, accessibility, and AI-assisted
desktop workflows.

---



## Demo

Experience OmniLens-AI's multimodal desktop interface,
screenshot analysis, voice recognition, and contextual AI assistance.

https://github.com/user-attachments/assets/896a7140-1e85-405d-bfbe-e05c9f3a816b

> Original OmniLens-AI demonstration. An updated OmniLens-AI
> demonstration will be added as development progresses.



---

## Core Features

### Multimodal AI Intelligence

- Screenshot and image analysis
- Visual context understanding
- Text extraction and interpretation
- Technical content and code analysis
- Image-based AI conversations
- Context-aware question answering

### Local AI Inference

- Ollama integration
- Qwen3.5 multimodal model support
- On-device LLM execution
- Configurable model selection
- Offline inference after model installation
- Reduced external API dependencies

### Real-Time Speech Recognition

- Local transcription powered by OpenAI Whisper
- Automatic voice activity detection (VAD)
- Manual recording controls
- Configurable transcription language
- Persistent local Whisper worker
- Optional Azure Speech integration

### Multi-Provider LLM Architecture

- Ollama for local inference
- OpenAI API integration
- Google Gemini API integration
- Configurable provider selection
- Adjustable request timeouts
- Configurable retry and streaming behavior
- Provider-specific model configuration

### Contextual AI Assistance

- Session-based conversation memory
- Context-aware follow-up questions
- Interactive AI chat
- Markdown rendering
- Syntax-highlighted code blocks
- Programming language preferences
- Technical learning and coding assistance

### Desktop Experience

- Electron-powered desktop application
- Floating AI workspace
- Global keyboard shortcuts
- Multi-monitor support
- Screenshot capture
- Configurable window positioning
- Interactive settings panel
- Cross-platform desktop architecture

### Privacy-First Architecture

- Local speech processing
- Optional local LLM inference
- Local session management
- Configurable AI providers
- Environment-based credential management
- Reduced reliance on external cloud services

---

## Technology Stack

| Category | Technologies |
|---|---|
| Desktop Framework | Electron |
| Runtime | Node.js |
| Programming Languages | JavaScript, Python |
| Frontend | HTML5, CSS3, JavaScript |
| Local AI Inference | Ollama |
| Multimodal Model | Qwen3.5:4b |
| Cloud AI Providers | OpenAI, Google Gemini |
| Speech Recognition | OpenAI Whisper |
| Cloud Speech | Azure Speech |
| Audio Processing | PCM WAV, FFmpeg, SoX, VAD |
| Desktop Communication | Electron IPC |
| Configuration | Environment Variables, dotenv |
| Testing | Node.js, Automated Provider Tests |
| Version Control | Git, GitHub |
| Build & Distribution | Electron Builder |

---

## Architecture

```mermaid
flowchart TD
    A[User Input] --> B[Screenshot and Image Capture]
    A --> C[Voice Input]
    A --> D[Text Input]

    B --> E[Visual Input Processing]
    C --> F[Speech Recognition]
    F --> G[Local Whisper or Azure Speech]

    E --> H[AI Request Orchestration]
    G --> H
    D --> H

    H --> I[LLM Provider Selection]

    I --> J[Ollama Local AI]
    I --> K[OpenAI API]
    I --> L[Google Gemini API]

    J --> M[Response Processing]
    K --> M
    L --> M

    M --> N[Conversation Context]
    M --> O[Markdown and Code Rendering]

    N --> P[Desktop AI Workspace]
    O --> P
```

### Architecture Layers

| Layer | Responsibility |
|---|---|
| Presentation | Desktop windows, chat interface, settings |
| Input Processing | Screenshots, images, voice, text |
| Speech Processing | Audio capture and transcription |
| AI Orchestration | Request construction and provider routing |
| Inference | Local and cloud-based language models |
| Context Management | Session history and conversational context |
| Response Processing | Markdown, code, and response rendering |
| Configuration | Provider settings and environment variables |

---

## How It Works

1. **Capture**

   Users provide input through screenshots, images, text,
   or voice recordings.

2. **Process**

   Visual inputs are prepared for multimodal analysis.
   Voice input is converted into text using Whisper or
   Azure Speech.

3. **Route**

   The application selects the configured LLM provider
   and constructs the corresponding AI request.

4. **Reason**

   The selected model processes available visual and
   conversational context.

5. **Respond**

   AI-generated responses are rendered in the desktop
   workspace with Markdown and syntax highlighting.

6. **Maintain Context**

   Session history supports follow-up questions and
   continued conversations.

---

## AI Provider Support

| Provider | Model Example | Deployment | Image Support |
|---|---|---|---|
| Ollama | Qwen3.5:4b | Local | Model-dependent |
| Ollama | Qwen2.5-Coder:7b | Local | Text only |
| OpenAI | GPT-4.1 Mini | Cloud | Yes |
| Google Gemini | Gemini 2.5 Flash | Cloud | Yes |

Provider availability and supported capabilities depend on
the installed model, API configuration, and application adapter.

Local Ollama screenshot integration is currently being
validated.

---

## Prerequisites

Install the following dependencies before running the application.

- Node.js 18 or newer
- npm
- Git
- Python 3
- Ollama for local AI inference
- FFmpeg and SoX for optional audio-processing workflows

### Install Dependencies on macOS

```bash
brew install node python git ollama ffmpeg sox
```

### Verify Installation

```bash
node --version
npm --version
python3 --version
git --version
ollama --version
```

---

## Quick Start

### 1. Clone the Repository

```bash
git clone https://github.com/sreytouch/OmniLens-AI.git

cd OmniLens-AI
```

### 2. Run the Setup Script

```bash
chmod +x setup.sh

./setup.sh
```

The setup script is designed to:

- Install Node.js dependencies
- Create the environment configuration
- Configure the local Whisper environment
- Install speech recognition dependencies
- Prepare local model directories
- Launch the desktop application

### 3. Prepare Ollama

Start the Ollama service if it is not already running.

```bash
ollama serve
```

In a separate terminal, install the local multimodal model
if it is not already available.

```bash
ollama pull qwen3.5:4b
```

Verify the installed model.

```bash
ollama list

ollama show qwen3.5:4b
```

Confirm that `vision` appears under model capabilities.

### 4. Configure Environment Variables

Create your local environment file.

```bash
cp .env.example .env
```

Update the configuration using the example in the
[Configuration](#configuration) section.

### 5. Launch the Application

```bash
npm start
```

> Verify that the startup script respects the configured
> AI provider. The upstream application may explicitly
> select Gemini during startup.

---

## Configuration

OmniLens-AI uses environment variables to configure AI providers,
local inference, speech recognition, and performance settings.

### Recommended Local AI Configuration

```env
# ==========================================
# AI Provider Configuration
# ==========================================
AI_PROVIDER=ollama
LLM_PROVIDER=ollama

# ==========================================
# Ollama Configuration
# ==========================================
OLLAMA_BASE_URL=http://127.0.0.1:11434
OLLAMA_MODEL=qwen3.5:4b

# ==========================================
# OpenAI Configuration (Disabled)
# ==========================================
OPENAI_API_KEY=
OPENAI_MODEL=gpt-4.1-mini

# ==========================================
# Google Gemini Configuration (Disabled)
# ==========================================
GEMINI_ENABLED=false
GEMINI_API_KEY=
GEMINI_MODEL=gemini-2.5-flash

# ==========================================
# Performance Configuration
# ==========================================
LLM_STREAMING_ENABLED=false
LLM_MAX_RETRIES=1
LLM_TIMEOUT_MS=120000

# ==========================================
# Speech Recognition
# ==========================================
SPEECH_PROVIDER=whisper

# ==========================================
# Azure Speech Configuration (Disabled)
# ==========================================
AZURE_SPEECH_KEY=
AZURE_SPEECH_REGION=

# ==========================================
# Local Whisper Configuration
# ==========================================
WHISPER_COMMAND=.venv-whisper/bin/whisper
WHISPER_MODEL=base
WHISPER_LANGUAGE=en
WHISPER_SEGMENT_MS=4000
WHISPER_DEVICE=auto
WHISPER_PYTHON=
WHISPER_CAPTURE_MODE=vad
WHISPER_RESPONSE_TARGET=both
WHISPER_MANUAL_MAX_MS=90000
WHISPER_GPU_IDLE_MS=60000
WHISPER_MODEL_DIR=.whisper-models
```

### Ollama Configuration

```env
AI_PROVIDER=ollama
LLM_PROVIDER=ollama
OLLAMA_BASE_URL=http://127.0.0.1:11434
OLLAMA_MODEL=qwen3.5:4b
```

Ollama does not require a cloud API key for local model execution.

### OpenAI Configuration

```env
AI_PROVIDER=openai
LLM_PROVIDER=openai
OPENAI_API_KEY=your_openai_api_key
OPENAI_MODEL=gpt-4.1-mini
```

Obtain an API key from:

https://platform.openai.com/api-keys

### Google Gemini Configuration

```env
AI_PROVIDER=gemini
LLM_PROVIDER=gemini
GEMINI_ENABLED=true
GEMINI_API_KEY=your_gemini_api_key
GEMINI_MODEL=gemini-2.5-flash
```

Obtain an API key from:

https://aistudio.google.com/

---

## Local Model Configuration

### Qwen3.5:4b

Recommended starting model for local multimodal inference.

```bash
ollama pull qwen3.5:4b

ollama run qwen3.5:4b
```

Model capabilities:

- Text generation
- Visual understanding
- Multimodal reasoning
- Configurable thinking mode
- Tool-calling capability

Model capability does not automatically guarantee that every
application integration supports the same functionality.

### Qwen2.5-Coder:7b

Optional model for text-based software engineering assistance.

```bash
ollama pull qwen2.5-coder:7b

ollama run qwen2.5-coder:7b
```

Recommended workloads:

- Code generation
- Code explanation
- Algorithm analysis
- Debugging
- Refactoring
- Technical documentation

This model is not intended for direct image analysis.

---

## Speech Recognition

OmniLens-AI supports local Whisper transcription and optional
Azure Speech integration.

### Local Whisper

Whisper enables speech-to-text processing without requiring
a cloud transcription service.

```env
SPEECH_PROVIDER=whisper
WHISPER_MODEL=base
WHISPER_LANGUAGE=en
WHISPER_CAPTURE_MODE=vad
WHISPER_RESPONSE_TARGET=both
```

Available Whisper model sizes include:

| Model | Resource Usage | Typical Use |
|---|---|---|
| tiny | Very low | Fast transcription |
| base | Low | General desktop usage |
| small | Moderate | Improved recognition |
| medium | High | Higher accuracy |
| large | Very high | Accuracy-focused workloads |

### Azure Speech

For optional cloud-based transcription:

```env
SPEECH_PROVIDER=azure
AZURE_SPEECH_KEY=your_azure_speech_key
AZURE_SPEECH_REGION=your_azure_region
```

---

## Keyboard Shortcuts

| Action | Shortcut |
|---|---|
| Screenshot Capture | `Cmd/Ctrl + Shift + S` |
| Toggle Speech Recognition | `Alt + R` |
| Toggle Window Visibility | `Cmd/Ctrl + Shift + V` |
| Toggle Window Interaction | `Cmd/Ctrl + Shift + I` |
| Alternative Interaction Toggle | `Alt + A` |
| Open AI Chat | `Cmd/Ctrl + Shift + C` |
| Open Settings | `Cmd/Ctrl + ,` |

---

## Development

Install application dependencies.

```bash
npm install
```

Start the application.

```bash
npm start
```

Run development mode.

```bash
npm run dev
```

Run automated tests.

```bash
npm test
```

Run Gemini integration tests where supported.

```bash
npm run test-gemini-node

npm run test-gemini-electron
```

Real-provider tests require valid provider credentials.

### Setup Script Options

```bash
./setup.sh --build

./setup.sh --ci

./setup.sh --no-run

./setup.sh --install-system-deps

./setup.sh --skip-whisper
```

---

## Platform Support

| Platform | Support | Notes |
|---|---|---|
| macOS | Source-based development | Requires screen and microphone permissions |
| Windows | Electron-compatible | Use Git Bash or WSL for setup |
| Linux | Electron-compatible | May require additional system dependencies |

Pre-built installers for OmniLens-AI will be available through
GitHub Releases when published.

https://github.com/sreytouch/OmniLens-AI/releases

---

## Use Cases

### Software Engineering

- Code explanation
- Debugging assistance
- Technical documentation
- Algorithm exploration
- Architecture discussions
- Development workflow assistance

### Applied AI Engineering

- Local LLM experimentation
- Multimodal model integration
- AI provider evaluation
- Visual reasoning experiments
- Inference performance analysis
- Prompt engineering

### Productivity

- Context-aware desktop assistance
- Voice-based AI interactions
- Screenshot-based question answering
- Information extraction
- Research assistance

### Education and Accessibility

- Programming practice
- Technical concept explanation
- Speech-to-text interactions
- Visual content interpretation
- Interactive learning workflows

---

## Performance Considerations

OmniLens-AI supports configurable inference and transcription
settings to accommodate different hardware environments.

### Local Inference

- Select models according to available system memory.
- Use smaller models when response latency is important.
- Keep Ollama running to avoid unnecessary startup overhead.
- Configure sufficient timeout values for multimodal requests.
- Disable extended thinking where supported and appropriate.
- Limit image resolution when appropriate for the task.
- Avoid unnecessary concurrent inference requests.

### Speech Recognition

- Use Whisper `base` for lightweight desktop transcription.
- Use voice activity detection to reduce unnecessary processing.
- Adjust model size according to hardware capabilities.
- Configure GPU acceleration where supported.

### Cloud Inference

- Monitor API usage and associated costs.
- Configure appropriate request timeouts.
- Handle provider-specific rate limits.
- Validate provider responses before rendering.

---

## Security and Privacy

OmniLens-AI follows a local-first approach to AI-assisted
desktop workflows.

- Local inference is available through Ollama.
- Local speech recognition is available through Whisper.
- API credentials are configured through environment variables.
- Sensitive configuration files should remain outside Git history.
- Cloud providers receive the content submitted for inference.
- Local inference reduces the need to transmit inputs externally.

### Protecting API Credentials

Never commit API keys or environment files to a repository.

Recommended `.gitignore` configuration:

```gitignore
# Environment variables
.env
.env.*
.envOld
.envBackup
.envLocal
!.env.example

# Node.js dependencies
node_modules/

# Python environments
.venv/
.venv-whisper/
__pycache__/

# Local AI models
.whisper-models/
*.gguf

# Build artifacts
dist/
build/
out/

# Logs
*.log

# Operating system files
.DS_Store
```

---

## Troubleshooting

### Ollama Connection Failed

Check whether the Ollama service is available.

```bash
curl http://127.0.0.1:11434/api/tags
```

If necessary, start the service.

```bash
ollama serve
```

### Model Not Found

Verify installed models.

```bash
ollama list
```

Install the configured model if missing.

```bash
ollama pull qwen3.5:4b
```

### Screenshot Analysis Not Working

Verify that the selected model supports vision.

```bash
ollama show qwen3.5:4b
```

Check the following:

- Correct AI provider configuration
- Correct Ollama model name
- Screenshot capture permissions
- Valid image encoding
- Multimodal API request format
- Screenshot data forwarding
- Sufficient inference timeout
- Application startup provider selection

Vision support at the model level does not guarantee that
the application's provider adapter correctly sends image inputs.

### Slow AI Responses

Increase the request timeout.

```env
LLM_TIMEOUT_MS=120000
```

Consider using a smaller model, reducing image resolution,
or disabling extended reasoning where supported.

### Microphone Not Working

Verify the local Whisper configuration.

```bash
.venv-whisper/bin/whisper --help
```

On macOS, grant microphone access under:

```text
System Settings
→ Privacy & Security
→ Microphone
```

### Screenshot Permission on macOS

Grant the required permissions under:

```text
System Settings
→ Privacy & Security
→ Screen & System Audio Recording
```

Restart the application after modifying permissions.

### OpenAI API Credit Error

If OpenAI returns:

```text
429: credit_balance_exhausted
```

Configure a funded OpenAI account or switch to local Ollama inference.

### GitHub Push Protection

If GitHub detects credentials in a commit, remove the sensitive
information from the affected Git history and revoke the exposed
credential before attempting another push.

---

## Project Status

OmniLens-AI is under active development.

### Existing Capabilities

- Electron desktop application
- AI chat interface
- Configurable AI providers
- Local Whisper speech recognition
- Screenshot capture
- Conversation context management
- Markdown and syntax highlighting
- Global keyboard shortcuts
- Multi-monitor support
- Settings management
- Web landing page assets

### Current Development

- Ollama multimodal request validation
- Local screenshot analysis reliability
- Provider routing improvements
- Model-specific configuration
- Inference latency optimization
- Cross-platform validation
- Error handling and integration testing

### Roadmap

- [ ] Unified multimodal provider abstraction
- [ ] Enhanced local vision inference
- [ ] Image preprocessing pipeline
- [ ] AI model performance benchmarking
- [ ] Structured response generation
- [ ] Intelligent context retrieval
- [ ] Retrieval-Augmented Generation (RAG)
- [ ] Model Context Protocol (MCP) integration
- [ ] Local knowledge base
- [ ] Conversation history export
- [ ] Inference observability dashboard
- [ ] Automated multimodal evaluation
- [ ] Improved desktop accessibility
- [ ] Cross-platform release automation

---

## Engineering Principles

OmniLens-AI prioritizes:

- Local-first AI architecture
- Modular software design
- Separation of concerns
- Configurable LLM providers
- Privacy-conscious data processing
- Maintainable code
- Reliable error handling
- Reproducible development workflows
- Performance-oriented inference
- Responsible AI integration

---

## Responsible AI Usage

OmniLens-AI is intended for legitimate productivity,
education, accessibility, software development, research,
and technical practice.

Users are responsible for obtaining appropriate consent when
processing conversations or screenshots and complying with
applicable workplace, assessment, privacy, and organizational
policies.

AI-generated responses should be independently validated
before use in production systems or consequential decisions.

---

## Contributing

Contributions, bug reports, and feature suggestions are welcome.

1. Fork the repository.
2. Create a feature branch.

```bash
git checkout -b feature/your-feature
```

3. Implement and test your changes.
4. Commit your changes.

```bash
git commit -m "Add your feature"
```

5. Push the branch.

```bash
git push origin feature/your-feature
```

6. Open a pull request.

---

## Acknowledgments

OmniLens-AI is adapted from the original open-source
OpenCluely project.

- [OpenCluely by TechyCSR](https://github.com/TechyCSR/OpenCluely)
  — original application foundation.
- [Vysper](https://github.com/varun-singhh/Vysper)
  — upstream UI and architecture inspiration.
- [Ollama](https://ollama.com/)
  — local LLM inference.
- [Qwen](https://github.com/QwenLM)
  — language and multimodal models.
- [OpenAI Whisper](https://github.com/openai/whisper)
  — speech recognition.
- [Electron](https://www.electronjs.org/)
  — cross-platform desktop runtime.
- [Google Gemini](https://ai.google.dev/)
  — cloud-based multimodal intelligence.
- [OpenAI](https://platform.openai.com/)
  — cloud-based language model integration.

Original upstream contributions and copyright notices
remain subject to their respective licenses.

---

## License

OmniLens-AI is distributed under the MIT License.

See the [LICENSE](LICENSE) file for details.

---

## Developer

**Sreytouch Lang**

Software Engineer | Applied AI Engineer | Full-Stack Engineer

- GitHub: https://github.com/sreytouch
- Portfolio: https://sreytouch.github.io/
- Repository: https://github.com/sreytouch/OmniLens-AI

---

<div align="center">

# OmniLens-AI

**See. Listen. Understand. Respond.**

Local-First Intelligence. Multimodal Understanding.
Context-Aware Assistance.

<p>
  <a href="https://github.com/sreytouch/OmniLens-AI">
    <img src="https://img.shields.io/badge/GitHub-OmniLens--AI-111827?style=for-the-badge&logo=github" alt="GitHub Repository" />
  </a>
</p>

Developed and maintained by
<a href="https://github.com/sreytouch">Sreytouch Lang</a>.

</div>
