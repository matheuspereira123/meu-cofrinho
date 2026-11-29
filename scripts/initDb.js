import { neon } from '@neondatabase/serverless';

const connectionString =
  'postgresql://neondb_owner:npg_kobfSA7VB9cg@ep-snowy-frog-b6vkhgrp-pooler.c-2.sa-east-1.aws.neon.tech/neondb?sslmode=require&channel_binding=require';

async function ensureTablesAndSeed(sql) {
  // 1. Tabela de Tags
  await sql`
    CREATE TABLE IF NOT EXISTS tags (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      color TEXT NOT NULL,
      icon TEXT,
      is_custom BOOLEAN DEFAULT false,
      created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
    );
  `;

  // 2. Tabela de Rendas
  await sql`
    CREATE TABLE IF NOT EXISTS income_sources (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      gross_amount NUMERIC NOT NULL,
      net_amount NUMERIC NOT NULL,
      type TEXT NOT NULL,
      frequency TEXT DEFAULT 'monthly',
      active BOOLEAN DEFAULT true,
      created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
    );
  `;

  // 3. Tabela de Contas Fixas Exatas
  await sql`
    CREATE TABLE IF NOT EXISTS exact_fixed_expenses (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      amount NUMERIC NOT NULL,
      due_day INT NOT NULL,
      remaining_installments INT,
      is_paid BOOLEAN DEFAULT false,
      category_tag_id TEXT,
      created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
    );
  `;

  // 4. Tabela de Contas Fixas Variáveis
  await sql`
    CREATE TABLE IF NOT EXISTS variable_fixed_expenses (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      min_amount NUMERIC NOT NULL,
      max_amount NUMERIC NOT NULL,
      actual_amount NUMERIC,
      due_day INT NOT NULL,
      category_tag_id TEXT,
      created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
    );
  `;

  // 5. Tabela de Metas & Reserva de Emergência
  await sql`
    CREATE TABLE IF NOT EXISTS financial_goals (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      target_rule TEXT NOT NULL,
      multiplier NUMERIC NOT NULL,
      manual_target_amount NUMERIC,
      current_balance NUMERIC NOT NULL DEFAULT 0,
      category TEXT DEFAULT 'emergency',
      notes TEXT,
      created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
    );
  `;

  // 6. Tabela de Transações Avulsas
  await sql`
    CREATE TABLE IF NOT EXISTS transactions (
      id TEXT PRIMARY KEY,
      description TEXT NOT NULL,
      amount NUMERIC NOT NULL,
      type TEXT NOT NULL,
      date TEXT NOT NULL,
      payment_method TEXT NOT NULL,
      tag_ids TEXT[] DEFAULT '{}',
      created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
    );
  `;

  // 7. Tabela de Auditorias / Fechamentos Mensais
  await sql`
    CREATE TABLE IF NOT EXISTS monthly_audits (
      month_key TEXT PRIMARY KEY,
      real_wallet_balance NUMERIC NOT NULL,
      notes TEXT,
      closed_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
    );
  `;

  // SEED INICIAL SE O BANCO ESTIVER VAZIO
  const existingIncomes = await sql`SELECT count(*) FROM income_sources;`;
  const count = parseInt(existingIncomes[0].count, 10);

  if (count === 0) {
    const initialTags = [
      { id: 'tag-1', name: 'Alimentação / Mercado', color: '#10b981', icon: 'ShoppingCart' },
      { id: 'tag-2', name: 'Lanche / Marmita', color: '#f59e0b', icon: 'Utensils' },
      { id: 'tag-3', name: 'Água / Bebidas', color: '#06b6d4', icon: 'Coffee' },
      { id: 'tag-4', name: 'Carro / Manutenção', color: '#6366f1', icon: 'Car' },
      { id: 'tag-5', name: 'Saúde / Farmácia', color: '#ef4444', icon: 'HeartPulse' },
      { id: 'tag-6', name: 'Lazer / Saídas', color: '#ec4899', icon: 'PartyPopper' },
      { id: 'tag-7', name: 'Compras / Vestuário', color: '#8b5cf6', icon: 'ShoppingBag' },
      { id: 'tag-8', name: 'Imprevistos', color: '#f97316', icon: 'AlertTriangle' },
      { id: 'tag-9', name: 'Renda Extra', color: '#14b8a6', icon: 'BadgeDollarSign' },
    ];

    for (const t of initialTags) {
      await sql`
        INSERT INTO tags (id, name, color, icon, is_custom)
        VALUES (${t.id}, ${t.name}, ${t.color}, ${t.icon}, false)
        ON CONFLICT (id) DO NOTHING;
      `;
    }

    await sql`
      INSERT INTO income_sources (id, name, gross_amount, net_amount, type, frequency, active)
      VALUES ('inc-1', 'Salário CLT Principal', 3000.00, 2747.00, 'CLT', 'monthly', true)
      ON CONFLICT (id) DO NOTHING;
    `;

    const initialExact = [
      { id: 'fix-1', name: 'Wi-Fi', amount: 100.0, due_day: 10 },
      { id: 'fix-2', name: 'Netflix', amount: 25.9, due_day: 15 },
      { id: 'fix-3', name: 'Internet Celular', amount: 80.0, due_day: 10 },
      { id: 'fix-4', name: 'Disney+', amount: 29.9, due_day: 20 },
      { id: 'fix-5', name: 'Parcela Notebook', amount: 223.26, due_day: 5, remaining_installments: 8 },
      { id: 'fix-6', name: 'Spotify', amount: 23.9, due_day: 22 },
    ];

    for (const e of initialExact) {
      await sql`
        INSERT INTO exact_fixed_expenses (id, name, amount, due_day, remaining_installments, is_paid)
        VALUES (${e.id}, ${e.name}, ${e.amount}, ${e.due_day}, ${e.remaining_installments || null}, false)
        ON CONFLICT (id) DO NOTHING;
      `;
    }

    const initialVariable = [
      { id: 'var-1', name: 'Energia', min_amount: 200.0, max_amount: 300.0, due_day: 15 },
      { id: 'var-2', name: 'Gasolina', min_amount: 100.0, max_amount: 250.0, due_day: 25 },
    ];

    for (const v of initialVariable) {
      await sql`
        INSERT INTO variable_fixed_expenses (id, name, min_amount, max_amount, due_day)
        VALUES (${v.id}, ${v.name}, ${v.min_amount}, ${v.max_amount}, ${v.due_day})
        ON CONFLICT (id) DO NOTHING;
      `;
    }

    await sql`
      INSERT INTO financial_goals (id, name, target_rule, multiplier, manual_target_amount, current_balance, category, notes)
      VALUES (
        'goal-1',
        'Reserva de Emergência',
        'NxSalarioBruto',
        6,
        18000.00,
        0.00,
        'emergency',
        '6 meses de salário bruto em liquidez diária (Tesouro Selic / CDB 100% CDI)'
      )
      ON CONFLICT (id) DO NOTHING;
    `;

    const today = new Date().toISOString().split('T')[0];
    await sql`
      INSERT INTO transactions (id, description, amount, type, date, payment_method, tag_ids)
      VALUES 
        ('tx-1', 'Água mineral com gás', 2.50, 'expense', ${today}, 'Pix', ARRAY['tag-3']),
        ('tx-2', 'Marmita almoço executivo', 24.90, 'expense', ${today}, 'Débito', ARRAY['tag-2'])
      ON CONFLICT (id) DO NOTHING;
    `;
  }
}

