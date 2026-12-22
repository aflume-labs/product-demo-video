# product-demo-video

Skill para agentes de IA que produz vídeos de demonstração, apresentação e lançamento de produtos de software a partir da aplicação real. A skill combina gravação de tela, narração em áudio e composição em Remotion, e segue a [especificação Agent Skills](https://agentskills.io/specification).

## Instalação

Instale a skill no projeto atual com a CLI do [skills.sh](https://skills.sh):

```bash
npx skills add aflume-labs/product-demo-video
```

Para instalar globalmente para todos os projetos, passe `-g`:

```bash
npx skills add aflume-labs/product-demo-video -g
```

Para executar a skill uma vez sem instalar, passe o agente desejado em `--agent`:

```bash
npx skills use aflume-labs/product-demo-video@product-demo-video --agent claude-code
```

## Requisitos

O ambiente precisa atender aos requisitos abaixo para executar o fluxo completo:

- Código-fonte da aplicação disponível e rodando localmente.
- Node.js e Python 3 para os scripts auxiliares da skill.
- Agent Screenplay ou Playwright para captura de tela.
- ElevenLabs com credenciais configuradas para geração da narração.
- Remotion para composição das cenas, animações e renderização do vídeo.
- FFmpeg e FFprobe no `PATH` ou no pacote `@remotion/compositor-*` para transcodificação e validação técnica de áudio e vídeo.

## Fluxo de produção

A skill executa quatro etapas sequenciais definidas em [SKILL.md](skills/product-demo-video/SKILL.md):

1. Preparação. O agente identifica o produto e o público, executa a aplicação localmente, valida ferramentas e credenciais, prepara dados fictícios e monta o storyboard.
2. Aprovação do storyboard. O agente apresenta o storyboard e o plano de produção ao usuário e aguarda confirmação antes de gravar.
3. Execução. O agente grava os fluxos reais da interface, faz audição de vozes e gera a narração por cena, monta a composição no Remotion, apresenta uma prévia para aprovação e renderiza o vídeo final em MP4 com resolução padrão de 1920x1080.
4. Verificação de qualidade. O agente executa [probe-media.py](skills/product-demo-video/scripts/probe-media.py) nos áudios e no vídeo final, revisa cada item de [quality-checklist.md](skills/product-demo-video/references/quality-checklist.md) e corrige itens reprovados antes de encerrar.

## Recursos incluídos

A skill inclui scripts, utilitários e checklist prontos para uso pelo agente:

- [scripts/playwright-cursor.mjs](skills/product-demo-video/scripts/playwright-cursor.mjs). Injeta cursor SVG com clique discreto em gravações Playwright e transcodifica WebM para MP4 H.264 compatível com Remotion.
- [scripts/elevenlabs-voice.mjs](skills/product-demo-video/scripts/elevenlabs-voice.mjs). Faz audição comparativa de vozes (`audition`) e gera os áudios finais por cena com request stitching (`generate`).
- [scripts/probe-media.py](skills/product-demo-video/scripts/probe-media.py). Valida metadados, decodificação integral de frames (`--count-frames`), RMS ativo, pico e piso de ruído via FFmpeg e FFprobe.
- [assets/remotion/camera.ts](skills/product-demo-video/assets/remotion/camera.ts). Utilitário neutro de câmera para Remotion com zoom e pan suaves e clamp automático de bordas.
- [references/quality-checklist.md](skills/product-demo-video/references/quality-checklist.md). Lista de critérios obrigatórios de qualidade e formato do relatório final.

## Entregáveis

Ao final da execução, o agente entrega os arquivos abaixo:

- Código-fonte da composição Remotion.
- Arquivos originais de captura de tela.
- Áudios individuais de cada cena.
- Storyboard e roteiro aprovados.
- Vídeo final renderizado em MP4.
- Instruções para reprodução e nova renderização.

## Estrutura do repositório

```text
.
├── .gitignore
├── LICENSE
├── README.md
└── skills/
    └── product-demo-video/
        ├── SKILL.md
        ├── assets/
        │   └── remotion/
        │       └── camera.ts
        ├── references/
        │   └── quality-checklist.md
        └── scripts/
            ├── elevenlabs-voice.mjs
            ├── playwright-cursor.mjs
            └── probe-media.py
```

## Licença

Licenciado sob a licença MIT. Leia [LICENSE](LICENSE) para os termos completos.
