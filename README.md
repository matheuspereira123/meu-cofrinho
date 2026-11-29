# 🐷 Meu Cofrinho - Gestão Financeira Pessoal & Auditoria de Caixa

Aplicativo web completo de Gestão Financeira Pessoal, Auditoria de Caixa ("Bate-Caixa"), Gestão de Tags, Previsão de Gastos Fixos e Variáveis, e Motor de Recomendação de Aportes para Reserva de Emergência.

Otimizado para funcionar tanto no **Computador (Desktop)** quanto no **Celular (Mobile-First / PWA instalável)**.

---

## 🚀 Como Iniciar no Computador

Basta dar dois cliques no arquivo:
👉 **`INICIAR_MEU_COFRINHO.bat`**

Ou rodar no terminal:
```bash
npm run dev
```
E acessar no navegador: `http://localhost:5173`

---

## 📱 Como Usar no Celular (PWA Nativo)
1. Com o app rodando, acesse pelo navegador do celular o IP da sua máquina na mesma rede Wi-Fi (ex: `http://192.168.x.x:5173`).
2. No menu do Chrome/Safari, toque em **"Adicionar à Tela de Início"** ou **"Instalar Aplicativo"**.
3. O ícone do **Meu Cofrinho** ficará na sua tela inicial como um app nativo, sem barra de navegação.

---

## 💡 Principais Módulos & Recursos

### 1. Lançamento Rápido em &lt; 5 Segundos (Mobile-First)
- Botão central flutuante **"+"** sempre visível no celular e no computador.
- Presets instantâneos para pequenos gastos do dia a dia (ex: *Água R$ 2,50*, *Café R$ 6,00*, *Marmita R$ 25,00*, *Gasolina avulsa*).
- Separação imediata por **Meio de Pagamento**: Pix, Débito, Crédito e Dinheiro (permitindo saber exatamente o que já saiu da conta corrente vs o que está acumulado na fatura do cartão).

### 2. Dados Pré-Carregados no Primeiro Acesso (Seed Inicial)
- **Salário CLT:** R$ 3.000,00 bruto (~R$ 2.747,00 líquido estimado).
- **Contas Fixas Exatas:** Wi-Fi (R$ 100,00), Netflix (R$ 25,90), Internet Celular (R$ 80,00), Disney+ (R$ 29,90), Parcela Notebook (R$ 223,26 com 8 parcelas restantes), Spotify (R$ 23,90).
- **Contas Fixas Variáveis com Provisionamento (Teto):**
  - Energia: Mínimo R$ 200,00 | Máximo R$ 300,00.
  - Gasolina: Mínimo R$ 100,00 | Máximo R$ 250,00.
  - *Regra:* Ao lançar o valor real pago (ex: R$ 230 de energia), a sobra de R$ 70 é liberada automaticamente para investimentos!
- **Meta Pré-configurada:** Reserva de Emergência de 6x Salário Bruto = R$ 18.000,00.
- **Tags Iniciais:** Alimentação / Mercado, Lanche / Marmita, Água / Bebidas, Carro / Manutenção, Saúde / Farmácia, Lazer / Saídas, Compras / Vestuário, Imprevistos, Renda Extra.

### 3. Fechamento de Mês & Bate-Caixa ("Meu Contador Virtual")
- **Conciliação Inteligente:** O sistema calcula o saldo estimado e compara com o valor real digitado na sua conta.
- **Detecção de Gastos Invisíveis:** Aponta com precisão quando há pontas soltas ou furos no caixa.
- **Raio-X de Gargalos:** Gráfico ordenado de tags com comparativo em relação ao mês anterior e percentual de impacto no salário.
- **Gastos "Formiguinha":** Alerta especial que agrupa todas as compras abaixo de R$ 30,00 e mostra o dano acumulado.
- **Motor de Recomendação:**
  - Orienta 100% dos aportes em Tesouro Selic / CDB 100% CDI enquanto a Reserva de Emergência não atingir 100%.
  - Regra 80/20 para 13º salário e receitas extras (80% para reserva e 20% livre).

### 4. Importador de Extrato Bancário (CSV / OFX)
- Arraste ou selecione o extrato do seu banco (ex: Nubank, Itaú, Inter, Bradesco) para lançar dezenas de compras de uma vez só.

### 5. Sincronização em Nuvem Gratuita (Supabase) + Backup
- Funciona 100% offline via `localStorage`.
- Conexão nativa e gratuita ao **Supabase (PostgreSQL Free Tier)** via URL e Anon Key.
- Exportação e importação de backups completos em **.JSON** e planilhas em **.CSV**.