async function main() {
  console.log('Conectando ao banco Neon PostgreSQL...');
  const sql = neon(connectionString);
  const version = await sql`SELECT version();`;
  console.log('Versão do PostgreSQL no Neon:', version[0].version);

  console.log('Criando tabelas e aplicando seed inicial...');
  await ensureTablesAndSeed(sql);
  console.log('Tabelas verificadas com sucesso!');

  const tags = await sql`SELECT count(*) FROM tags;`;
  const incomes = await sql`SELECT count(*) FROM income_sources;`;
  const exact = await sql`SELECT count(*) FROM exact_fixed_expenses;`;
  const variable = await sql`SELECT count(*) FROM variable_fixed_expenses;`;
  const goals = await sql`SELECT count(*) FROM financial_goals;`;
  const txs = await sql`SELECT count(*) FROM transactions;`;

  console.log('\n--- Status do Banco Neon ---');
  console.log('✅ Tags:', tags[0].count);
  console.log('✅ Fontes de Renda:', incomes[0].count);
  console.log('✅ Contas Fixas Exatas:', exact[0].count);
  console.log('✅ Contas Fixas Variáveis:', variable[0].count);
  console.log('✅ Metas Financeiras:', goals[0].count);
  console.log('✅ Lançamentos Avulsos:', txs[0].count);
}

main().catch(console.error);
