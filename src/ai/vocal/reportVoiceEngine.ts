/**
 * Wild Wolves CDMX (Carmen Serdán OS)
 * Organ 7: Vocal & Nervous Expression System — WhatsApp & Spanish Reports
 * Direct Parent WhatsApp Links, Shot Reports, Payment Receipts & Coach Upgrade
 */

export class VocalReportEngine {
  private static readonly COACH_WHATSAPP_NUMBER = '5215500000000'; // Target contact

  /**
   * Generates a Mexican Spanish 1-Tap WhatsApp link for Weekly Parent Reports
   */
  public static createWeeklyParentReportUrl(data: {
    athleteName: string;
    sessionsAttended: number;
    jumpGainCm: number;
    shootingPct: number;
    strengthsES: string;
  }): string {
    const text = 
      `🐺 *REPORTE SEMANAL WILD WOLVES BASKETBALL*\n` +
      `📍 *Deportivo Carmen Serdán, CDMX*\n\n` +
      `Estimado Padre / Tutor,\n` +
      `Compartimos el progreso verificado de *${data.athleteName}* esta semana:\n\n` +
      `📅 *Asistencia:* ${data.sessionsAttended} sesiones completadas al 100%\n` +
      `⚡ *Salto Vertical:* ${data.jumpGainCm > 0 ? `+${data.jumpGainCm} cm de ganancia` : 'Consolidando base técnica'}\n` +
      `🎯 *Efectividad de Tiro:* ${data.shootingPct}% en duela\n` +
      `💪 *Aspecto destacado:* ${data.strengthsES}\n\n` +
      `Seguimos formando atletas completos con disciplina y carácter. ¡Nos vemos en el próximo entreno!`;

    return `https://wa.me/?text=${encodeURIComponent(text)}`;
  }

  /**
   * Generates a 1-Tap Training Shot Execution Report WhatsApp URL
   */
  public static createShotExecutionReportUrl(data: {
    athleteName: string;
    totalShots: number;
    makes: number;
    pct: number;
    variantNameES: string;
    fixNoteES: string;
  }): string {
    const text =
      `🎯 *REPORTE DE TIRO WILD WOLVES OS*\n` +
      `Atleta: *${data.athleteName}*\n\n` +
      `📊 *Volumen:* ${data.makes}/${data.totalShots} encestados (${data.pct}%)\n` +
      `🏀 *Variante:* ${data.variantNameES}\n` +
      `🔧 *Ajuste Técnico:* ${data.fixNoteES}\n\n` +
      `_Medición realizada con Visión IA en Carmen Serdán._`;

    return `https://wa.me/?text=${encodeURIComponent(text)}`;
  }

  /**
   * Generates an official payment receipt WhatsApp message
   */
  public static createPaymentReceiptUrl(data: {
    athleteName: string;
    concept: string;
    amountMxn: number;
    method: string;
    receiptDate: string;
  }): string {
    const text =
      `🐺 *RECIBO OFICIAL DE PAGO — WILD WOLVES CDMX*\n\n` +
      `Atleta: *${data.athleteName}*\n` +
      `Concepto: *${data.concept}*\n` +
      `Monto: *$${data.amountMxn} MXN*\n` +
      `Método: *${data.method.toUpperCase()}*\n` +
      `Fecha: *${data.receiptDate}*\n\n` +
      `Gracias por formar parte de la manada Wild Wolves.`;

    return `https://wa.me/?text=${encodeURIComponent(text)}`;
  }

  /**
   * External user upgrade inquiry directly to Ricardo Sánchez
   */
  public static createCoachContactInquiryUrl(athleteName: string, referralCode?: string): string {
    const text =
      `Hola Coach Ricardo Sánchez, soy *${athleteName}* y estoy usando la app de Wild Wolves.` +
      (referralCode ? ` Vengo recomendado con el código *${referralCode}*.` : '') +
      ` Me interesa activar mi plan PRO y consultar las clases y evaluaciones en el Deportivo Carmen Serdán.`;

    return `https://wa.me/?text=${encodeURIComponent(text)}`;
  }
}
