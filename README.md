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
- Agent Screenplay ou Playwright para captura de tela.
- ElevenLabs com credenciais configuradas para geração da narração.
- Remotion para composição das cenas, animações e renderização do vídeo.
- FFprobe para validação técnica dos metadados do arquivo MP4.

## Fluxo de produção

A skill executa quatro etapas sequenciais definidas em [SKILL.md](skills/product-demo-video/SKILL.md):

1. Preparação. O agente identifica o produto e o público, executa a aplicação localmente, valida ferramentas e credenciais, prepara dados fictícios e monta o storyboard.
2. Aprovação do storyboard. O agente apresenta o storyboard e o plano de produção ao usuário e aguarda confirmação antes de gravar.
3. Execução. O agente grava os fluxos reais da interface, gera o áudio individual de cada cena, monta a composição no Remotion, apresenta uma prévia para aprovação e renderiza o vídeo final em MP4 com resolução padrão de 1920x1080.
4. Verificação de qualidade. O agente revisa a entrega com base em [references/quality-checklist.md](skills/product-demo-video/references/quality-checklist.md) e corrige itens reprovados antes de encerrar.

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
        └── references/
            └── quality-checklist.md
```

## Licença

Licenciado sob a licença MIT. Leia [LICENSE](LICENSE) para os termos completos.
