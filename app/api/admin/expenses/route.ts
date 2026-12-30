// app/api/admin/expenses/route.ts
// Sistema Inmunológico — Hardened: JWT-only auth (coach or admin required)
import { NextResponse } from "next/server";
import { getStoredExpenses, saveExpense, deleteExpense } from "@/lib/expensesStorage";
import { evaluarSeguridadPeticion } from "@/lib/lobo-centinela-guard";
import { verifyCoachOrAdmin } from "@/lib/security/verifySession";

export async function GET(req: Request) {
  try {
    const ip = req.headers.get("x-forwarded-for")?.split(",")[0] || "127.0.0.1";
    const sec = await evaluarSeguridadPeticion({
      ipAddress: ip,
      actionTarget: "admin_expenses_get",
      payloadContent: ""
    });
    if (!sec.seguro) {
      return NextResponse.json({ error: sec.razon }, { status: 403 });
    }

    // Require verified Coach, Head Coach, or Master HQ session
    const session = await verifyCoachOrAdmin();
    if (!session) {
      return NextResponse.json(
        { error: "Acceso no autorizado al control de gastos operativos." },
        { status: 401 }
      );
    }

    const expenses = await getStoredExpenses();
    return NextResponse.json({ success: true, expenses });
  } catch (error: any) {
    return NextResponse.json({ error: error?.message || "Error al leer gastos" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const ip = req.headers.get("x-forwarded-for")?.split(",")[0] || "127.0.0.1";
    const body = await req.json();

    const sec = await evaluarSeguridadPeticion({
      ipAddress: ip,
      actionTarget: "admin_expenses_post",
      payloadContent: body
    });
    if (!sec.seguro) {
      return NextResponse.json({ error: sec.razon, code: sec.codigoBloqueo }, { status: 403 });
    }

    // Require verified Coach, Head Coach, or Master HQ session
    const session = await verifyCoachOrAdmin();
    if (!session) {
      return NextResponse.json(
        { error: "Acceso no autorizado al registro de gastos operativos." },
        { status: 401 }
      );
    }

    const { concept, amount, category, expense_date, payment_method, notes } = body;

    if (!concept || amount === undefined) {
      return NextResponse.json({ error: "concept y amount son obligatorios" }, { status: 400 });
    }

    const saved = await saveExpense({
      concept,
      amount,
      category,
      expense_date,
      payment_method,
      notes,
    });

    return NextResponse.json({ success: true, expense: saved });
  } catch (error: any) {
    return NextResponse.json({ error: error?.message || "Error al guardar gasto" }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const ip = req.headers.get("x-forwarded-for")?.split(",")[0] || "127.0.0.1";
    const body = await req.json();

    const sec = await evaluarSeguridadPeticion({
      ipAddress: ip,
      actionTarget: "admin_expenses_delete",
      payloadContent: body
    });
    if (!sec.seguro) {
      return NextResponse.json({ error: sec.razon, code: sec.codigoBloqueo }, { status: 403 });
    }

    // Require verified Coach, Head Coach, or Master HQ session
    const session = await verifyCoachOrAdmin();
    if (!session) {
      return NextResponse.json(
        { error: "Acceso no autorizado para eliminar gastos." },
        { status: 401 }
      );
    }

    const { expense_id } = body;

    if (!expense_id) {
      return NextResponse.json({ error: "expense_id es obligatorio" }, { status: 400 });
    }

    await deleteExpense(expense_id);
    return NextResponse.json({ success: true, message: "Gasto eliminado exitosamente" });
  } catch (error: any) {
    return NextResponse.json({ error: error?.message || "Error al eliminar gasto" }, { status: 500 });
  }
}
