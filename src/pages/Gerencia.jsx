import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useDados } from '../context/DadosContext.jsx';
import { moeda, nomeMesa } from '../utils.js';

const FORMAS = ['Dinheiro', 'Pix', 'Cartão de débito', 'Cartão de crédito'];
const hoje = new Date();
const mesAtual = `${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, '0')}`;

function mesmoMes(timestamp, mes) {
  const data = new Date(timestamp);
  return `${data.getFullYear()}-${String(data.getMonth() + 1).padStart(2, '0')}` === mes;
}

function mesmoDia(timestamp) {
  return new Date(timestamp).toDateString() === new Date().toDateString();
}

function FaixaPagamentos({ vendas }) {
  const valores = FORMAS.map((forma) => ({
    forma,
    total: vendas.filter((venda) => venda.pagamento === forma).reduce((soma, venda) => soma + venda.total, 0),
  }));
  const maximo = Math.max(1, ...valores.map((item) => item.total));
  return (
    <section className="painel-card">
      <h2>Formas de pagamento</h2>
      {valores.map(({ forma, total }) => (
        <div className="linha-pagamento" key={forma}>
          <div><span>{forma}</span><b>{moeda(total)}</b></div>
          <div className="barra"><span style={{ width: `${(total / maximo) * 100}%` }} /></div>
        </div>
      ))}
    </section>
  );
}

function Vendas({ dados, vendas }) {
  const [mes, setMes] = useState(mesAtual);
  const vendasMes = vendas.filter((venda) => mesmoMes(venda.pagaEm, mes));
  const total = vendasMes.reduce((soma, venda) => soma + venda.total, 0);
  const dias = new Map();
  vendasMes.forEach((venda) => {
    const chave = new Date(venda.pagaEm).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
    dias.set(chave, (dias.get(chave) || 0) + venda.total);
  });
  const maisVendidos = new Map();
  vendasMes.forEach((venda) => venda.itens.forEach((item) => {
    const linha = maisVendidos.get(item.nome) || { quantidade: 0, receita: 0 };
    linha.quantidade += 1;
    linha.receita += item.preco;
    maisVendidos.set(item.nome, linha);
  }));
  const vendasGarcom = new Map();
  vendasMes.forEach((venda) => {
    const linha = vendasGarcom.get(venda.garcom) || { comandas: 0, total: 0 };
    linha.comandas += 1;
    linha.total += venda.total;
    vendasGarcom.set(venda.garcom, linha);
  });
  const ticket = vendasMes.length ? total / vendasMes.length : 0;
  const maxDia = Math.max(1, ...dias.values());
  const categorias = dados.categorias.map((nome, indice) => ({
    nome,
    total: vendasMes.flatMap((venda) => venda.itens)
      .filter((item) => item.cat === indice)
      .reduce((soma, item) => soma + item.preco, 0),
  })).filter((item) => item.total > 0);
  const maxCategoria = Math.max(1, ...categorias.map((item) => item.total));

  return (
    <>
      <div className="filtro filtro-mes"><label htmlFor="mes-vendas">▦ Mês</label><input id="mes-vendas" type="month" value={mes} onChange={(e) => setMes(e.target.value)} /></div>
      <div className="metricas">
        <article className="metrica"><small>Faturamento</small><b>{moeda(total)}</b></article>
        <article className="metrica"><small>Comandas pagas</small><b>{vendasMes.length}</b><span>{vendasMes.filter((venda) => venda.itens.length === 0).length} sem itens</span></article>
        <article className="metrica"><small>Ticket médio</small><b>{moeda(ticket)}</b></article>
        <article className="metrica"><small>Itens vendidos</small><b>{vendasMes.reduce((soma, venda) => soma + venda.itens.length, 0)}</b></article>
      </div>
      <div className="painel-grid">
        <section className="painel-card vendas-dia">
          <h2>Vendas por dia</h2>
          {dias.size ? <div className="grafico-barras">
            {[...dias.entries()].slice(-14).map(([dia, valor]) => (
              <div className="coluna-grafico" key={dia}>
                <span>{moeda(valor)}</span><i style={{ height: `${Math.max(4, valor / maxDia * 150)}px` }} /><small>{dia}</small>
              </div>
            ))}
          </div> : <p className="vazio">Nenhuma venda neste mês.</p>}
        </section>
        <section className="painel-card">
          <h2>Por categoria</h2>
          {categorias.length ? categorias.map((categoria) => (
            <div className="linha-pagamento" key={categoria.nome}>
              <div><span>{categoria.nome}</span><b>{moeda(categoria.total)}</b></div>
              <div className="barra"><span style={{ width: `${categoria.total / maxCategoria * 100}%` }} /></div>
            </div>
          )) : <p className="vazio">Nenhuma venda categorizada.</p>}
        </section>
        <section className="painel-card">
          <h2>Mais vendidos</h2>
          <div className="tabela-wrap"><table className="tabela-compacta"><thead><tr><th>Produto</th><th>Qtd.</th><th>Receita</th></tr></thead>
            <tbody>{[...maisVendidos.entries()].sort((a, b) => b[1].quantidade - a[1].quantidade).map(([nome, item]) => (
              <tr key={nome}><td>{nome}</td><td>{item.quantidade}</td><td>{moeda(item.receita)}</td></tr>
            ))}</tbody></table></div>
        </section>
        <FaixaPagamentos vendas={vendasMes} />
        <section className="painel-card painel-largo">
          <h2>Vendas por garçom</h2>
          <div className="tabela-wrap"><table className="tabela-compacta"><thead><tr><th>Garçom</th><th>Comandas</th><th>Total vendido</th></tr></thead>
            <tbody>{[...vendasGarcom.entries()].map(([nome, item]) => (
              <tr key={nome}><td>{nome}</td><td>{item.comandas}</td><td>{moeda(item.total)}</td></tr>
            ))}</tbody></table></div>
        </section>
      </div>
    </>
  );
}

