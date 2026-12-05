/**
 * PRATİKFATURA İşletme Kullanıcı Dashboard Görünümü
 */

const DashboardView = {
  async render() {
    let summary = {
      thisMonth: { count: 0, total: 0, vatTotal: 0 },
      monthApprovedInvoices: []
    };

    try {
      const res = await API.getDashboardSummary();
      summary = res || summary;
    } catch (e) {
      console.error('Dashboard fetch error:', e);
    }

    const thisMonth = summary.thisMonth || { count: 0, total: 0, vatTotal: 0 };
    const invoices = summary.monthApprovedInvoices || [];
    const now = new Date();
    const monthNames = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
    const currentMonthName = monthNames[now.getMonth()];
    const currentYear = now.getFullYear();

    const invoiceRows = invoices.map(inv => `
      <tr>
        <td>
          <strong style="color: #60a5fa;">${inv.invoice_number}</strong>
          ${inv.gib_uuid ? `<div style="font-size: 10px; color: #94a3b8;">ETTN: ${inv.gib_uuid.substring(0, 13)}...</div>` : ''}
        </td>
        <td>
          <div style="color: #f8fafc;">${State.formatDate(inv.invoice_date)}</div>
          <div style="font-size: 11px; color: #94a3b8;">${inv.invoice_time || ''}</div>
        </td>
        <td>
          <div style="font-weight: 600; color: #f8fafc;">${inv.receiver_title}</div>
        </td>
        <td>
          <code style="color: #60a5fa; background: #0b0f19; padding: 2px 6px; border-radius: 4px; border: 1px solid #1e293b;">${inv.receiver_tax_number}</code>
        </td>
        <td style="text-align: right; color: #94a3b8;">
          ${State.formatCurrency(inv.vat_total, inv.currency)}
        </td>
        <td style="text-align: right; font-weight: 800; color: #38bdf8; font-size: 15px;">
          ${State.formatCurrency(inv.grand_total, inv.currency)}
        </td>
        <td style="text-align: center;">
          <span class="badge badge-success">GİB ONAYLI</span>
        </td>
        <td style="text-align: right; white-space: nowrap;">
          <button class="btn btn-outline btn-sm btn-dash-view-invoice" data-id="${inv.id}" data-num="${inv.invoice_number}" title="Yazdır / Görüntüle">
            🖨️ Yazdır
          </button>
          <button class="btn btn-outline btn-sm btn-dash-cancel-invoice" data-id="${inv.id}" style="margin-left: 4px; color: #ef4444;" title="Faturayı İptal Et">
            İptal
          </button>
        </td>
      </tr>
    `).join('');

    return `
      <div class="content-area">
        <div style="margin-bottom: 24px;">
          <h1 style="font-size: 24px; font-weight: 800; color: #f8fafc;">📊 Genel Bakış (${currentMonthName} ${currentYear})</h1>
        </div>

        <!-- 3 Özet Metrik Kartı (Bu Ay) -->
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 16px; margin-bottom: 24px;">
          <div class="card" style="padding: 20px; border-left: 4px solid #3b82f6;">
            <div style="font-size: 12px; color: #94a3b8; font-weight: 600; text-transform: uppercase;">Bu Ay Kesilen Fatura Sayısı</div>
            <div style="font-size: 28px; font-weight: 900; color: #60a5fa; margin-top: 6px;">${thisMonth.count || 0} Adet</div>
          </div>
          <div class="card" style="padding: 20px; border-left: 4px solid #10b981;">
            <div style="font-size: 12px; color: #94a3b8; font-weight: 600; text-transform: uppercase;">Bu Ay Satış Hacmi</div>
            <div style="font-size: 28px; font-weight: 900; color: #34d399; margin-top: 6px;">${State.formatCurrency(thisMonth.total || 0)}</div>
          </div>
          <div class="card" style="padding: 20px; border-left: 4px solid #f59e0b;">
            <div style="font-size: 12px; color: #94a3b8; font-weight: 600; text-transform: uppercase;">Bu Ay Hesaplanan KDV</div>
            <div style="font-size: 28px; font-weight: 900; color: #f59e0b; margin-top: 6px;">${State.formatCurrency(thisMonth.vatTotal || 0)}</div>
          </div>
        </div>

        <!-- Bu Ay Kesilmiş ve GİB Onaylı Faturalar -->
        <div class="card" style="padding: 0; overflow: hidden;">
          <div style="padding: 16px 20px; border-bottom: 1px solid var(--border); display: flex; justify-content: space-between; align-items: center;">
            <h3 style="font-size: 15px; font-weight: 700; color: #f8fafc;">Bu Ay Onaylanan Faturalar (GİB Onaylı)</h3>
            <a href="#/invoices" style="font-size: 12px; color: #60a5fa; text-decoration: none; font-weight: 600;">Tümünü Gör →</a>
          </div>
          <div class="table-responsive">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Fatura No</th>
                  <th>Tarih / Saat</th>
                  <th>Müşteri (Alıcı)</th>
                  <th>VKN / TCKN</th>
                  <th style="text-align: right;">KDV</th>
                  <th style="text-align: right;">Toplam Tutar</th>
                  <th style="text-align: center;">Durum</th>
                  <th style="text-align: right;">İşlemler</th>
                </tr>
              </thead>
              <tbody>
                ${invoiceRows || '<tr><td colspan="8" style="text-align: center; padding: 32px; color: #94a3b8;">Bu ay içinde GİB tarafından onaylanmış fatura bulunmuyor.</td></tr>'}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;
  },

  bindEvents() {
    document.querySelectorAll('.btn-dash-view-invoice').forEach(btn => {
      btn.addEventListener('click', () => {
        Modals.showPrintModal(btn.dataset.id, btn.dataset.num);
      });
    });

    document.querySelectorAll('.btn-dash-cancel-invoice').forEach(btn => {
      btn.addEventListener('click', async () => {
        const reason = prompt('Lütfen iptal gerekçesini belirtiniz:');
        if (reason) {
          try {
            await API.cancelInvoice(btn.dataset.id, reason);
            Toast.success('Fatura iptal edildi.');
            App.render();
          } catch (err) {
            Toast.error(err.message);
          }
        }
      });
    });
  }
};

window.DashboardView = DashboardView;
