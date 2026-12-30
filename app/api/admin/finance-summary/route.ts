// app/api/admin/finance-summary/route.ts
// Sistema Inmunológico — Hardened: JWT-only auth (Master HQ or Head Coach)
import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { verifyCoachOrAdmin } from "@/lib/security/verifySession";

function getServiceSupabase() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );
}

export async function GET(req: Request) {
  try {
    // JWT-only: must be verified coach, head_coach, superadmin, or master_hq session
    const session = await verifyCoachOrAdmin();
    if (!session) {
      return NextResponse.json(
        { error: "ACCESO DENEGADO (ECC-FINANCE-403): Solo SuperAdmin y Head Coach pueden consultar el resumen financiero global." },
        { status: 403 }
      );
    }

    const supabase = getServiceSupabase();
    const url = new URL(req.url);
    const monthOffset = parseInt(url.searchParams.get("monthOffset") || "0", 10);

    // 1. Intento de ejecución mediante RPC nativa en Supabase
    const { data: rpcData, error: rpcError } = await supabase.rpc(
      "rpc_get_academy_monthly_balance",
      { p_month_offset: monthOffset }
    );

    if (!rpcError && rpcData) {
      return NextResponse.json({ success: true, source: "rpc", data: rpcData });
    }

    // 2. Fallback calculado en TypeScript con alta precisión ECC si la RPC aún no se ejecutó en SQL Editor
    const now = new Date();
    const targetDate = new Date(now.getFullYear(), now.getMonth() + monthOffset, 1);
    const startMonth = new Date(targetDate.getFullYear(), targetDate.getMonth(), 1).toISOString();
    const endMonth = new Date(targetDate.getFullYear(), targetDate.getMonth() + 1, 1).toISOString();
    const todayStr = now.toISOString().split("T")[0];

    // Consultar transacciones del periodo
    const { data: txList } = await supabase
      .from("payment_transactions_history")
      .select("id, amount_paid, payment_method, membership_tier, concept, transaction_date, created_at")
      .gte("created_at", startMonth)
      .lt("created_at", endMonth);

    // Consultar todos los perfiles con adeudo
    const { data: profiles } = await supabase
      .from("profiles")
      .select("id, full_name, current_debt_amount, financial_status, role")
      .in("role", ["student", "alumno"]);

    const transactions = txList || [];
    const students = profiles || [];

    let totalMonthlyRevenue = 0;
    let revClass50 = 0;
    let revPro99 = 0;
    let revElite149 = 0;
    let todayRevenue = 0;
    let cashInHand = 0;
    let digitalTransfers = 0;

    for (const t of transactions) {
      const amt = Number(t.amount_paid) || 0;
      totalMonthlyRevenue += amt;

      const isClass = t.membership_tier === "cuota_clase_50" || amt === 50 || (!t.membership_tier && amt < 99);
      const isPro = t.membership_tier === "plan_pro_99" || amt === 99 || (t.concept && t.concept.toLowerCase().includes("pro"));
      const isElite = t.membership_tier === "pack_familiar_elite_149" || amt === 149 || (t.concept && (t.concept.toLowerCase().includes("elite") || t.concept.toLowerCase().includes("familiar")));

      if (isPro) revPro99 += amt;
      else if (isElite) revElite149 += amt;
      else revClass50 += amt;

      const method = (t.payment_method || "").toLowerCase();
      if (method.includes("efectivo")) {
        cashInHand += amt;
      } else {
        digitalTransfers += amt;
      }

      const txDate = t.transaction_date || (t.created_at ? t.created_at.split("T")[0] : "");
      if (txDate === todayStr) {
        todayRevenue += amt;
      }
    }

    const totalReceivable = students.reduce((sum, s) => sum + (Number(s.current_debt_amount) || 0), 0);
    const debtorsCount = students.filter((s) => (Number(s.current_debt_amount) || 0) > 0).length;

    const summary = {
      period: `${targetDate.getFullYear()}-${String(targetDate.getMonth() + 1).padStart(2, "0")}`,
      period_label: targetDate.toLocaleDateString("es-MX", { month: "long", year: "numeric" }),
      total_monthly_revenue: totalMonthlyRevenue,
      today_revenue: todayRevenue,
      total_receivable: totalReceivable,
      debtors_count: debtorsCount,
      transactions_count: transactions.length,
      breakdown_by_tier: {
        cuota_clase_50: revClass50,
        plan_pro_99: revPro99,
        pack_familiar_elite_149: revElite149,
      },
      breakdown_by_method: {
        cash_in_hand: cashInHand,
        digital_transfers: digitalTransfers,
      },
      calculated_at: new Date().toISOString(),
    };

    return NextResponse.json({ success: true, source: "ecc_engine", data: summary });
  } catch (error: any) {
    return NextResponse.json(
      { error: error?.message || "Error al procesar el resumen financiero ECC." },
      { status: 500 }
    );
  }
}
