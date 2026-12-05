/**
 * PRATİKFATURA Satış ve KDV Raporları Görünümü
 */

const ReportsView = {
  getMonthOptionsHtml() {
    const monthNames = [
      'Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran',
      'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'
    ];
    const now = new Date();
    const curYear = now.getFullYear();
    const curMonth = now.getMonth(); // 0-11

    let options = '<option value="">-- Ay Seçiniz --</option>';
    // Son 24 ayı en yeniden eskiye listele
    for (let i = 0; i < 24; i++) {
      const d = new Date(curYear, curMonth - i, 1);
      const y = d.getFullYear();
      const m = d.getMonth();
      const mStr = m + 1 < 10 ? '0' + (m + 1) : '' + (m + 1);
      const val = `${y}-${mStr}`;
      const label = `${monthNames[m]} ${y}`;
      options += `<option value="${val}">${label}</option>`;
    }
    return options;
  },

  async render() {
    const monthOptions = this.getMonthOptionsHtml();

    return `
      <div class="content-area">
        <div style="margin-bottom: 20px;">
          <h1 style="font-size: 24px; font-weight: 800; color: #f8fafc;">📈 Satış ve KDV Raporları</h1>
        </div>

        <div class="card" style="padding: 16px; margin-bottom: 24px;">
          <div class="reports-filter-grid" style="display: grid; grid-template-columns: 1fr 1fr auto; gap: 12px; align-items: end;">
            <div class="form-group" style="margin-bottom: 0;">
              <label class="form-label">Başlangıç Ayı</label>
              <select id="rep-start-month" class="form-select">
                ${monthOptions}
              </select>
            </div>
            <div class="form-group" style="margin-bottom: 0;">
              <label class="form-label">Bitiş Ayı</label>
              <select id="rep-end-month" class="form-select">
                ${monthOptions}
              </select>
            </div>
            <div>
              <button type="button" id="btn-query-report" class="btn btn-primary" style="height: 42px; width: 100%;">
                Raporu Getir
              </button>
            </div>
          </div>
        </div>

        <div id="report-results-container">
          <div class="card" style="text-align: center; padding: 36px 20px; color: #94a3b8;">
            Lütfen rapor almak için <strong style="color: #f8fafc;">Başlangıç Ayı</strong> ve <strong style="color: #f8fafc;">Bitiş Ayı</strong> seçip <strong style="color: #60a5fa;">Raporu Getir</strong> butonuna tıklayınız.
          </div>
        </div>
      </div>
    `;
  },

  async bindEvents() {
    document.getElementById('btn-query-report')?.addEventListener('click', () => {
      this.loadReport();
    });
  },

  async loadReport() {
    const startMonth = document.getElementById('rep-start-month')?.value || '';
    const endMonth = document.getElementById('rep-end-month')?.value || '';
    const container = document.getElementById('report-results-container');

    if (!startMonth || !endMonth) {
      Toast.error('Lütfen başlangıç ve bitiş aylarını seçiniz.');
      return;
    }

    if (startMonth > endMonth) {
      Toast.error('Başlangıç ayı, bitiş ayından büyük olamaz.');
      return;
    }

    container.innerHTML = `
      <div class="card" style="text-align: center; padding: 32px; color: #94a3b8;">
        Rapor verileri getiriliyor...
      </div>
    `;

    try {
      const res = await API.getFullReport({ startMonth, endMonth });
      const rows = res.rows || [];

      let totalVat = 0;
      let totalGrand = 0;

      for (const r of rows) {
        totalVat += Number(r.vat_total || 0);
        totalGrand += Number(r.grand_total || 0);
      }

      const invoiceRowsHtml = rows.map(inv => `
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
            <button class="btn btn-outline btn-sm btn-rep-view-invoice" data-id="${inv.id}" data-num="${inv.invoice_number}" title="Yazdır / Görüntüle">
              🖨️ Yazdır
            </button>
            <button class="btn btn-outline btn-sm btn-rep-cancel-invoice" data-id="${inv.id}" style="margin-left: 4px; color: #ef4444;" title="Faturayı İptal Et">
              İptal
            </button>
          </td>
        </tr>
      `).join('');

      container.innerHTML = `
        <!-- 3 Özet Metrik Kartı -->
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 16px; margin-bottom: 24px;">
          <div class="card" style="padding: 20px; border-left: 4px solid #3b82f6;">
            <div style="font-size: 12px; color: #94a3b8; font-weight: 600; text-transform: uppercase;">Toplam Kesilen Fatura Sayısı</div>
            <div style="font-size: 28px; font-weight: 900; color: #60a5fa; margin-top: 6px;">${rows.length} Adet</div>
          </div>
          <div class="card" style="padding: 20px; border-left: 4px solid #10b981;">
            <div style="font-size: 12px; color: #94a3b8; font-weight: 600; text-transform: uppercase;">Toplam Satış Hacmi</div>
            <div style="font-size: 28px; font-weight: 900; color: #34d399; margin-top: 6px;">${State.formatCurrency(totalGrand)}</div>
          </div>
          <div class="card" style="padding: 20px; border-left: 4px solid #f59e0b;">
            <div style="font-size: 12px; color: #94a3b8; font-weight: 600; text-transform: uppercase;">Hesaplanan KDV</div>
            <div style="font-size: 28px; font-weight: 900; color: #f59e0b; margin-top: 6px;">${State.formatCurrency(totalVat)}</div>
          </div>
        </div>

        <!-- Seçilen Aylarda Onaylanmış Faturalar -->
        <div class="card" style="padding: 0; overflow: hidden;">
          <div style="padding: 16px 20px; border-bottom: 1px solid var(--border); display: flex; justify-content: space-between; align-items: center;">
            <h3 style="font-size: 15px; font-weight: 700; color: #f8fafc;">Seçilen Dönem Onaylanan Faturalar (GİB Onaylı)</h3>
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
                ${invoiceRowsHtml || '<tr><td colspan="8" style="text-align: center; padding: 32px; color: #94a3b8;">Seçilen aylara ait GİB onaylı fatura bulunamadı.</td></tr>'}
              </tbody>
            </table>
          </div>
        </div>
      `;

      container.querySelectorAll('.btn-rep-view-invoice').forEach(btn => {
        btn.addEventListener('click', () => {
          Modals.showPrintModal(btn.dataset.id, btn.dataset.num);
        });
      });

      container.querySelectorAll('.btn-rep-cancel-invoice').forEach(btn => {
        btn.addEventListener('click', async () => {
          const reason = prompt('Lütfen iptal gerekçesini belirtiniz:');
          if (reason) {
            try {
              await API.cancelInvoice(btn.dataset.id, reason);
              Toast.success('Fatura iptal edildi.');
              this.loadReport();
            } catch (err) {
              Toast.error(err.message);
            }
          }
        });
      });
    } catch (err) {
      container.innerHTML = `<div class="card" style="color: #ef4444; text-align: center; padding: 24px;">Hata: ${err.message}</div>`;
    }
  }
};

window.ReportsView = ReportsView;
