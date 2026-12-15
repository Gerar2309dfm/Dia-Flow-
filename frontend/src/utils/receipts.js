export async function encodeReceipt(file) {
  const types = ['application/pdf', 'image/jpeg', 'image/png'];
  if (!types.includes(file.type)) throw Error('Selecciona un PDF, JPG o PNG.');
  if (!file.size || file.size > 3 * 1024 * 1024) throw Error('El comprobante debe pesar máximo 3 MB.');
  const data = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(',')[1]);
    reader.onerror = () => reject(Error('No se pudo leer el comprobante.'));
    reader.readAsDataURL(file);
  });
  return { name: file.name, type: file.type, data };
}
export function downloadReceipt(receipt) {
  const bytes = Uint8Array.from(atob(receipt.data), c => c.charCodeAt(0));
  const url = URL.createObjectURL(new Blob([bytes], { type: receipt.type }));
  const link = document.createElement('a');
  link.href = url;
  link.download = receipt.name;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}
