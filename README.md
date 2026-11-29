# 🐷 Meu Cofrinho — Gestão Financeira Pessoal & Auditoria de Caixa

Uma solução web moderna e responsiva para **Gestão Financeira Pessoal, Controle de Orçamento e Auditoria de Caixa ("Bate-Caixa")**, desenhada com arquitetura **Mobile-First / PWA** e otimizada para uso sincronizado entre Computador (Desktop) e Celular (Smartphone).

---

## 🚀 Principais Funcionalidades

### 1. Lançamento Rápido em &lt; 5 Segundos & Ditado por Voz Inteligente
- **Botão Central Flutuante ("+")** acessível de qualquer página.
- **Lançamento por Voz (Web Speech API):** Fale frases naturais como *"Gastei 25 reais no almoço com débito"* ou *"Recebi 150 no Pix"* para preenchimento e categorização automáticos.
- **Categorização Visual com Tags:** Suporte a múltiplas tags coloridas por lançamento.
- **Segmentação por Meio de Pagamento:** Separação entre o que sai imediatamente da conta corrente (*Pix, Débito, Dinheiro*) e o que acumula na fatura do *Cartão de Crédito*.

### 2. Auditoria de Caixa & Fechamento Mensal ("Bate-Caixa")
- **Conciliação de Saldo:** O sistema calcula o saldo estimado com base nas entradas, custos fixos e gastos avulsos, comparando com o saldo real em conta informado pelo usuário.
- **Detector de Gastos Invisíveis:** Aponta furos de caixa ou pontas soltas causadas por compras não registradas.
- **Raio-X de Gastos por Tag:** Análise comparativa ordenada do maior para o menor custo e comparativo com o mês anterior.
- **Alerta de Gastos "Formiguinha":** Indicador específico que acumula e evidencia o impacto de pequenas compras abaixo de R$ 30,00 no orçamento total.

### 3. Planejamento de Custos Fixos & Metas Financeiras
- **Contas Fixas Exatas:** Controle de vencimentos, assinaturas e parcelamentos restantes.
- **Contas Fixas Variáveis com Provisionamento:** Reserva pelo teto máximo previsto no início do mês e liberação automática de economia quando o valor real da fatura é inferior.
- **Motor de Recomendações:** Sugestões inteligentes de alocação para Reserva de Emergência e regras de provisionamento de rendas extras.

### 4. Importador de Extrato Bancário
- Importação direta de arquivos **CSV** e **OFX** (como extratos de bancos digitais e tradicionais), permitindo reconciliação em lote sem digitação manual.

### 5. Segurança & Acesso Protegido
- Tela de bloqueio por **PIN numérico**, mantendo a sessão segura no dispositivo.
- Autenticação configurável via variável de ambiente (`VITE_APP_PIN`).

---

## 🛠️ Stack Tecnológica

- **Frontend:** React 18, TypeScript, Tailwind CSS, Vite, Lucide Icons, Canvas Confetti.
- **PWA:** Web App Manifest e Service Worker para instalação como aplicativo na tela inicial do smartphone.
- **Backend & Banco de Dados:** PostgreSQL Serverless via **Neon Database** e Vercel Serverless Functions (`api/data.ts`).
- **Persistência Híbrida:** Suporte a armazenamento local (`localStorage`), sincronização em nuvem e exportação/importação de backups em **JSON** e planilhas **CSV**.

---

## 💻 Como Executar Localmente

### Pré-requisitos
- Node.js (versão 18 ou superior)

### Instalação
```bash
# Instalar dependências
npm install

# Iniciar servidor de desenvolvimento local
npm run dev
```

O aplicativo estará disponível em `http://localhost:5173`.

---

## ☁️ Deploy na Vercel

1. Importe o repositório na [Vercel](https://vercel.com).
2. Configure a variável de ambiente:
   - `DATABASE_URL`: String de conexão do seu banco de dados PostgreSQL (ex.: Neon Database).
   - `VITE_APP_PIN` *(opcional)*: PIN de 4 dígitos para acesso ao sistema (padrão: `1306`).
3. Clique em **Deploy**.

---

## 📄 Licença
Distribuído sob a licença MIT. Consulte `LICENSE` para mais informações.