function Fechamento({ dados, vendas, registrarFechamento }) {
  const [dinheiro, setDinheiro] = useState('');
  const [observacao, setObservacao] = useState('');
  const vendasHoje = vendas.filter((venda) => mesmoDia(venda.pagaEm));
  const total = vendasHoje.reduce((soma, venda) => soma + venda.total, 0);
  const emDinheiro = vendasHoje.filter((venda) => venda.pagamento === 'Dinheiro').reduce((soma, venda) => soma + venda.total, 0);
  const outros = total - emDinheiro;
  const contado = Number(String(dinheiro).replace(',', '.')) || 0;
  const diferenca = contado - emDinheiro;
  const abertas = dados.comandas.length;
  const dataLegivel = new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: 'long' });

  async function enviar(e) {
    e.preventDefault();
    if (abertas || Math.abs(diferenca) >= 0.01) return;
    if (!(await registrarFechamento({ dinheiroContado: contado, observacao }))) return;
    setDinheiro('');
    setObservacao('');
  }

  return (
    <div className="fechamento-layout">
      <section>
        <div className="metricas metricas-tres">
          <article className="metrica"><small>Vendido hoje</small><b>{moeda(total)}</b></article>
          <article className="metrica"><small>Comandas pagas</small><b>{vendasHoje.length}</b></article>
          <article className="metrica"><small>Ticket médio</small><b>{moeda(vendasHoje.length ? total / vendasHoje.length : 0)}</b></article>
        </div>
        {abertas > 0 && <div className="alerta-caixa">⚠ {abertas} comanda(s) ainda aberta(s). Feche-as antes do fechamento para o valor bater. <Link to="/comandas">Ver comandas</Link></div>}
        <FaixaPagamentos vendas={vendasHoje} />
        <section className="painel-card historico">
          <h2>Histórico de fechamentos</h2>
          {dados.fechamentos.length ? <div className="tabela-wrap"><table className="tabela-compacta">
            <thead><tr><th>Data</th><th>Comandas</th><th>Total</th><th>Dinheiro contado</th><th>Observações</th></tr></thead>
            <tbody>{[...dados.fechamentos].reverse().map((fechamento) => (
              <tr key={fechamento.id}><td>{new Date(fechamento.data).toLocaleString('pt-BR')}</td><td>{fechamento.comandas}</td><td>{moeda(fechamento.total)}</td><td>{moeda(fechamento.dinheiroContado)}</td><td>{fechamento.observacao || '—'}</td></tr>
            ))}</tbody></table></div> : <p className="vazio">Nenhum fechamento registrado.</p>}
        </section>
      </section>
      <form className="painel-card formulario-caixa" onSubmit={enviar}>
        <h2>▣ Fechar o caixa</h2><p className="sub">{dataLegivel}</p>
        <div className="resumo-caixa"><span>Esperado em dinheiro <b>{moeda(emDinheiro)}</b></span><span>Pix + cartões <b>{moeda(outros)}</b></span><strong>Total do dia <b>{moeda(total)}</b></strong></div>
        <label htmlFor="dinheiro-gaveta">Dinheiro contado na gaveta</label>
        <input id="dinheiro-gaveta" type="number" step="0.01" min="0" required value={dinheiro} onChange={(e) => setDinheiro(e.target.value)} />
        {dinheiro !== '' && Math.abs(diferenca) >= 0.01 && (
          <p className="erro-caixa" role="alert">{diferenca < 0 ? `Faltando ${moeda(Math.abs(diferenca))}` : `Sobram ${moeda(diferenca)}`}. O valor contado precisa bater com o esperado.</p>
        )}
        <label htmlFor="observacao-caixa">Observações</label>
        <textarea id="observacao-caixa" rows="3" placeholder="Ex.: sangria de R$ 100 às 22h" value={observacao} onChange={(e) => setObservacao(e.target.value)} />
        <button className="btn btn-vinho" type="submit" disabled={abertas > 0 || Math.abs(diferenca) >= 0.01}>▣ Registrar fechamento</button>
      </form>
    </div>
  );
}

