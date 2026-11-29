"use client";
export function PrintButton() {
  return <button onClick={() => window.print()} className="btn-ghost py-2 text-sm print:hidden">Imprimir pedido</button>;
}
