// Los registros antiguos no identifican a su propietario. No importarlos
// automáticamente en la primera cuenta que abra el módulo.
export function openRecords(storage, userId, module, empty) {
  if (!userId) throw new Error('Falta la cuenta');
  const key = 'colegio:'+module+':'+userId;
  let previous = storage.getItem(key);
  const data = previous === null ? empty : JSON.parse(previous);
  for (const field of Object.keys(empty)) {
    if (!Array.isArray(data[field]) || data[field].some(row=>!row?.id))
      throw new Error('Formato local inválido');
  }
  return {
    data,
    save(next) {
      if (storage.getItem(key) !== previous) throw new Error('Otra pestaña modificó los registros');
      const value = JSON.stringify(next);
      storage.setItem(key,value);
      previous = value;
    }
  };
}

export function canLoan(asset,loans) {
  return Boolean(asset && !['retired','maintenance'].includes(asset.status) &&
    !loans.some(loan=>loan.assetId===asset.id && loan.status==='active'));
}

export function maintenanceCount(assets,jobs) {
  const busy = new Set(jobs.filter(job=>job.status==='in_process').map(job=>job.assetId));
  return assets.filter(asset=>asset.status==='maintenance' || busy.has(asset.id)).length;
}

export function visibleScholarships(rows,tab) {
  return tab==='active_scholarships' ? rows.filter(row=>row.status==='approved') : rows;
}
