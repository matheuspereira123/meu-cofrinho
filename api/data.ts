import type { VercelRequest, VercelResponse } from '@vercel/node';
import { getDb, ensureTablesAndSeed } from './_db.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  try {
    // CORS Headers
    res.setHeader('Access-Control-Allow-Credentials', 'true');
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,PATCH,DELETE,POST,PUT');
    res.setHeader(
      'Access-Control-Allow-Headers',
      'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version'
    );

    if (req.method === 'OPTIONS') {
      return res.status(200).end();
    }

    const sql = getDb();

    // Garante schema e seed
    await ensureTablesAndSeed(sql);

    if (req.method === 'GET') {
      const [
        incomeSources,
        exactFixedExpenses,
        variableFixedExpenses,
        financialGoals,
        tags,
        transactions,
        audits,
        appSettings,
      ] = await Promise.all([
        sql`SELECT * FROM income_sources ORDER BY created_at ASC;`,
        sql`SELECT * FROM exact_fixed_expenses ORDER BY due_day ASC;`,
        sql`SELECT * FROM variable_fixed_expenses ORDER BY due_day ASC;`,
        sql`SELECT * FROM financial_goals ORDER BY created_at ASC;`,
        sql`SELECT * FROM tags ORDER BY created_at ASC;`,
        sql`SELECT * FROM transactions ORDER BY date DESC, created_at DESC;`,
        sql`SELECT * FROM monthly_audits;`,
        sql`SELECT * FROM app_settings;`,
      ]);

      const auditsRecord: Record<string, any> = {};
      audits.forEach((a: any) => {
        auditsRecord[a.month_key] = {
          monthKey: a.month_key,
          realWalletBalance: parseFloat(a.real_wallet_balance),
          notes: a.notes,
          closedAt: a.closed_at,
        };
      });

      const marcoZeroRow = appSettings.find((s: any) => s.key === 'marco_zero');
      const marcoZero = marcoZeroRow ? marcoZeroRow.value : undefined;

      return res.status(200).json({
        success: true,
        data: {
          incomeSources: incomeSources.map((i: any) => ({
            id: i.id,
            name: i.name,
            grossAmount: parseFloat(i.gross_amount),
            netAmount: parseFloat(i.net_amount),
            type: i.type,
            frequency: i.frequency,
            active: i.active,
          })),
          exactFixedExpenses: exactFixedExpenses.map((e: any) => ({
            id: e.id,
            name: e.name,
            amount: parseFloat(e.amount),
            dueDay: e.due_day,
            remainingInstallments: e.remaining_installments,
            isPaid: e.is_paid,
            categoryTagId: e.category_tag_id,
          })),
          variableFixedExpenses: variableFixedExpenses.map((v: any) => ({
            id: v.id,
            name: v.name,
            minAmount: parseFloat(v.min_amount),
            maxAmount: parseFloat(v.max_amount),
            actualAmount: v.actual_amount !== null ? parseFloat(v.actual_amount) : undefined,
            dueDay: v.due_day,
            categoryTagId: v.category_tag_id,
          })),
          goals: financialGoals.map((g: any) => ({
            id: g.id,
            name: g.name,
            targetRule: g.target_rule,
            multiplier: parseFloat(g.multiplier),
            manualTargetAmount: g.manual_target_amount ? parseFloat(g.manual_target_amount) : undefined,
            currentBalance: parseFloat(g.current_balance),
            category: g.category,
            notes: g.notes,
          })),
          tags: tags.map((t: any) => ({
            id: t.id,
            name: t.name,
            color: t.color,
            icon: t.icon,
            isCustom: t.is_custom,
          })),
          transactions: transactions.map((t: any) => ({
            id: t.id,
            description: t.description,
            amount: parseFloat(t.amount),
            type: t.type,
            date: t.date,
            paymentMethod: t.payment_method,
            tagIds: t.tag_ids || [],
            createdAt: t.created_at,
          })),
          audits: auditsRecord,
          marcoZero,
        },
      });
    }

    if (req.method === 'POST') {
      let body = req.body;
      if (typeof body === 'string') {
        try {
          body = JSON.parse(body);
        } catch {
          body = {};
        }
      }
      body = body || {};

      // Ações atômicas (exclusões e Reset Marco Zero)
      if (body.action === 'delete_transaction' && body.id) {
        await sql`DELETE FROM transactions WHERE id = ${String(body.id)};`;
        return res.status(200).json({ success: true, message: 'Transação removida do Neon.' });
      }

      if (body.action === 'delete_goal' && body.id) {
        await sql`DELETE FROM financial_goals WHERE id = ${String(body.id)};`;
        return res.status(200).json({ success: true, message: 'Caixinha/Meta removida do Neon.' });
      }

      if (body.action === 'delete_tag' && body.id) {
        await sql`DELETE FROM tags WHERE id = ${String(body.id)};`;
        return res.status(200).json({ success: true, message: 'Tag removida do Neon.' });
      }

      if (body.action === 'marco_zero_reset') {
        await sql`DELETE FROM transactions;`;
        await sql`DELETE FROM monthly_audits;`;

        if (body.marcoZero) {
          await sql`
            INSERT INTO app_settings (key, value, updated_at)
            VALUES ('marco_zero', ${JSON.stringify(body.marcoZero)}::jsonb, CURRENT_TIMESTAMP)
            ON CONFLICT (key) DO UPDATE SET
              value = EXCLUDED.value,
              updated_at = CURRENT_TIMESTAMP;
          `;
        }

        if (Array.isArray(body.goals)) {
          await sql`DELETE FROM financial_goals;`;
          for (const g of body.goals) {
            await sql`
              INSERT INTO financial_goals (id, name, target_rule, multiplier, manual_target_amount, current_balance, category, notes)
              VALUES (${g.id}, ${g.name}, ${g.targetRule}, ${g.multiplier}, ${g.manualTargetAmount || null}, ${g.currentBalance}, ${g.category}, ${g.notes || null});
            `;
          }
        }

        if (Array.isArray(body.exactFixedExpenses)) {
          for (const e of body.exactFixedExpenses) {
            await sql`
              UPDATE exact_fixed_expenses SET is_paid = ${e.isPaid || false} WHERE id = ${e.id};
            `;
          }
        }

        if (Array.isArray(body.variableFixedExpenses)) {
          for (const v of body.variableFixedExpenses) {
            await sql`
              UPDATE variable_fixed_expenses SET actual_amount = ${v.actualAmount ?? null} WHERE id = ${v.id};
            `;
          }
        }

        return res.status(200).json({ success: true, message: 'Marco Zero aplicado no Neon com sucesso!' });
      }

      const {
        incomeSources,
        exactFixedExpenses,
        variableFixedExpenses,
        goals,
        tags,
        transactions,
        audits,
        marcoZero,
      } = body;

      if (tags && Array.isArray(tags)) {
        for (const t of tags) {
          await sql`
            INSERT INTO tags (id, name, color, icon, is_custom)
            VALUES (${t.id}, ${t.name}, ${t.color}, ${t.icon || null}, ${t.isCustom || false})
            ON CONFLICT (id) DO UPDATE SET
              name = EXCLUDED.name,
              color = EXCLUDED.color,
              icon = EXCLUDED.icon;
          `;
        }
      }

      if (incomeSources && Array.isArray(incomeSources)) {
        for (const i of incomeSources) {
          await sql`
            INSERT INTO income_sources (id, name, gross_amount, net_amount, type, frequency, active)
            VALUES (${i.id}, ${i.name}, ${i.grossAmount}, ${i.netAmount}, ${i.type}, ${i.frequency}, ${i.active})
            ON CONFLICT (id) DO UPDATE SET
              name = EXCLUDED.name,
              gross_amount = EXCLUDED.gross_amount,
              net_amount = EXCLUDED.net_amount,
              type = EXCLUDED.type,
              active = EXCLUDED.active;
          `;
        }
      }

      if (exactFixedExpenses && Array.isArray(exactFixedExpenses)) {
        for (const e of exactFixedExpenses) {
          await sql`
            INSERT INTO exact_fixed_expenses (id, name, amount, due_day, remaining_installments, is_paid)
            VALUES (${e.id}, ${e.name}, ${e.amount}, ${e.dueDay}, ${e.remainingInstallments || null}, ${e.isPaid || false})
            ON CONFLICT (id) DO UPDATE SET
              name = EXCLUDED.name,
              amount = EXCLUDED.amount,
              due_day = EXCLUDED.due_day,
              remaining_installments = EXCLUDED.remaining_installments,
              is_paid = EXCLUDED.is_paid;
          `;
        }
      }

      if (variableFixedExpenses && Array.isArray(variableFixedExpenses)) {
        for (const v of variableFixedExpenses) {
          await sql`
            INSERT INTO variable_fixed_expenses (id, name, min_amount, max_amount, actual_amount, due_day)
            VALUES (${v.id}, ${v.name}, ${v.minAmount}, ${v.maxAmount}, ${v.actualAmount || null}, ${v.dueDay})
            ON CONFLICT (id) DO UPDATE SET
              name = EXCLUDED.name,
              min_amount = EXCLUDED.min_amount,
              max_amount = EXCLUDED.max_amount,
              actual_amount = EXCLUDED.actual_amount,
              due_day = EXCLUDED.due_day;
          `;
        }
      }

      if (goals && Array.isArray(goals)) {
        for (const g of goals) {
          await sql`
            INSERT INTO financial_goals (id, name, target_rule, multiplier, manual_target_amount, current_balance, category, notes)
            VALUES (${g.id}, ${g.name}, ${g.targetRule}, ${g.multiplier}, ${g.manualTargetAmount || null}, ${g.currentBalance}, ${g.category}, ${g.notes || null})
            ON CONFLICT (id) DO UPDATE SET
              name = EXCLUDED.name,
              target_rule = EXCLUDED.target_rule,
              multiplier = EXCLUDED.multiplier,
              manual_target_amount = EXCLUDED.manual_target_amount,
              current_balance = EXCLUDED.current_balance,
              notes = EXCLUDED.notes;
          `;
        }
      }

      if (transactions && Array.isArray(transactions)) {
        for (const t of transactions) {
          await sql`
            INSERT INTO transactions (id, description, amount, type, date, payment_method, tag_ids)
            VALUES (${t.id}, ${t.description}, ${t.amount}, ${t.type}, ${t.date}, ${t.paymentMethod}, ${t.tagIds || []})
            ON CONFLICT (id) DO UPDATE SET
              description = EXCLUDED.description,
              amount = EXCLUDED.amount,
              type = EXCLUDED.type,
              date = EXCLUDED.date,
              payment_method = EXCLUDED.payment_method,
              tag_ids = EXCLUDED.tag_ids;
          `;
        }
      }

      if (audits && typeof audits === 'object') {
        for (const [monthKey, a] of Object.entries(audits) as [string, any][]) {
          await sql`
            INSERT INTO monthly_audits (month_key, real_wallet_balance, notes, closed_at)
            VALUES (${monthKey}, ${a.realWalletBalance}, ${a.notes || null}, ${a.closedAt || new Date().toISOString()})
            ON CONFLICT (month_key) DO UPDATE SET
              real_wallet_balance = EXCLUDED.real_wallet_balance,
              notes = EXCLUDED.notes,
              closed_at = EXCLUDED.closed_at;
          `;
        }
      }

      if (marcoZero && typeof marcoZero === 'object') {
        await sql`
          INSERT INTO app_settings (key, value, updated_at)
          VALUES ('marco_zero', ${JSON.stringify(marcoZero)}::jsonb, CURRENT_TIMESTAMP)
          ON CONFLICT (key) DO UPDATE SET
            value = EXCLUDED.value,
            updated_at = CURRENT_TIMESTAMP;
        `;
      }

      return res.status(200).json({ success: true, message: 'Dados salvos no Neon PostgreSQL com sucesso!' });
    }

    return res.status(405).json({ success: false, error: 'Method Not Allowed' });
  } catch (error: any) {
    console.error('API /api/data Error:', error);
    return res.status(500).json({ success: false, error: String(error?.message || error) });
  }
}
