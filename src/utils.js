export const moeda = (v) =>
  v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

export const nomeMesa = (mesa) => (/^\d+$/.test(String(mesa)) ? `Mesa ${mesa}` : mesa);

export const totalComanda = (c) =>
  c.itens.reduce((soma, it) => soma + (it.status === 'cancelado' ? 0 : it.preco), 0);

export const prontos = (c) => c.itens.filter((it) => it.status === 'pronto').length;

export function tempo(c) {
  const min = Math.max(0, Math.floor((Date.now() - c.criadaEm) / 60000));
  if (min < 60) return `${min} min`;
  return `${Math.floor(min / 60)}h${String(min % 60).padStart(2, '0')}`;
}