function EstoqueGerencial({ dados }) {
  const baixos = dados.produtos.filter((produto) => produto.estoque <= produto.minEstoque);
  const valorVenda = dados.produtos.reduce((soma, produto) => soma + produto.preco * produto.estoque, 0);
  return (
    <>
      <div className="metricas metricas-tres">
        <article className="metrica"><small>Produtos ativos</small><b>{dados.produtos.length}</b></article>
        <article className="metrica"><small>Estoque baixo</small><b>{baixos.length}</b></article>
        <article className="metrica"><small>Valor em estoque (venda)</small><b>{moeda(valorVenda)}</b></article>
      </div>
      <section className="painel-card">
        <div className="painel-card-cabeca"><h2>Precisa repor</h2><Link className="btn btn-novo" to="/estoque">Gerenciar estoque</Link></div>
        {baixos.length ? <div className="tabela-wrap"><table className="tabela-compacta">
          <thead><tr><th>Produto</th><th>Estoque atual</th><th>Mínimo</th><th>Sugestão de reposição</th></tr></thead>
          <tbody>{baixos.map((produto) => <tr key={produto.id}><td>{produto.nome}</td><td>{produto.estoque}</td><td>{produto.minEstoque}</td><td>{Math.max(0, produto.minEstoque * 2 - produto.estoque)}</td></tr>)}</tbody>
        </table></div> : <p className="vazio">Tudo abastecido. 👌</p>}
      </section>
    </>
  );
}

function Equipe({ equipe, usuario, definirCargo }) {
  const [erro, setErro] = useState('');

  async function mudar(id, cargo) {
    setErro('');
    try {
      await definirCargo(id, cargo);
    } catch (falha) {
      setErro(falha.message);
    }
  }

  return (
    <section className="painel-card lista-equipe">
      <h2>Funcionários</h2>
      <p className="sub">Novos cadastros aparecem sem cargo. Escolha o cargo para liberar o acesso.</p>
      {erro && <p className="erro-form" role="alert">{erro}</p>}
      {equipe.map((pessoa) => (
        <article className="linha-equipe" key={pessoa.id}>
          <div className="dados-equipe">
            <b>{pessoa.nome}{pessoa.id === usuario.id && ' (você)'}</b>
            <small>{pessoa.email}</small>
            {!pessoa.liberado && <span className="chip pendente">Aguardando liberação</span>}
          </div>
          <div className="opcoes-equipe">
            <select aria-label={`Cargo de ${pessoa.nome}`} disabled={pessoa.id === usuario.id}
                    value={pessoa.liberado ? pessoa.cargo : ''} onChange={(e) => mudar(pessoa.id, e.target.value)}>
              <option value="" disabled>Escolha o cargo</option>
              <option value="garcom">Garçom</option>
              <option value="cozinha">Cozinha</option>
              <option value="gerente">Gerente</option>
            </select>
          </div>
        </article>
      ))}
    </section>
  );
}

export default function Gerencia() {
  const { dados, registrarFechamento } = useDados();
  const { equipe, usuario, definirCargo } = useAuth();
  const [aba, setAba] = useState('vendas');
  const vendas = useMemo(() => dados.vendas || [], [dados.vendas]);

  return (
    <main className="pagina">
      <div className="cabeca"><div><h1>Painel do gerente</h1><p>Vendas, caixa, estoque e equipe em um só lugar.</p></div></div>
      <nav className="abas-gerencia">
        <button className={aba === 'vendas' ? 'on' : ''} onClick={() => setAba('vendas')}>⌁ Vendas do mês</button>
        <button className={aba === 'caixa' ? 'on' : ''} onClick={() => setAba('caixa')}>▣ Fechamento de caixa</button>
        <button className={aba === 'estoque' ? 'on' : ''} onClick={() => setAba('estoque')}>◇ Estoque</button>
        <button className={aba === 'equipe' ? 'on' : ''} onClick={() => setAba('equipe')}>♙ Equipe</button>
      </nav>
      {aba === 'vendas' && <Vendas dados={dados} vendas={vendas} />}
      {aba === 'caixa' && <Fechamento dados={dados} vendas={vendas} registrarFechamento={registrarFechamento} />}
      {aba === 'estoque' && <EstoqueGerencial dados={dados} />}
      {aba === 'equipe' && <Equipe equipe={equipe} usuario={usuario} definirCargo={definirCargo} />}
    </main>
  );
}